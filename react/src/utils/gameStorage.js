export const GAME_STORAGE_EVENT = 'lauricka-game-storage';
export const PYRAMID_STORAGE_KEY = 'laurickaPyramidGarden:v1';
const BACKUP_FIELDS = {
  player: 'laurickaPlayerV1',
  pyramid: PYRAMID_STORAGE_KEY,
  sounds: 'laurickaSoundPreferencesV1',
  mathMenu: 'laurickaMenuCollapsed:matematika',
  slovakMenu: 'laurickaMenuCollapsed:slovencina',
  selectedWordsMenu: 'laurickaMenuCollapsed:vybrane-slova',
  yiStarsV1: 'yiBestStarsV1',
  yiStars: 'yiBestStars',
  obojakeStarsV1: 'obojakeBestStarsV1',
  obojakeStars: 'obojakeBestStars',
  ratanieStarsV1: 'ratanieBestStarsV1',
  ratanieStars: 'ratanieBestStars',
  slovaLevelsV1: 'slovaYiLevelStarsV1',
  slovaLevels: 'slovaYiLevelStars',
  slovaGameV1: 'slovaYiGameStateV1',
  slovaGame: 'slovaYiGameState'
};

export function writeGameStorage(key, value) {
  if (localStorage.getItem(key) === value) return;
  localStorage.setItem(key, value);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(GAME_STORAGE_EVENT));
}

export function readGameSnapshot() {
  const snapshot = {};
  for (const [field, key] of Object.entries(BACKUP_FIELDS)) {
    const value = localStorage.getItem(key);
    if (value !== null) snapshot[field] = value;
  }
  return snapshot;
}

export const GAME_TRANSFER_LIMIT = 1024 * 1024;
const TRANSFER_FORMAT = 'lauricka-game-progress-v1';
const PREVIOUS_PROGRESS_KEY = 'laurickaProgressBeforeTransferV1';
const PROGRESS_FIELDS = Object.entries(BACKUP_FIELDS).filter(
  ([field]) => !['sounds', 'mathMenu', 'slovakMenu', 'selectedWordsMenu'].includes(field)
);

export function exportGameProgress(accountId) {
  const snapshot = readGameSnapshot();
  const progress = Object.fromEntries(PROGRESS_FIELDS.filter(([field]) => field in snapshot)
    .map(([field]) => [field, snapshot[field]]));
  return JSON.stringify({ format: TRANSFER_FORMAT, accountId, progress });
}

export function previewGameTransfer(raw, accountId) {
  if (!accountId || typeof raw !== 'string' || new TextEncoder().encode(raw).length > GAME_TRANSFER_LIMIT) {
    throw new Error('Záloha je príliš veľká alebo nie je platná.');
  }
  let file;
  try { file = JSON.parse(raw); } catch { throw new Error('Tento súbor nie je platná záloha hry.'); }
  if (file?.format !== TRANSFER_FORMAT || !file.progress || typeof file.progress !== 'object' ||
      Array.isArray(file.progress)) throw new Error('Tento súbor nie je platná záloha hry.');
  if (file.accountId !== accountId) throw new Error('Záloha je z iného účtu. Prihlás sa do toho istého účtu ako na tablete.');
  const progress = Object.fromEntries(PROGRESS_FIELDS.flatMap(([field]) => {
    if (!Object.hasOwn(file.progress, field)) return [];
    if (typeof file.progress[field] !== 'string') throw new Error('Záloha obsahuje neplatný pokrok.');
    return [[field, file.progress[field]]];
  }));
  if (!Object.keys(progress).length) throw new Error('V zálohe nie je uložený žiadny herný pokrok.');
  return progress;
}

export function importGameProgress(raw, accountId) {
  const progress = previewGameTransfer(raw, accountId);
  const original = PROGRESS_FIELDS.map(([, key]) => [key, localStorage.getItem(key)]);
  // Keep the old copy before changing any progress. Never read or write auth data here.
  const previous = exportGameProgress(accountId);
  localStorage.setItem(PREVIOUS_PROGRESS_KEY, previous);
  try {
    for (const [field, key] of PROGRESS_FIELDS) {
      if (Object.hasOwn(progress, field)) localStorage.setItem(key, progress[field]);
      else localStorage.removeItem(key);
    }
  } catch (error) {
    for (const [key, value] of original) {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    throw error;
  }
}
