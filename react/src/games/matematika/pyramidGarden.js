import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { getFactWeight, isMastered } from '../../utils/adaptiveRepetition.js';

import { PYRAMID_STORAGE_KEY, writeGameStorage } from '../../utils/gameStorage.js';

const ROW_SIZES = [4, 3, 2, 1];
export const PYRAMID_MAX_TABLE = 7;
const PRODUCT_RANGES = [[1, 8], [9, 20], [21, 40], [41, PYRAMID_MAX_TABLE * 10]];

const FACTS = NASOBENIE_DELENIE_FACTS.filter(fact => {
  if (fact.op === 'divide') return fact.b <= PYRAMID_MAX_TABLE;
  return Math.min(fact.a, fact.b) <= PYRAMID_MAX_TABLE;
});
const FACTS_BY_ID = new Map(FACTS.map(fact => [fact.id, fact]));
const ROW_POOLS = PRODUCT_RANGES.map(([min, max]) => FACTS.filter(fact => {
  const product = fact.op === 'multiply' ? fact.result : fact.a;
  return product >= min && product <= max;
}));

export function getPyramidFact(id) {
  return FACTS_BY_ID.get(id);
}

export function getPyramidRoundSize(garden) {
  return garden.rows.reduce((total, row) => total + row.length, 0);
}

export function hasPyramidPractice(progress) {
  return FACTS.some(fact => !isMastered(progress[fact.id]));
}

function factFamily(fact) {
  const factor = fact.op === 'multiply' ? fact.a : fact.result;
  return [Math.min(factor, fact.b), Math.max(factor, fact.b)].join(':');
}

export function plantPyramid(garden, practiceProgress) {
  const previous = new Set(garden.rows?.flat());
  const previousTop = getPyramidFact(garden.rows?.flat().at(-1));
  const appearances = { ...garden.appearances };

  const rows = ROW_POOLS.map((pool, level) => {
    const isTop = level === ROW_SIZES.length - 1;
    const selected = new Set();
    const families = new Set();
    const candidates = pool.filter(fact => !isMastered(practiceProgress[fact.id])).map(fact => ({
      fact,
      family: factFamily(fact),
      repeated: Number(previous.has(fact.id)),
      appearances: appearances[fact.id] ?? 0,
      // Among equally practiced examples, favor facts that need more work.
      priority: -Math.log1p(-Math.random()) / getFactWeight(practiceProgress[fact.id])
    }));

    function pick(operation) {
      const remaining = candidates.filter(({ fact }) => !selected.has(fact.id));
      const eligible = remaining.filter(({ fact }) => !operation || fact.op === operation);
      const ranked = (eligible.length ? eligible : remaining).sort((a, b) => (
        a.repeated - b.repeated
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
      const size = Math.min(ROW_SIZES[level], candidates.length);
      if (size >= 1) pick(first);
      if (size >= 2) pick(first === 'multiply' ? 'divide' : 'multiply');
      while (selected.size < size) pick();
    }
    return [...selected];
  });

  return { ...garden, appearances, rows, solved: [], missed: [] };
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
  return {
    ...garden,
    solved,
    flowers: garden.flowers + Number(solved.length === getPyramidRoundSize(garden))
  };
}

export function loadGarden(practiceProgress) {
  try {
    const garden = JSON.parse(localStorage.getItem(PYRAMID_STORAGE_KEY));
    if (garden && Number.isSafeInteger(garden.flowers) && garden.flowers >= 0
      && Array.isArray(garden.rows) && garden.rows.length === ROW_SIZES.length
      && garden.rows.every((row, i) => Array.isArray(row) && row.length <= ROW_SIZES[i]
        && row.every(id => FACTS_BY_ID.has(id)))
      && [garden.solved, garden.missed].every(list => Array.isArray(list)
        && list.every(id => garden.rows.some(row => row.includes(id))))) {
      if (getPyramidRoundSize(garden) > 0) {
        if (activePyramidRow(garden) === -1) return garden;
        const rows = garden.rows.map(row => row.filter(id => garden.solved.includes(id) || !isMastered(practiceProgress[id])));
        const updated = { ...garden, rows, missed: garden.missed.filter(id => rows.some(row => row.includes(id))) };
        if (activePyramidRow(updated) !== -1) return updated;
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
