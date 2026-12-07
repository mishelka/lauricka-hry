import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { applyAnswer, MASTERY_STREAK } from '../../utils/adaptiveRepetition.js';
import { writeGameStorage } from '../../utils/gameStorage.js';

const STORAGE_KEY = 'laurickaPyramidGarden:v1';
const ROW_SIZES = [4, 3, 2, 1];
const PRODUCT_RANGES = [[1, 8], [9, 12], [15, 16], [20, 25]];
export const ROUND_SIZE = ROW_SIZES.reduce((sum, size) => sum + size, 0);

const FACTS = NASOBENIE_DELENIE_FACTS.filter(fact => (
  fact.b <= 5 && (fact.op === 'multiply' ? fact.a : fact.result) <= 5
));
const FACTS_BY_ID = new Map(FACTS.map(fact => [fact.id, fact]));
const ROW_POOLS = PRODUCT_RANGES.map(([min, max]) => FACTS.filter(fact => {
  const product = fact.op === 'multiply' ? fact.result : fact.a;
  return product >= min && product <= max;
}));

export function getPyramidFact(id) {
  return FACTS_BY_ID.get(id);
}

export function plantPyramid(garden, practiceProgress) {
  function knowledge(fact) {
    const practice = practiceProgress[fact.id]?.streak ?? 0;
    return Math.min(MASTERY_STREAK, practice + (garden.progress[fact.id]?.streak ?? 0));
  }

  const rows = ROW_POOLS.map((pool, level) => {
    const direction = level === 0 ? -1 : 1;
    const ranked = pool.map(fact => ({ fact, random: Math.random() })).sort((x, y) => {
      const byKnowledge = direction * (knowledge(x.fact) - knowledge(y.fact));
      const byPractice = (garden.progress[x.fact.id]?.correct ?? 0) - (garden.progress[y.fact.id]?.correct ?? 0);
      return byKnowledge || byPractice || x.random - y.random;
    }).map(({ fact }) => fact);

    if (level === ROW_SIZES.length - 1) return [ranked[0].id];

    const multiplication = ranked.find(fact => fact.op === 'multiply');
    const division = ranked.find(fact => fact.op === 'divide');
    const rest = ranked.filter(fact => fact !== multiplication && fact !== division);
    return [multiplication, division, ...rest].slice(0, ROW_SIZES[level]).map(fact => fact.id);
  });

  return { ...garden, rows, solved: [], missed: [] };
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
