import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { applyAnswer, MASTERY_STREAK } from '../../utils/adaptiveRepetition.js';

import { writeGameStorage } from '../../utils/gameStorage.js';

const STORAGE_KEY = 'laurickaPyramidGarden:v1';
const ROW_SIZES = [4, 3, 2, 1];
const PRODUCT_RANGES = [[1, 8], [9, 12], [15, 16], [20, 25]];
export const ROUND_SIZE = ROW_SIZES.reduce((sum, size) => sum + size, 0);

const FACTS = NASOBENIE_DELENIE_FACTS.filter(fact => {
  if (fact.op === 'divide') return fact.b >= 2 && fact.b <= 5 && fact.result <= 5;
  return fact.a <= 5 && fact.b <= 5 && (fact.a >= 2 || fact.b >= 2);
});
const FACTS_BY_ID = new Map(FACTS.map(fact => [fact.id, fact]));
const ROW_POOLS = PRODUCT_RANGES.map(([min, max]) => FACTS.filter(fact => {
  const product = fact.op === 'multiply' ? fact.result : fact.a;
  return product >= min && product <= max;
}));

export function getPyramidFact(id) {
  return FACTS_BY_ID.get(id);
}

function factFamily(fact) {
  const factor = fact.op === 'multiply' ? fact.a : fact.result;
  return [Math.min(factor, fact.b), Math.max(factor, fact.b)].join(':');
}

export function plantPyramid(garden, practiceProgress) {
  const previous = new Set(garden.rows?.flat());
  const previousTop = getPyramidFact(garden.rows?.at(-1)?.[0]);
  const appearances = { ...garden.appearances };

  function knowledge(fact) {
    const practice = practiceProgress[fact.id]?.streak ?? 0;
    return Math.min(MASTERY_STREAK, practice + (garden.progress[fact.id]?.streak ?? 0));
  }

  const rows = ROW_POOLS.map((pool, level) => {
    const isTop = level === ROW_SIZES.length - 1;
    const direction = level === 0 ? -1 : 1;
    const selected = new Set();
    const families = new Set();
    const candidates = pool.map(fact => ({
      fact,
      family: factFamily(fact),
      repeated: Number(previous.has(fact.id)),
      appearances: appearances[fact.id] ?? 0,
      knowledge: direction * knowledge(fact),
      random: Math.random()
    }));

    function pick(operation) {
      const remaining = candidates.filter(({ fact }) => !selected.has(fact.id));
      const eligible = remaining.filter(({ fact }) => !operation || fact.op === operation);
      const ranked = (eligible.length ? eligible : remaining).sort((a, b) => (
        a.repeated - b.repeated
        || Number(families.has(a.family)) - Number(families.has(b.family))
        || a.appearances - b.appearances
        || a.knowledge - b.knowledge
        || a.random - b.random
      ));
      const { fact, family } = ranked[0];
      selected.add(fact.id);
      families.add(family);
      appearances[fact.id] = (appearances[fact.id] ?? 0) + 1;
    }

    if (isTop) {
      pick(previousTop?.op === 'multiply' ? 'divide' : previousTop ? 'multiply' : undefined);
    } else {
      const first = Math.random() < 0.5 ? 'multiply' : 'divide';
      pick(first);
      pick(first === 'multiply' ? 'divide' : 'multiply');
      while (selected.size < ROW_SIZES[level]) pick();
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
    progress: applyAnswer(garden.progress, id, !garden.missed.includes(id)),
    flowers: garden.flowers + Number(solved.length === ROUND_SIZE)
  };
}

export function loadGarden(practiceProgress) {
  try {
    const garden = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (garden && Number.isSafeInteger(garden.flowers) && garden.flowers >= 0 && garden.progress
      && Array.isArray(garden.rows) && garden.rows.length === ROW_SIZES.length
      && garden.rows.every((row, i) => Array.isArray(row) && row.length === ROW_SIZES[i]
        && row.every(id => FACTS_BY_ID.has(id)))
      && [garden.solved, garden.missed].every(list => Array.isArray(list)
        && list.every(id => garden.rows.some(row => row.includes(id))))) {
      return garden;
    }
  } catch {
    // The game can start even when browser storage is unavailable.
  }
  return plantPyramid({ flowers: 0, progress: {} }, practiceProgress);
}

export function saveGarden(garden) {
  try {
    writeGameStorage(STORAGE_KEY, JSON.stringify(garden));
  } catch {
    // The current game is still playable in memory.
  }
}
