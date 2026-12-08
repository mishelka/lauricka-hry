import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAnswer, countMastered, getFactWeight, isMastered, NASOBILKA_PROGRESS_ID, pickAdaptiveRound } from './adaptiveRepetition.js';
import { getFactState } from './nasobilkaRewards.js';
import { getAdaptiveProgress, recordNasobilkaAnswer } from './player.js';

const fact = { id: 'multiply-2-3' };

test('only the third correct first attempt removes a fact from practice', () => {
  const once = applyAnswer({}, fact.id, true);
  assert.equal(isMastered(once[fact.id]), false);
  const twice = applyAnswer(once, fact.id, true);
  assert.equal(isMastered(twice[fact.id]), false);
  assert.deepEqual(pickAdaptiveRound([fact], twice, 10), [fact]);
  const third = applyAnswer(twice, fact.id, true);
  assert.equal(countMastered([fact], third), 1);
  assert.deepEqual(pickAdaptiveRound([fact], third, 10), []);
  assert.equal(applyAnswer(third, fact.id, true)[fact.id].streak, 3);
});

test('each mistake lowers knowledge by one, without dropping below zero', () => {
  let progress = { [fact.id]: { correct: 3, wrong: 0, streak: 3 } };
  for (const [index, streak] of [2, 1, 0, 0].entries()) {
    progress = applyAnswer(progress, fact.id, false);
    assert.deepEqual(progress[fact.id], { correct: 3, wrong: index + 1, streak });
  }
});

test('higher levels always have a lower weight, even with earlier mistakes', () => {
  assert.ok(getFactWeight({ streak: 0 }) > getFactWeight({ streak: 1, wrong: 10 }));
  assert.ok(getFactWeight({ streak: 1 }) > getFactWeight({ streak: 2, wrong: 10 }));
});

test('the profile displays saved levels and records attempts in the shared progress', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  try {
    assert.equal(getFactState(undefined), 'fresh');
    recordNasobilkaAnswer(fact.id, true);
    assert.equal(getFactState(getAdaptiveProgress(NASOBILKA_PROGRESS_ID)[fact.id]), 'learning');
    recordNasobilkaAnswer(fact.id, true);
    const twice = getAdaptiveProgress(NASOBILKA_PROGRESS_ID);
    assert.equal(getFactState(twice[fact.id]), 'almost');
    recordNasobilkaAnswer(fact.id, false);
    assert.equal(getFactState(getAdaptiveProgress(NASOBILKA_PROGRESS_ID)[fact.id]), 'learning');
    recordNasobilkaAnswer(fact.id, true);
    recordNasobilkaAnswer(fact.id, true);
    assert.equal(getFactState(getAdaptiveProgress(NASOBILKA_PROGRESS_ID)[fact.id]), 'mastered');
  } finally {
    delete globalThis.localStorage;
  }
});
