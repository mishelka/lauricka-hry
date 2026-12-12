import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { getFactWeight, isMastered } from '../../utils/adaptiveRepetition.js';

import { PYRAMID_STORAGE_KEY, writeGameStorage } from '../../utils/gameStorage.js';

const LEGACY_SPECIES = 6;
export const PYRAMID_LEVEL_COUNT = 30;

const TIERS = [
  { maxTable: 5, limits: [6, 12, 24, 50] },
  { maxTable: 7, limits: [6, 12, 24, 42, 70] },
  { maxTable: 10, limits: [6, 12, 24, 42, 63, 100] }
].map(({ maxTable, limits }) => ({
  maxTable,
  pools: limits.map((limit, index) => NASOBENIE_DELENIE_FACTS.filter(fact => {
    const product = fact.op === 'multiply' ? fact.result : fact.a;
    const table = fact.op === 'multiply' ? Math.min(fact.a, fact.b) : fact.b;
    return table <= maxTable && product > (limits[index - 1] ?? 0) && product <= limit;
  }))
}));

const FACTS_BY_ID = new Map(NASOBENIE_DELENIE_FACTS.map(fact => [fact.id, fact]));

export function getMasteredPyramidLevels(garden) {
  if (Array.isArray(garden.masteredLevels)) {
    return [...new Set(garden.masteredLevels.filter(level =>
      Number.isInteger(level) && level > 0 && level <= PYRAMID_LEVEL_COUNT))].sort((a, b) => a - b);
  }
  const legacy = garden.legacyFlowers ?? garden.flowers;
  const count = Math.min(PYRAMID_LEVEL_COUNT, Math.min(LEGACY_SPECIES, legacy) + garden.flowers - legacy);
  return Array.from({ length: count }, (_, index) => index + 1);
}

export function getCompletedPyramidLevels(garden) {
  return getMasteredPyramidLevels(garden).length;
}

export function readSavedPyramidFlowerCount() {
  try {
    const saved = JSON.parse(localStorage.getItem(PYRAMID_STORAGE_KEY));
    if (Array.isArray(saved?.masteredLevels)) return getCompletedPyramidLevels(saved);
    const flowers = saved?.flowers;
    if (!Number.isSafeInteger(flowers) || flowers < 0) return 0;
    const legacy = saved.legacyFlowers;
    return getCompletedPyramidLevels({
      flowers,
      legacyFlowers: Number.isSafeInteger(legacy) && legacy >= 0 && legacy <= flowers ? legacy : flowers
    });
  } catch {
    return 0;
  }
}

export function setPyramidLevelMastered(garden, level, mastered) {
  if (!Number.isInteger(level) || level < 1 || level > PYRAMID_LEVEL_COUNT || typeof mastered !== 'boolean') {
    throw new Error('Neplatná úroveň pyramídy.');
  }
  const levels = new Set(getMasteredPyramidLevels(garden));
  if (mastered) levels.add(level);
  else levels.delete(level);
  return { ...garden, masteredLevels: [...levels].sort((a, b) => a - b) };
}

export function setParentPyramidCurrentLevel(garden, nextLevel, practiceProgress) {
  if (!Number.isInteger(nextLevel) || nextLevel < 1 || nextLevel > PYRAMID_LEVEL_COUNT + 1) {
    throw new Error('Neplatná úroveň pyramídy.');
  }
  const current = getPyramidLevel(garden);
  const updated = { ...garden, masteredLevels: Array.from({ length: nextLevel - 1 }, (_, index) => index + 1) };
  // Keep the current board when marking all levels, or when it already matches.
  if (nextLevel > PYRAMID_LEVEL_COUNT || (nextLevel === current && activePyramidRow(garden) !== -1)) return updated;
  // Keep a displaced board so lowering the selected level never loses answers.
  const boards = { ...updated.parentSavedBoards,
    [current]: { rows: garden.rows, solved: garden.solved, missed: garden.missed } };
  const saved = boards[nextLevel];
  delete boards[nextLevel];
  const validSaved = saved && Array.isArray(saved.rows) && Array.isArray(saved.solved) && Array.isArray(saved.missed)
    && saved.rows.every(row => Array.isArray(row) && row.every(id => FACTS_BY_ID.has(id)))
    && saved.solved.length < saved.rows.flat().length;
  const next = validSaved
    ? { ...updated, ...saved, roundLevel: nextLevel }
    : plantPyramid(updated, practiceProgress);
  return { ...ensureLateTables(next, practiceProgress), parentSavedBoards: boards };
}

export function getPyramidFlowerCount(garden, index) {
  const legacy = garden.legacyFlowers ?? garden.flowers;
  return index < Math.min(LEGACY_SPECIES, legacy)
    ? Math.ceil((legacy - index) / LEGACY_SPECIES)
    : 1;
}

export function getPyramidLevel(garden) {
  if (Number.isInteger(garden.roundLevel) && garden.roundLevel >= 1 && garden.roundLevel <= PYRAMID_LEVEL_COUNT) return garden.roundLevel;
  const complete = getPyramidRoundSize(garden) > 0 && activePyramidRow(garden) === -1;
  return Math.max(1, Math.min(PYRAMID_LEVEL_COUNT, getCompletedPyramidLevels(garden) + Number(!complete)));
}

export function getPyramidMaxTable(level) {
  return tierForLevel(level).maxTable;
}

function tierForLevel(level) {
  return TIERS[Math.floor((level - 1) / 10)];
}

export function getPyramidFact(id) {
  return FACTS_BY_ID.get(id);
}

export function getPyramidRoundSize(garden) {
  return garden.rows.reduce((total, row) => total + row.length, 0);
}

function factFamily(fact) {
  const factor = fact.op === 'multiply' ? fact.a : fact.result;
  return [Math.min(factor, fact.b), Math.max(factor, fact.b)].join(':');
}

function masteryRank(stat) {
  if (isMastered(stat)) return 3;
  const streak = Number(stat?.streak);
  return Number.isFinite(streak) ? Math.min(2, Math.max(0, Math.floor(streak))) : 0;
}

export function plantPyramid(garden, practiceProgress, selectedLevel) {
  const completed = new Set(getMasteredPyramidLevels(garden));
  const level = selectedLevel ?? (Array.from({ length: PYRAMID_LEVEL_COUNT }, (_, index) => index + 1)
    .find(index => !completed.has(index)) ?? PYRAMID_LEVEL_COUNT);
  const { pools } = tierForLevel(level);
  const previous = new Set(garden.rows?.flat());
  const previousTop = getPyramidFact(garden.rows?.flat().at(-1));
  const appearances = { ...garden.appearances };

  const rows = pools.map((pool, index) => {
    const rowSize = pools.length - index;
    const isTop = rowSize === 1;
    const selected = new Set();
    const families = new Set();
    const candidates = pool.map(fact => ({
      mastery: masteryRank(practiceProgress[fact.id]),
      fact,
      family: factFamily(fact),
      repeated: Number(previous.has(fact.id)),
      appearances: appearances[fact.id] ?? 0,
      // Among equally practiced examples, favor facts that need more work.
      priority: -Math.log1p(-Math.random()) / getFactWeight(practiceProgress[fact.id])
    }));

    function pick(operation) {
      const remaining = candidates.filter(({ fact }) => !selected.has(fact.id));
      // Operation balance and variety break ties; they never outrank mastery.
      const ranked = remaining.sort((a, b) => (
        a.mastery - b.mastery
        || Number(Boolean(operation) && a.fact.op !== operation)
          - Number(Boolean(operation) && b.fact.op !== operation)
        || a.repeated - b.repeated
        || a.appearances - b.appearances
        || Number(families.has(a.family)) - Number(families.has(b.family))
        || a.priority - b.priority
      ));
      const { fact, family } = ranked[0];
      selected.add(fact.id);
      families.add(family);
      appearances[fact.id] = (appearances[fact.id] ?? 0) + 1;
    }

    if (isTop) {
      if (candidates.length) pick(previousTop?.op === 'multiply' ? 'divide' : previousTop ? 'multiply' : undefined);
    } else {
      const first = Math.random() < 0.5 ? 'multiply' : 'divide';
      const size = Math.min(rowSize, candidates.length);
      if (size >= 1) pick(first);
      if (size >= 2) pick(first === 'multiply' ? 'divide' : 'multiply');
      while (selected.size < size) pick();
    }
    return [...selected];
  });

  return ensureLateTables(
    { ...garden, legacyFlowers: garden.legacyFlowers ?? garden.flowers, roundLevel: level, appearances, rows, solved: [], missed: [] },
    practiceProgress, previous
  );
}

const LATE_TABLE_ROWS = [[8, 2], [9, 3], [10, 4]];

function usesTable(fact, table) {
  return fact.op === 'multiply' ? fact.a === table || fact.b === table : fact.b === table;
}

function ensureLateTables(garden, practiceProgress, previous = new Set()) {
  const level = getPyramidLevel(garden);
  if (level < 21 || getMasteredPyramidLevels(garden).includes(level) || activePyramidRow(garden) < 0) return garden;
  const { pools } = tierForLevel(level);
  const frozen = new Set([...garden.solved, ...garden.missed]);
  if (garden.rows.length !== pools.length) {
    // Replace a stale unplayed board, but never erase answers already entered.
    return frozen.size ? garden : plantPyramid(garden, practiceProgress, level);
  }
  const rows = garden.rows.map(row => [...row]);
  const appearances = { ...garden.appearances };
  const existing = new Set(rows.flat());
  let changed = false;
  const mastery = id => masteryRank(practiceProgress[id]);
  for (const [table, index] of LATE_TABLE_ROWS) {
    if (rows[index].some(id => usesTable(getPyramidFact(id), table))) continue;
    const candidates = pools[index].filter(fact => usesTable(fact, table) && !existing.has(fact.id));
    const replaceable = rows[index].filter(id => !frozen.has(id) && candidates.some(fact => fact.op === getPyramidFact(id).op))
      .sort((a, b) => mastery(b) - mastery(a));
    const removed = replaceable[0];
    if (!removed) continue;
    const { id } = candidates.filter(fact => fact.op === getPyramidFact(removed).op).sort((a, b) =>
      mastery(a.id) - mastery(b.id) ||
      Number(previous.has(a.id)) - Number(previous.has(b.id)) ||
      (appearances[a.id] ?? 0) - (appearances[b.id] ?? 0)
    )[0];
    rows[index][rows[index].indexOf(removed)] = id;
    existing.delete(removed);
    existing.add(id);
    appearances[id] = (appearances[id] ?? 0) + 1;
    changed = true;
  }
  return changed ? { ...garden, rows, appearances } : garden;
}

export function activePyramidRow(garden) {
  return garden.rows.findIndex(row => row.some(id => !garden.solved.includes(id)));
}

export function waterPlant(garden, id, answer) {
  const row = garden.rows[activePyramidRow(garden)];
  if (!row?.includes(id) || garden.solved.includes(id)) return garden;

  if (getPyramidFact(id).result !== answer) {
    return garden.missed.includes(id) ? garden : { ...garden, missed: [...garden.missed, id] };
  }

  const solved = [...garden.solved, id];
  if (solved.length !== getPyramidRoundSize(garden)) return { ...garden, solved };
  const earned = setPyramidLevelMastered(garden, getPyramidLevel(garden), true);
  return { ...earned, solved, flowers: garden.flowers + 1 };
}

export function loadGarden(practiceProgress) {
  try {
    const garden = JSON.parse(localStorage.getItem(PYRAMID_STORAGE_KEY));
    if (garden && Number.isSafeInteger(garden.flowers) && garden.flowers >= 0
      && Array.isArray(garden.rows) && [4, 5, 6].includes(garden.rows.length)
      && garden.rows.every((row, i) => Array.isArray(row) && row.length <= garden.rows.length - i
        && row.every(id => FACTS_BY_ID.has(id)))
      && [garden.solved, garden.missed].every(list => Array.isArray(list)
        && list.every(id => garden.rows.some(row => row.includes(id))))) {
      if (getPyramidRoundSize(garden) > 0) {
        return ensureLateTables({ ...garden, legacyFlowers: garden.legacyFlowers ?? garden.flowers, roundLevel: getPyramidLevel(garden) }, practiceProgress);
      }
      return plantPyramid(garden, practiceProgress);
    }
  } catch {
    // The game can start even when browser storage is unavailable.
  }
  return plantPyramid({ flowers: 0 }, practiceProgress);
}

export function saveGarden(garden) {
  try {
    writeGameStorage(PYRAMID_STORAGE_KEY, JSON.stringify(garden));
  } catch {
    // The current game is still playable in memory.
  }
}
