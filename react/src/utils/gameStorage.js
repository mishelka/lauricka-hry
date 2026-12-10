import { mergeProgressField } from './gameProgressMerge.js';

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

// Publish the edits together so automatic backup only sees the completed save.
export function writeGameStorageBatch(entries) {
  const edits = entries.map(([key, next]) => ({ key, next, previous: localStorage.getItem(key) }))
    .filter(({ next, previous }) => next !== previous);
  let written = 0;
  try {
    for (const { key, next } of edits) {
      if (next === null) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      written++;
    }
  } catch (error) {
    for (const { key, previous } of edits.slice(0, written).reverse()) {
      if (previous === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous);
    }
    throw error;
  }
  if (written && typeof window !== 'undefined') window.dispatchEvent(new Event(GAME_STORAGE_EVENT));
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
  return serializeGameTransfer(accountId, readGameSnapshot());
}

export function serializeGameTransfer(accountId, snapshot) {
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

// Use an authenticated account snapshot as the authoritative save, rather than
// merging historical scores (which could undo deliberate parent changes).
export function replaceProgressFromAccount({ accountId, snapshot, previousAccountId, ownerKey, owner }) {
  const serialized = snapshot ? serializeGameTransfer(accountId, snapshot) : null;
  const incoming = serialized ? previewGameTransfer(serialized, accountId) : {};
  const entries = PROGRESS_FIELDS.map(([field, key]) => [
    key, Object.hasOwn(incoming, field) ? mergeProgressField(field, null, incoming[field]) : null
  ]);
  const changed = entries.some(([key, next]) => localStorage.getItem(key) !== next);
  if (changed) {
    const recoveryId = previousAccountId || 'unbound';
    entries.unshift([`${PREVIOUS_PROGRESS_KEY}:before-account:${recoveryId}`,
      exportGameProgress(recoveryId)]);
  }
  entries.push([ownerKey, JSON.stringify(owner)]);
  writeGameStorageBatch(entries);
}

export function importGameProgress(raw, accountId) {
  const progress = previewGameTransfer(raw, accountId);
  const changes = PROGRESS_FIELDS.flatMap(([field, key]) => {
    if (!Object.hasOwn(progress, field)) return [];
    const current = localStorage.getItem(key);
    const merged = mergeProgressField(field, current, progress[field]);
    return current === merged ? [] : [{ key, current, merged }];
  });
  if (!changes.length) return false;

  // Persist the original as a separate recovery copy before touching active saves.
  const previous = exportGameProgress(accountId);
  localStorage.setItem(PREVIOUS_PROGRESS_KEY + ':' + crypto.randomUUID(), previous);
  localStorage.setItem(PREVIOUS_PROGRESS_KEY, previous);
  const written = [];
  try {
    for (const change of changes) {
      localStorage.setItem(change.key, change.merged);
      written.push(change);
    }
  } catch (error) {
    for (const { key, current } of written.reverse()) {
      if (current === null) localStorage.removeItem(key);
      else localStorage.setItem(key, current);
    }
    throw error;
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(GAME_STORAGE_EVENT));
  return true;
}

export function readPreviousGameProgress(accountId) {
  try {
    const previous = localStorage.getItem(PREVIOUS_PROGRESS_KEY);
    if (!previous) return null;
    previewGameTransfer(previous, accountId);
    return previous;
  } catch {
    return null;
  }
}
