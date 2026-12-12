import assert from 'node:assert/strict';
import test from 'node:test';
import { getNasobilkaOverview } from './nasobilkaRewards.js';

test('profile uses the right number of dots for each example, without downgrading existing mastery', () => {
  const overview = getNasobilkaOverview({
    'multiply-2-1': { streak: 2 },
    'multiply-2-3': { streak: 2, masteryTarget: 3 },
    'multiply-2-4': { streak: 2 },
    'multiply-2-6': { streak: 1 }
  });
  const table = overview.find(item => item.table === 2);
  const facts = Object.fromEntries(table.ops[0].facts.map(fact => [fact.id, [fact.target, fact.streak, fact.state]]));
  assert.deepEqual(facts['multiply-2-1'], [2, 2, 'mastered']);
  assert.deepEqual(facts['multiply-2-3'], [3, 2, 'almost']);
  assert.deepEqual(facts['multiply-2-4'], [3, 3, 'mastered']);
  assert.deepEqual(facts['multiply-2-5'], [3, 0, 'fresh']);
  assert.deepEqual(facts['multiply-2-6'], [3, 1, 'learning']);
});
