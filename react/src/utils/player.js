import { ALL_SMILEYS, SMILEYS_CATALOG, SMILEYS_MAP } from '../data/smileysData.js';
import { VYBRANE_B_GROUPS } from '../data/vybraneBSlova.js';
import { VYBRANE_M_GROUPS } from '../data/vybraneMSlova.js';
import { VYBRANE_P_GROUPS } from '../data/vybranePSlova.js';
import { VYBRANE_R_GROUPS } from '../data/vybraneRSlova.js';
import { VYBRANE_S_GROUPS } from '../data/vybraneSSlova.js';
import { VYBRANE_V_GROUPS } from '../data/vybraneVSlova.js';
import { VYBRANE_Z_GROUPS } from '../data/vybraneZSlova.js';
import { NASOBENIE_DELENIE_FACTS } from '../data/nasobenieDelenieData.js';
import { applyAnswer, MASTERY_STREAK, NASOBILKA_PROGRESS_ID } from './adaptiveRepetition.js';
import { getNewNasobilkaRewards } from './nasobilkaRewards.js';
import { initializeLauraMathProgress, markLauraMultiplicationByOneOnce, resetLauraTwosProgressOnce } from './lauraMathProgress.js';
import { restoreLauraVybraneProgressOnce } from './lauraVybraneProgress.js';

import { PYRAMID_STORAGE_KEY, writeGameStorage } from './gameStorage.js';
import { recordCompletedPlay } from '../account/playHistory.js';

const STORAGE_KEY = 'laurickaPlayerV1';
const MAX_STARS = 5;

const LEGACY_BEST_STAR_KEYS = {
  yi: ['yiBestStarsV1', 'yiBestStars'],
  obojake: ['obojakeBestStarsV1', 'obojakeBestStars'],
  ratanie: ['ratanieBestStarsV1', 'ratanieBestStars']
};

const LEGACY_SLOVA_LEVEL_KEYS = ['slovaYiLevelStarsV1', 'slovaYiLevelStars'];
const LEGACY_SLOVA_STATE_KEYS = ['slovaYiGameStateV1', 'slovaYiGameState'];

function clampStars(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_STARS, Math.floor(n)));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { games: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { games: {} };
    if (!parsed.games || typeof parsed.games !== 'object') parsed.games = {};
    return parsed;
  } catch {
    return { games: {} };
  }
}

function saveState(state) {
  writeGameStorage(STORAGE_KEY, JSON.stringify(state));
}

export function initializeLauraMathProgressOnce() {
  try {
    const state = loadState();
    const initialized = initializeLauraMathProgress(state);
    // Apply the correction after the earlier one-time grant, including on new browsers.
    const corrected = resetLauraTwosProgressOnce(initialized || state) || initialized;
    const updated = markLauraMultiplicationByOneOnce(corrected || state) || corrected;
    if (updated) saveState(updated);
  } catch {
    // Unavailable browser storage must not prevent the app from starting.
    // The marker is saved with progress, so a later load can retry safely.
  }
}

export function initializeLauraTabletProgressOnce() {
  try {
    const updated = restoreLauraVybraneProgressOnce(loadState(), globalThis.navigator);
    if (updated) saveState(updated);
  } catch {
    // Keep the game available when Safari cannot access local storage.
  }
}

function mergeLevelStars(state, gameId, starsArray, levelCount) {
  const rec = getRecord(state, gameId);
  const levels = new Array(levelCount).fill(0).map((_, i) => clampStars(rec.levelStars[i]));
  let changed = false;

  for (let i = 0; i < levelCount; i++) {
    const incoming = clampStars(Array.isArray(starsArray) ? starsArray[i] : 0);
    if (!rec.parentEditedLevels?.[i] && incoming > levels[i]) {
      levels[i] = incoming;
      changed = true;
    }
  }

  if (changed) {
    rec.levelStars = levels;
    rec.bestStars = Math.max(rec.bestStars, levels.reduce((a, b) => Math.max(a, b), 0));
  }

  return changed;
}

function migrateLegacyIfNeeded(state, persist = true) {
  let changed = false;

  Object.entries(LEGACY_BEST_STAR_KEYS).forEach(([gameId, keys]) => {
    keys.forEach(key => {
      const value = clampStars(localStorage.getItem(key));
      if (value <= 0) return;

      const rec = getRecord(state, gameId);
      if (!rec.parentEditedBest && !rec.parentEditedLevels?.[0] && value > rec.bestStars) {
        rec.bestStars = value;
        changed = true;
      }
    });
  });

  LEGACY_SLOVA_LEVEL_KEYS.forEach(key => {
    try {
      const raw = localStorage.getItem(key);
      if (raw && mergeLevelStars(state, 'slovaYi', JSON.parse(raw), 8)) {
        changed = true;
      }
    } catch {
      // Ignore malformed legacy values.
    }
  });

  LEGACY_SLOVA_STATE_KEYS.forEach(key => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.levelStars) && mergeLevelStars(state, 'slovaYi', parsed.levelStars, 8)) {
          changed = true;
        }
      }
    } catch {
      // Ignore malformed legacy values.
    }
  });

  const dtnlRec = getRecord(state, 'doplnovacky_dtnl');
  const oldDoplnovacky = getRecord(state, 'doplnovacky');
  if (oldDoplnovacky.bestStars > dtnlRec.bestStars) {
    dtnlRec.bestStars = oldDoplnovacky.bestStars;
    changed = true;
  }

  const oldNasobenie3 = state.games && state.games.nasobenie3;
  if (oldNasobenie3 && Array.isArray(oldNasobenie3.levelStars) && oldNasobenie3.levelStars.some(s => s > 0)) {
    if (mergeLevelStars(state, 'nasobenie5', oldNasobenie3.levelStars, 8)) {
      changed = true;
    }
  }

  const oldDelenie3 = state.games && state.games.delenie3;
  if (oldDelenie3 && Array.isArray(oldDelenie3.levelStars) && oldDelenie3.levelStars.some(s => s > 0)) {
    if (mergeLevelStars(state, 'delenie5', oldDelenie3.levelStars, 8)) {
      changed = true;
    }
  }

  const wasMigrated = Boolean(state.migratedLegacyV1);
  state.migratedLegacyV1 = true;
  if (persist && (changed || !wasMigrated)) {
    saveState(state);
  }
}

function getRecord(state, gameId) {
  if (!state.games[gameId] || typeof state.games[gameId] !== 'object') {
    state.games[gameId] = { bestStars: 0, levelStars: [], levelPlays: [] };
  }
  const rec = state.games[gameId];
  if (!Array.isArray(rec.levelStars)) rec.levelStars = [];
  if (!Array.isArray(rec.levelPlays)) rec.levelPlays = [];
  if (!rec.savedStates || typeof rec.savedStates !== 'object' || Array.isArray(rec.savedStates)) {
    rec.savedStates = {};
  }
  rec.bestStars = clampStars(rec.bestStars);
  return rec;
}

export function getBestStars(gameId) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  return getRecord(state, gameId).bestStars;
}

export function updateBestStars(gameId, stars, { completed = false } = {}) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const next = clampStars(stars);
  const previousBestStars = rec.bestStars;
  if (completed) recordCompletedPlay(gameId, { stars: next, previousBestStars });
  if (next > rec.bestStars) {
    rec.bestStars = next;
    saveState(state);
  }
  return rec.bestStars;
}

function normalizeAdaptiveProgress(progress) {
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) return null;

  const normalized = {};
  for (const [factId, stat] of Object.entries(progress)) {
    if (!factId || !stat || typeof stat !== 'object' || Array.isArray(stat)) return null;
    const { correct, wrong, streak } = stat;
    if (![correct, wrong, streak].every(value => Number.isInteger(value) && value >= 0)) return null;
    normalized[factId] = { correct, wrong, streak, ...(stat.masteryTarget === MASTERY_STREAK ? { masteryTarget: MASTERY_STREAK } : {}) };
  }
  return normalized;
}

export function initializeSharedNasobilkaProgress() {
  const migration = 'shared_nasobilka_garden_v1';
  try {
    const storedPlayer = localStorage.getItem(STORAGE_KEY);
    const state = storedPlayer === null ? {} : JSON.parse(storedPlayer);
    if (!state || typeof state !== 'object' || Array.isArray(state) || state.oneTimeUnlocks?.[migration]) return;
    if (state.games != null && (typeof state.games !== 'object' || Array.isArray(state.games))) return;
    const garden = JSON.parse(localStorage.getItem(PYRAMID_STORAGE_KEY));
    const legacy = normalizeAdaptiveProgress(garden?.progress);
    if (!legacy || !Object.keys(legacy).length) return;

    const record = state.games?.[NASOBILKA_PROGRESS_ID];
    if (record != null && (typeof record !== 'object' || Array.isArray(record))) return;
    const previous = normalizeAdaptiveProgress(record?.adaptive);
    if (record?.adaptive != null && !previous) return;
    const progress = { ...record?.adaptive };
    for (const { id } of NASOBENIE_DELENIE_FACTS) {
      const gardenFact = legacy[id];
      if (!gardenFact) continue;
      const shared = progress[id];
      progress[id] = {
        ...shared,
        correct: (shared?.correct ?? 0) + gardenFact.correct,
        wrong: (shared?.wrong ?? 0) + gardenFact.wrong,
        streak: (shared?.streak ?? 0) + gardenFact.streak
      };
    }

    state.games = { ...state.games, [NASOBILKA_PROGRESS_ID]: { ...record, adaptive: progress } };
    const rewardIds = getNewNasobilkaRewards(previous, progress).map(reward => reward.id);
    if (rewardIds.length) {
      state.smileys = [...new Set([...(Array.isArray(state.smileys) ? state.smileys : []), ...rewardIds])];
    }
    state.oneTimeUnlocks = { ...state.oneTimeUnlocks, [migration]: true };
    saveState(state);
  } catch {
    // The game can start even when browser storage is unavailable or older data is damaged.
  }
}

export function getAdaptiveProgress(gameId, { persistMigration = true } = {}) {
  const state = loadState();
  migrateLegacyIfNeeded(state, persistMigration);
  const rec = getRecord(state, gameId);
  return normalizeAdaptiveProgress(rec.adaptive) || {};
}

export function saveAdaptiveProgress(gameId, progress) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  rec.adaptive = normalizeAdaptiveProgress(progress) || {};
  saveState(state);
  return rec.adaptive;
}

export function recordNasobilkaAnswer(factId, correctFirstTry) {
  const previous = getAdaptiveProgress(NASOBILKA_PROGRESS_ID);
  const progress = saveAdaptiveProgress(NASOBILKA_PROGRESS_ID, applyAnswer(previous, factId, correctFirstTry));
  const rewards = correctFirstTry
    ? getNewNasobilkaRewards(previous, progress).map(reward => awardSmileyById(reward.id)).filter(Boolean)
    : [];
  return { progress, rewards };
}

export function resetAdaptiveProgress(gameId) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  rec.adaptive = {};
  saveState(state);
  return rec.adaptive;
}

export function getLevelStars(gameId, levelCount) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const out = new Array(levelCount).fill(0).map((_, i) => clampStars(rec.levelStars[i]));
  rec.levelStars = out;
  saveState(state);
  return out;
}

export function updateLevelBestStars(gameId, levelIndex, stars, levelCount, { playedStars } = {}) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const levels = new Array(levelCount).fill(0).map((_, i) => clampStars(rec.levelStars[i]));
  const idx = Number(levelIndex);
  if (Number.isInteger(idx) && idx >= 0 && idx < levelCount) {
    const next = clampStars(stars);
    if (playedStars !== undefined) recordCompletedPlay(gameId, {
      level: idx + 1, stars: clampStars(playedStars), previousBestStars: levels[idx]
    });
    if (next > levels[idx]) levels[idx] = next;
  }
  rec.levelStars = levels;
  rec.bestStars = Math.max(rec.bestStars, levels.reduce((a, b) => Math.max(a, b), 0));
  saveState(state);
  return levels;
}

export function setParentGameMastered(gameId, mastered) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  rec.parentEditedBest = true;
  rec.bestStars = mastered ? MAX_STARS : 0;
  saveState(state);
  return rec.bestStars;
}

// unlike a game result, a parent decision may lower a level's star count.
export function setParentLevelMastered(gameId, levelIndex, levelCount, mastered) {
  if (!Number.isInteger(levelCount) || levelCount < 1 || !Number.isInteger(levelIndex) ||
      levelIndex < 0 || levelIndex >= levelCount || typeof mastered !== 'boolean') {
    throw new Error('Neplatný level.');
  }
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const levels = Array.from({ length: levelCount }, (_, index) => clampStars(rec.levelStars[index]));
  levels[levelIndex] = mastered ? MAX_STARS : 0;
  rec.parentEditedLevels = { ...rec.parentEditedLevels, [levelIndex]: true };
  rec.levelStars = levels;
  rec.bestStars = Math.max(...levels);
  saveState(state);
  return levels;
}

// nextLevel is one-based; levelCount + 1 means every level is mastered.
export function previewParentCurrentLevel(stars, nextLevel) {
  return stars.map((value, index) => {
    if (index + 1 < nextLevel) return MAX_STARS;
    return value === MAX_STARS ? 0 : value;
  });
}

function updateParentCurrentLevel(state, gameId, nextLevel, levelCount) {
  if (!Number.isInteger(levelCount) || levelCount < 1 || !Number.isInteger(nextLevel) ||
      nextLevel < 1 || nextLevel > levelCount + 1) throw new Error('Neplatný level.');
  const rec = getRecord(state, gameId);
  const prior = Array.from({ length: levelCount }, (_, index) => clampStars(rec.levelStars[index]));
  const edited = { ...rec.parentEditedLevels };
  for (let index = 0; index < levelCount; index++) edited[index] = true;
  rec.levelStars = previewParentCurrentLevel(prior, nextLevel);
  rec.parentEditedLevels = edited;
  rec.bestStars = rec.levelStars.reduce((best, stars) => Math.max(best, stars), 0);
  return rec.levelStars;
}

export function setParentCurrentLevel(gameId, nextLevel, levelCount) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const stars = updateParentCurrentLevel(state, gameId, nextLevel, levelCount);
  saveState(state);
  return stars;
}

export function prepareParentPlayerChanges(changes) {
  const state = loadState();
  migrateLegacyIfNeeded(state, false);
  for (const change of changes) {
    if (change.kind === 'level') {
      updateParentCurrentLevel(state, change.gameId, change.nextLevel, change.count);
    } else if (change.kind === 'single' && typeof change.mastered === 'boolean') {
      const rec = getRecord(state, change.gameId);
      rec.parentEditedBest = true;
      rec.bestStars = change.mastered ? MAX_STARS : 0;
    } else throw new Error('Neplatná zmena rodiča.');
  }
  return [STORAGE_KEY, JSON.stringify(state)];
}

export function unlockAllLevels(gameId, levelCount) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const levels = new Array(levelCount).fill(MAX_STARS);
  rec.levelStars = levels;
  rec.bestStars = MAX_STARS;
  saveState(state);
  return levels;
}

export function unlockAllLevelsOnce(gameId, levelCount, unlockId) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  if (state.oneTimeUnlocks?.[unlockId]) return null;

  const rec = getRecord(state, gameId);
  const levels = new Array(levelCount).fill(MAX_STARS);
  rec.levelStars = levels;
  rec.bestStars = MAX_STARS;
  if (!state.oneTimeUnlocks || typeof state.oneTimeUnlocks !== 'object' || Array.isArray(state.oneTimeUnlocks)) {
    state.oneTimeUnlocks = {};
  }
  state.oneTimeUnlocks[unlockId] = true;
  saveState(state);
  return levels;
}

export function getLevelPlays(gameId, levelCount) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const out = new Array(levelCount).fill(0).map((_, i) => Math.max(0, Math.floor(Number(rec.levelPlays[i]) || 0)));
  rec.levelPlays = out;
  saveState(state);
  return out;
}

export function incrementLevelPlays(gameId, levelIndex, levelCount) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, gameId);
  const plays = new Array(levelCount).fill(0).map((_, i) => Math.max(0, Math.floor(Number(rec.levelPlays[i]) || 0)));
  const idx = Number(levelIndex);
  if (Number.isInteger(idx) && idx >= 0 && idx < levelCount) {
    plays[idx] = (plays[idx] || 0) + 1;
  }
  rec.levelPlays = plays;
  saveState(state);
  return plays;
}

export function getBlockOutSavedState(levelIndex) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, 'blockOut');
  const saved = rec.savedStates ? rec.savedStates[levelIndex] : null;
  if (!saved || typeof saved !== 'object') return null;
  return saved;
}

export function saveBlockOutSavedState(levelIndex, levelState) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, 'blockOut');
  if (!rec.savedStates || typeof rec.savedStates !== 'object' || Array.isArray(rec.savedStates)) {
    rec.savedStates = {};
  }
  rec.savedStates[levelIndex] = levelState;
  saveState(state);
}

export function clearBlockOutSavedState(levelIndex) {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, 'blockOut');
  if (rec.savedStates && rec.savedStates[levelIndex]) {
    delete rec.savedStates[levelIndex];
    saveState(state);
  }
}

export function getBlockOutSavedStates() {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, 'blockOut');
  return rec.savedStates ? { ...rec.savedStates } : {};
}

export function clearAllBlockOutSavedStates() {
  const state = loadState();
  migrateLegacyIfNeeded(state);
  const rec = getRecord(state, 'blockOut');
  rec.savedStates = {};
  saveState(state);
}

export function getCollectedSmileyIds() {
  const state = loadState();
  if (!Array.isArray(state.smileys)) {
    return [];
  }
  return state.smileys.filter(id => Boolean(SMILEYS_MAP[id]));
}

export function awardRandomSmiley() {
  const state = loadState();
  if (!Array.isArray(state.smileys)) {
    state.smileys = [];
  }
  const collectedSet = new Set(state.smileys);
  const uncollected = SMILEYS_CATALOG.filter(s => !collectedSet.has(s.id));

  let awardedSmiley;
  let isNew = false;
  if (uncollected.length > 0) {
    const randomIndex = Math.floor(Math.random() * uncollected.length);
    awardedSmiley = uncollected[randomIndex];
    state.smileys.push(awardedSmiley.id);
    isNew = true;
    saveState(state);
  } else {
    const randomIndex = Math.floor(Math.random() * SMILEYS_CATALOG.length);
    awardedSmiley = SMILEYS_CATALOG[randomIndex];
    isNew = false;
  }

  return {
    smiley: awardedSmiley,
    isNew,
    totalCollected: new Set(state.smileys).size,
    totalAvailable: ALL_SMILEYS.length
  };
}

export function awardSmileyById(smileyId) {
  const smiley = SMILEYS_MAP[smileyId];
  if (!smiley) return null;

  const state = loadState();
  if (!Array.isArray(state.smileys)) {
    state.smileys = [];
  }
  const isNew = !state.smileys.includes(smileyId);
  if (isNew) {
    state.smileys.push(smileyId);
    saveState(state);
  }

  return {
    smiley,
    isNew,
    totalCollected: new Set(state.smileys).size,
    totalAvailable: ALL_SMILEYS.length
  };
}

export function getSmileyCollection() {
  const collectedIds = new Set(getCollectedSmileyIds());
  return ALL_SMILEYS.map(s => ({
    ...s,
    unlocked: collectedIds.has(s.id)
  }));
}

export function getPlayerStats() {
  const state = loadState();
  migrateLegacyIfNeeded(state);

  const gameRecords = state.games || {};
  let totalStars = 0;
  let totalPossibleStars = 0;
  let completed5StarLevels = 0;

  // Single star games
  const singleGames = ['yi', 'obojake', 'cudzie', 'vybraneOpakovanie', 'adaptivneOpakovanie'];
  singleGames.forEach(gid => {
    const rec = gameRecords[gid];
    const stars = rec ? clampStars(rec.bestStars) : 0;
    totalStars += stars;
    totalPossibleStars += 5;
    if (stars === 5) completed5StarLevels += 1;
  });

  // Multi-level games
  const multiGames = [
    { id: 'slovaYi', count: 8 },
    { id: 'doplnovacky_dtnl', count: 5 },
    { id: 'doplnovacky_b', count: 5 },
    { id: 'vybraneB', count: 9 },
    { id: 'vybraneM', count: 9 },
    { id: 'vybraneP', count: 9 },
    { id: 'vybraneR', count: 9 },
    { id: 'vybraneS', count: 9 },
    { id: 'vybraneV', count: 9 },
    { id: 'vybraneZ', count: 9 },
    { id: 'ratanie', count: 10 },
    { id: 'nasobenie5', count: 8 },
    { id: 'delenie5', count: 8 },
    { id: 'blockOut', count: 9 }
  ];

  multiGames.forEach(({ id, count }) => {
    const rec = gameRecords[id];
    const levels = Array.isArray(rec?.levelStars) ? rec.levelStars : [];
    totalPossibleStars += count * 5;
    for (let i = 0; i < count; i++) {
      const s = clampStars(levels[i]);
      totalStars += s;
      if (s === 5) completed5StarLevels += 1;
    }
  });

  const opakovanieRec = gameRecords.vybraneOpakovanie;
  const opakovanieStars = opakovanieRec ? clampStars(opakovanieRec.bestStars) : 0;
  const opakovaniePlays = opakovanieRec && Array.isArray(opakovanieRec.levelPlays) ? (opakovanieRec.levelPlays[0] || 0) : 0;

  const collectedSmileys = getCollectedSmileyIds();
  const vybraneGroups = [
    { letter: 'B', count: VYBRANE_B_GROUPS.length },
    { letter: 'M', count: VYBRANE_M_GROUPS.length },
    { letter: 'P', count: VYBRANE_P_GROUPS.length },
    { letter: 'R', count: VYBRANE_R_GROUPS.length },
    { letter: 'S', count: VYBRANE_S_GROUPS.length },
    { letter: 'V', count: VYBRANE_V_GROUPS.length },
    { letter: 'Z', count: VYBRANE_Z_GROUPS.length }
  ].map(({ letter, count }) => {
    const savedStars = gameRecords[`vybrane${letter}`]?.levelStars;
    const stars = Array.from({ length: count }, (_, index) => clampStars(savedStars?.[index]));
    const completed = stars.filter(value => value === MAX_STARS).length;
    return { letter, count, completed, nextLevel: stars.findIndex(value => value < MAX_STARS) + 1 };
  });

  return {
    totalStars,
    totalPossibleStars,
    completed5StarLevels,
    opakovanieStars,
    opakovaniePlays,
    vybraneGroups,
    collectedSmileysCount: collectedSmileys.length,
    totalSmileysCount: ALL_SMILEYS.length
  };
}

export function getTotalStars() {
  return getPlayerStats().totalStars;
}

export function getPlayerName() {
  const state = loadState();
  return typeof state.playerName === 'string' ? state.playerName.trim() : '';
}

export function setPlayerName(name) {
  const state = loadState();
  const trimmed = typeof name === 'string' ? name.trim() : '';
  state.playerName = trimmed;
  const updatedMath = markLauraMultiplicationByOneOnce(state);
  const updatedWords = restoreLauraVybraneProgressOnce(updatedMath || state, globalThis.navigator);
  saveState(updatedWords || updatedMath || state);
  if (updatedWords || updatedMath) window.dispatchEvent(new Event('lauricka-player-progress'));
  return trimmed;
}
