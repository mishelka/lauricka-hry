import assert from 'node:assert/strict';
import test from 'node:test';
import { NASOBENIE_DELENIE_FACTS } from '../../data/nasobenieDelenieData.js';
import { MASTERY_STREAK } from '../../utils/adaptiveRepetition.js';
import { activePyramidRow, getPyramidFact, getPyramidRoundSize, hasPyramidPractice, loadGarden, plantPyramid, saveGarden, waterPlant } from './pyramidGarden.js';

test('adjacent flowers use different examples with both operations and increasing difficulty', t => {
  let seed = 41;
  t.mock.method(Math, 'random', () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  let garden = plantPyramid({ flowers: 0, progress: {} }, {});
  const familiar = Object.fromEntries(garden.rows.flat().map(id => [id, { streak: MASTERY_STREAK - 1 }]));
  const seenExamples = new Set(garden.rows.flat());

  for (let round = 0; round < 80; round++) {
    const next = plantPyramid(garden, familiar);
    const previousIds = new Set(garden.rows.flat());
    assert.deepEqual(next.rows.map(row => row.length), [4, 3, 2, 1]);
    assert.equal(new Set(next.rows.flat()).size, 10);
    assert.ok(next.rows.flat().every(id => !previousIds.has(id)));

    let largestProduct = 0;
    for (const [index, row] of next.rows.entries()) {
      const facts = row.map(getPyramidFact);
      const products = facts.map(fact => fact.op === 'multiply' ? fact.result : fact.a);
      assert.ok(Math.min(...products) > largestProduct);
      largestProduct = Math.max(...products);
      if (index < 3) assert.equal(new Set(facts.map(fact => fact.op)).size, 2);
    }

    const top = getPyramidFact(next.rows[3][0]);
    assert.notEqual(top.op, getPyramidFact(garden.rows[3][0]).op);
    for (const id of next.rows.flat()) seenExamples.add(id);
    garden = next;
  }

  const expected = NASOBENIE_DELENIE_FACTS.filter(fact => (
    fact.op === 'multiply' ? fact.a <= 7 || fact.b <= 7 : fact.b <= 7
  ));
  assert.equal(expected.length, 161);
  assert.deepEqual(seenExamples, new Set(expected.map(fact => fact.id)));
  assert.equal(getPyramidFact('multiply-7-10').result, 70);
  assert.equal(getPyramidFact('divide-70-7').result, 10);
  assert.equal(getPyramidFact('multiply-8-8'), undefined);
});

test('mastered examples never fill unavailable spaces and a short pyramid still earns a flower', () => {
  const progress = Object.fromEntries(NASOBENIE_DELENIE_FACTS.map(fact => [fact.id, { streak: MASTERY_STREAK }]));
  const initial = { flowers: 2 };
  assert.equal(hasPyramidPractice(progress), false);
  assert.equal(getPyramidRoundSize(plantPyramid(initial, progress)), 0);

  const id = 'multiply-2-2';
  progress[id] = { streak: MASTERY_STREAK - 1 };
  assert.equal(hasPyramidPractice(progress), true);
  const garden = plantPyramid(initial, progress);
  assert.deepEqual(garden.rows.flat(), [id]);
  const missed = waterPlant(garden, id, 3);
  assert.deepEqual(missed.missed, [id]);
  assert.equal(missed.flowers, 2);
  const completed = waterPlant(missed, id, 4);
  assert.equal(activePyramidRow(completed), -1);
  assert.equal(completed.flowers, 3);
  assert.equal(waterPlant(completed, id, 4).flowers, 3);
});

test('older local saves keep the active flower, solved answers and mistakes after progress changes', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  try {
    const { appearances, ...oldGarden } = plantPyramid({ flowers: 3, progress: {} }, {});
    oldGarden.solved = [oldGarden.rows[0][0]];
    oldGarden.missed = [oldGarden.rows[0][1]];
    saveGarden(oldGarden);
    const loaded = loadGarden({});
    assert.deepEqual(loaded, oldGarden);
    const next = plantPyramid(loaded, {});
    assert.equal(next.flowers, 3);
    assert.equal(Object.keys(next.appearances).length, 10);
    saveGarden(next);
    assert.deepEqual(loadGarden({}), next);
    const reserved = next.rows[0][0];
    const resumed = loadGarden({ [reserved]: { streak: MASTERY_STREAK } });
    assert.deepEqual(resumed, next);
    const savedProgress = { [oldGarden.missed[0]]: { streak: MASTERY_STREAK } };
    saveGarden(oldGarden);
    assert.deepEqual(loadGarden(savedProgress), oldGarden);
    assert.ok(!plantPyramid(oldGarden, savedProgress).rows.flat().includes(oldGarden.missed[0]));
  } finally {
    delete globalThis.localStorage;
  }
});
