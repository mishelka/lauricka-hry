import assert from 'node:assert/strict';
import test from 'node:test';
import { getPyramidFact, loadGarden, plantPyramid, saveGarden } from './pyramidGarden.js';

test('adjacent flowers use different examples with both operations and increasing difficulty', () => {
  let garden = plantPyramid({ flowers: 0, progress: {} }, {});
  const familiar = Object.fromEntries(garden.rows.flat().map(id => [id, { streak: 2 }]));
  const topExamples = new Set();

  for (let round = 0; round < 40; round++) {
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
    topExamples.add(top.id);
    garden = next;
  }

  assert.equal(topExamples.size, 6);
});

test('older local saves keep the active flower and can start a new round with appearance counts', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  try {
    const { appearances, ...oldGarden } = plantPyramid({ flowers: 3, progress: {} }, {});
    oldGarden.solved = [oldGarden.rows[0][0]];
    saveGarden(oldGarden);
    const loaded = loadGarden({});
    assert.deepEqual(loaded, oldGarden);
    const next = plantPyramid(loaded, {});
    assert.equal(next.flowers, 3);
    assert.equal(Object.keys(next.appearances).length, 10);
    saveGarden(next);
    assert.deepEqual(loadGarden({}), next);
  } finally {
    delete globalThis.localStorage;
  }
});
