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
