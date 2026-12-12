import assert from 'node:assert/strict';
import test from 'node:test';
import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { getMasteryTarget, MASTERY_STREAK } from '../../utils/adaptiveRepetition.js';
import {
  activePyramidRow, getCompletedPyramidLevels, getPyramidFact, getPyramidFlowerCount,
  getMasteredPyramidLevels, setPyramidLevelMastered, setParentPyramidCurrentLevel, getPyramidLevel, getPyramidMaxTable, getPyramidRoundSize, loadGarden, plantPyramid,
  readSavedPyramidFlowerCount, saveGarden, waterPlant
} from './pyramidGarden.js';

function solveRound(garden) {
  for (const id of garden.rows.flat()) {
    garden = waterPlant(garden, id, getPyramidFact(id).result);
  }
  return garden;
}

test('all 30 levels have the expected table limits, floor sizes, and one flower each', () => {
  let garden = { flowers: 0 };
  for (let level = 1; level <= 30; level++) {
    garden = plantPyramid(garden, {});
    assert.equal(getPyramidLevel(garden), level);
    const floors = 4 + Math.floor((level - 1) / 10);
    const limit = [5, 7, 10][floors - 4];
    assert.equal(getPyramidMaxTable(level), limit);
    assert.deepEqual(garden.rows.map(row => row.length), Array.from({ length: floors }, (_, i) => floors - i));
    assert.equal(new Set(garden.rows.flat()).size, getPyramidRoundSize(garden));

    let largestProduct = 0;
    for (const [index, row] of garden.rows.entries()) {
      const facts = row.map(getPyramidFact);
      const products = facts.map(fact => fact.op === 'multiply' ? fact.result : fact.a);
      assert.ok(Math.min(...products) > largestProduct);
      largestProduct = Math.max(...products);
      assert.ok(facts.every(fact => (fact.op === 'multiply' ? Math.min(fact.a, fact.b) : fact.b) <= limit));
      if (index < floors - 1) assert.equal(new Set(facts.map(fact => fact.op)).size, 2);
    }

    garden = solveRound(garden);
    assert.equal(activePyramidRow(garden), -1);
    assert.equal(getCompletedPyramidLevels(garden), level);
    assert.equal(garden.flowers, level);
  }
});

test('each tier includes its full exercise pool and rounds stay playable with mastered facts', () => {
  const mastered = Object.fromEntries(NASOBENIE_DELENIE_FACTS.map(fact => [fact.id, { streak: MASTERY_STREAK }]));
  const stages = [[0, 5, 10, 125], [10, 7, 15, 161], [20, 10, 21, 200]];
  for (const [flowers, table, size, expectedCount] of stages) {
    const start = { flowers, legacyFlowers: 0 };
    assert.equal(getPyramidRoundSize(plantPyramid(start, mastered)), size);
    const eligible = NASOBENIE_DELENIE_FACTS.filter(fact => (
      (fact.op === 'multiply' ? Math.min(fact.a, fact.b) : fact.b) <= table
    ));
    assert.equal(eligible.length, expectedCount);
    for (const { id } of eligible) {
      const progress = { ...mastered, [id]: { streak: getMasteryTarget(id) - 1, masteryTarget: getMasteryTarget(id) } };
      assert.ok(plantPyramid(start, progress).rows.flat().includes(id), id);
    }
  }
  assert.equal(getPyramidFact('multiply-10-10').result, 100);
});

test('adjacent flowers rotate exercises when mastery is equal', t => {
  let seed = 41;
  t.mock.method(Math, 'random', () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  let garden = plantPyramid({ flowers: 20, legacyFlowers: 0 }, {});
  const seen = new Set(garden.rows.flat());
  for (let round = 0; round < 80; round++) {
    const next = plantPyramid(garden, {});
    const previous = new Set(garden.rows.flat());
    assert.ok(next.rows.flat().every(id => !previous.has(id)));
    for (const id of next.rows.flat()) seen.add(id);
    garden = next;
  }
  assert.equal(seen.size, NASOBENIE_DELENIE_FACTS.length);
});

test('legacy saves preserve won species, duplicates, and the board in progress', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  try {
    const previous = plantPyramid({ flowers: 0 }, {});
    const oldGarden = {
      flowers: 8,
      rows: previous.rows,
      solved: [previous.rows[0][0]],
      missed: [previous.rows[0][1]],
      appearances: previous.appearances,
      progress: { 'multiply-2-2': { streak: 1 } }
    };
    saveGarden(oldGarden);
    const before = new Map(values);
    const loaded = loadGarden({ [oldGarden.missed[0]]: { streak: MASTERY_STREAK } });
    assert.deepEqual(values, before);
    assert.deepEqual(loaded, { ...oldGarden, legacyFlowers: 8, roundLevel: 7 });
    assert.equal(getCompletedPyramidLevels(loaded), 6);
    assert.deepEqual(Array.from({ length: 6 }, (_, index) => getPyramidFlowerCount(loaded, index)), [2, 2, 1, 1, 1, 1]);

    const completed = solveRound(loaded);
    assert.equal(completed.flowers, 9);
    assert.equal(getCompletedPyramidLevels(completed), 7);
    assert.equal(getPyramidFlowerCount(completed, 6), 1);
    assert.equal(waterPlant(completed, completed.rows.at(-1)[0], 1), completed);
    saveGarden(completed);
    assert.deepEqual(loadGarden({}), completed);
    assert.equal(getPyramidLevel(plantPyramid(completed, {})), 8);
  } finally {
    delete globalThis.localStorage;
  }
});

test('parent adjusts an individual pyramid level without claiming earlier flowers or losing the ongoing board', () => {
  const start = plantPyramid({ flowers: 0 }, {});
  const marked = setPyramidLevelMastered(start, 30, true);
  assert.deepEqual(getMasteredPyramidLevels(marked), [30]);
  assert.deepEqual(marked.rows, start.rows);
  const played = solveRound(marked);
  assert.deepEqual(getMasteredPyramidLevels(played), [1, 30]);
  const removed = setPyramidLevelMastered(played, 1, false);
  assert.deepEqual(getMasteredPyramidLevels(removed), [30]);
  assert.equal(getPyramidLevel(plantPyramid(removed, {})), 1);
});

test('selecting a flower level preserves the old board and opens the chosen level', () => {
  const start = plantPyramid({ flowers: 0 }, {});
  const fact = start.rows[0][0];
  const inProgress = waterPlant(start, fact, getPyramidFact(fact).result);
  const moved = setParentPyramidCurrentLevel(inProgress, 12, {});
  assert.equal(getPyramidLevel(moved), 12);
  assert.deepEqual(getMasteredPyramidLevels(moved), Array.from({ length: 11 }, (_, i) => i + 1));
  assert.deepEqual(moved.solved, []);
  const returned = setParentPyramidCurrentLevel(moved, 1, {});
  assert.equal(getPyramidLevel(returned), 1);
  assert.deepEqual(getMasteredPyramidLevels(returned), []);
  assert.deepEqual(returned.rows, inProgress.rows);
  assert.deepEqual(returned.solved, inProgress.solved);
  const complete = solveRound(returned);
  const replay = setParentPyramidCurrentLevel(complete, 1, {});
  assert.equal(getPyramidLevel(replay), 1);
  assert.ok(activePyramidRow(replay) >= 0);
});


test('the menu counts the same unique collected flowers as the garden', () => {
  const prior = globalThis.localStorage;
  let stored = null;
  try {
    globalThis.localStorage = { getItem: () => stored };
    assert.equal(readSavedPyramidFlowerCount(), 0);
    stored = '{"flowers":10,"legacyFlowers":8}';
    assert.equal(readSavedPyramidFlowerCount(), 8);
    stored = '{"flowers":10,"masteredLevels":[1,2,2,30,31,0]}';
    assert.equal(readSavedPyramidFlowerCount(), 3);
    stored = '{';
    assert.equal(readSavedPyramidFlowerCount(), 0);
  } finally {
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});

function usesHighTable(id, n) {
  const fact = getPyramidFact(id);
  return fact.op === 'multiply' ? fact.a === n || fact.b === n : fact.b === n;
}

test('each of the last ten flower boards includes 8, 9 and 10 even with lower tables prioritized', () => {
  const progress = Object.fromEntries(NASOBENIE_DELENIE_FACTS
    .filter(fact => [8, 9, 10].some(n => usesHighTable(fact.id, n)))
    .map(fact => [fact.id, { streak: MASTERY_STREAK }]));
  for (let level = 21; level <= 30; level++) {
    for (let sample = 0; sample < 30; sample++) {
      const board = plantPyramid({ flowers: level - 1, legacyFlowers: 0 }, progress);
      assert.equal(getPyramidLevel(board), level);
      for (const n of [8, 9, 10]) assert.ok(board.rows.flat().some(id => usesHighTable(id, n)), `level ${level}: ${n}`);
    }
  }
});

test('an unfinished level 30 introduces higher tables without replacing answered examples or flowers', () => {
  const old = plantPyramid({ flowers: 20, legacyFlowers: 0 }, {});
  const rows = old.rows.map(row => row.filter(id => ![8, 9, 10].some(n => usesHighTable(id, n))));
  // Construct an old saved board with at least one lower-table tile of each operation in these rows.
  for (const [i, mul, div] of [[2, 'multiply-4-4', 'divide-20-5'], [3, 'multiply-6-5', 'divide-36-6'], [4, 'multiply-7-7', 'divide-49-7']]) {
    rows[i] = [mul, div];
  }
  rows[5] = ['divide-70-7'];
  const saved = { ...old, roundLevel: 30, flowers: 29, rows, solved: [rows[0][0]], missed: [rows[0][1]] };
  const before = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => JSON.stringify(saved) };
  try {
    const restored = loadGarden({});
    assert.equal(getPyramidLevel(restored), 30);
    assert.deepEqual(restored.solved, saved.solved);
    assert.deepEqual(restored.missed, saved.missed);
    assert.equal(restored.flowers, 29);
    for (const n of [8, 9, 10]) assert.ok(restored.rows.flat().some(id => usesHighTable(id, n)), n);
  } finally { globalThis.localStorage = before; }
});

test('a stale unplayed board from the middle tier is rebuilt at level 30 without losing flowers', () => {
  const prior = globalThis.localStorage;
  const old = plantPyramid({ flowers: 15, legacyFlowers: 0 }, {});
  const saved = { ...old, roundLevel: 30, flowers: 29 };
  globalThis.localStorage = { getItem: () => JSON.stringify(saved) };
  try {
    const restored = loadGarden({});
    assert.equal(getPyramidLevel(restored), 30);
    assert.deepEqual(restored.rows.map(row => row.length), [6, 5, 4, 3, 2, 1]);
    assert.deepEqual(getMasteredPyramidLevels(restored), getMasteredPyramidLevels(saved));
    assert.equal(restored.flowers, 29);
    for (const n of [8, 9, 10]) assert.ok(restored.rows.flat().some(id => usesHighTable(id, n)), n);
  } finally { globalThis.localStorage = prior; }
});

test('mastery beats operation, recency and appearance count when picking the top exercise', () => {
  const favoured = 'multiply-7-7';
  const progress = Object.fromEntries(NASOBENIE_DELENIE_FACTS
    .map(({ id }) => [id, { streak: 2, masteryTarget: MASTERY_STREAK }]));
  progress[favoured] = { streak: 1, masteryTarget: MASTERY_STREAK };
  const old = { flowers: 20, legacyFlowers: 0, rows: [[favoured]], appearances: { [favoured]: 99 } };
  const next = plantPyramid(old, progress, 20);
  assert.deepEqual(next.rows.at(-1), [favoured]);
});

test('rows choose unpracticed facts before partly mastered or green facts even without operation balance', () => {
  const unpracticed = ['multiply-2-2', 'multiply-2-3', 'multiply-3-2', 'multiply-1-2'];
  const progress = Object.fromEntries(NASOBENIE_DELENIE_FACTS
    .map(({ id, op }) => [id, { streak: op === 'divide' ? 1 : 3, masteryTarget: MASTERY_STREAK }]));
  for (const id of unpracticed) delete progress[id];
  const next = plantPyramid({ flowers: 0 }, progress);
  assert.deepEqual(new Set(next.rows[0]), new Set(unpracticed));
});
