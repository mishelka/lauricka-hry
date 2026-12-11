import assert from 'node:assert/strict';
import test from 'node:test';
import { getTableFacts } from '../data/nasobenieDelenieData.js';
import { applyAnswer, pickAdaptiveRound } from './adaptiveRepetition.js';
import { getFactState, getNasobilkaOverview, isTableMastered } from './nasobilkaRewards.js';

test('existing snapshots resolve to three mastery levels without migration', () => {
  const cases = [
    [undefined, 'fresh'],
    [{ correct: 0, wrong: 5, streak: 0 }, 'fresh'],
    [{ correct: 12, wrong: 3, streak: 0 }, 'fresh'],
    [{ correct: 1, wrong: 2, streak: 1 }, 'learning'],
    [{ correct: 2, wrong: 2, streak: 2 }, 'mastered'],
    [{ correct: 8, wrong: 2, streak: 8 }, 'mastered']
  ];
  for (const [stat, expected] of cases) assert.equal(getFactState(stat), expected);
});

test('facts move from learning to nearly known to mastered on first-try successes', () => {
  const [fact] = getTableFacts(5, 'multiply');
  const facts = [fact];
  const initial = {};
  const wrong = applyAnswer(initial, fact.id, false);
  const once = applyAnswer(wrong, fact.id, true);
  const missedAgain = applyAnswer(once, fact.id, false);
  const twice = applyAnswer(missedAgain, fact.id, true);
  assert.deepEqual([initial, wrong, once, missedAgain, twice].map(progress => getFactState(progress[fact.id])),
    ['fresh', 'fresh', 'learning', 'learning', 'mastered']);
  assert.deepEqual(pickAdaptiveRound(facts, once, 1), facts);
  assert.deepEqual(pickAdaptiveRound(facts, twice, 1), []);
});

test('overview and table reward threshold distinguish all levels', () => {
  const facts = getTableFacts(5, 'multiply');
  const progress = { [facts[0].id]: { streak: 2 }, [facts[1].id]: { streak: 1 } };
  const multiplication = getNasobilkaOverview(progress).find(table => table.table === 5).ops.find(op => op.op === 'multiply');
  assert.equal(multiplication.mastered, 1);
  assert.equal(multiplication.learning, 1);
  assert.equal(multiplication.facts.filter(fact => fact.state === 'fresh').length, facts.length - 2);
  assert.equal(isTableMastered(progress, 5, 'multiply'), false);
  assert.equal(isTableMastered(Object.fromEntries(facts.map(fact => [fact.id, { streak: 2 }])), 5, 'multiply'), true);
});
