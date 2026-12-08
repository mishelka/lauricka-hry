import assert from 'node:assert/strict';
import test from 'node:test';
import { getMathFactId } from '../data/nasobenieDelenieData.js';
import { NASOBILKA_PROGRESS_ID, pickAdaptiveRound } from './adaptiveRepetition.js';
import { GAME_STORAGE_EVENT, readGameSnapshot, writeGameStorage } from './gameStorage.js';
import { getAdaptiveProgress, recordNasobilkaAnswer } from './player.js';

test('backs up current and older saves without collecting authentication or other site data', () => {
  const saved = new Map([
    ['laurickaPlayerV1', '{"games":{"blockOut":{"savedStates":{"2":{"moves":7}}}},"playerName":"laura"}'],
    ['laurickaPyramidGarden:v1', '{"flowers":3}'],
    ['laurickaSoundPreferencesV1', '{"muted":true}'],
    ['laurickaMenuCollapsed:matematika', 'false'],
    ['slovaYiGameStateV1', '{"levelStars":[5,1]}'],
    ['obojakeBestStars', '0'],
    ['laurickaBackupOwnerV1', '{"accountId":"owner"}'],
    ['__convexAuthJWT_default', 'test-token'],
    ['anotherApp', 'test-value']
  ]);
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null };

  assert.deepEqual(readGameSnapshot(), {
    player: saved.get('laurickaPlayerV1'),
    pyramid: saved.get('laurickaPyramidGarden:v1'),
    sounds: saved.get('laurickaSoundPreferencesV1'),
    mathMenu: 'false',
    slovaGameV1: saved.get('slovaYiGameStateV1'),
    obojakeStars: '0'
  });
});

test('writes locally before notifying backup and ignores identical saves', () => {
  const saved = new Map();
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  globalThis.window = new EventTarget();
  const snapshots = [];
  window.addEventListener(GAME_STORAGE_EVENT, () => snapshots.push(readGameSnapshot()));

  writeGameStorage('laurickaPlayerV1', '{}');
  writeGameStorage('laurickaPlayerV1', '{}');
  writeGameStorage('laurickaPlayerV1', '{"games":{}}');

  assert.deepEqual(snapshots, [{ player: '{}' }, { player: '{"games":{}}' }]);
});

test('the Convex snapshot contains all four knowledge levels from multiplication and division', () => {
  const saved = new Map();
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  globalThis.window = new EventTarget();
  const ids = [getMathFactId('multiply', 2, 3), getMathFactId('divide', 6, 3)];
  const snapshots = [];
  window.addEventListener(GAME_STORAGE_EVENT, () => {
    const snapshot = readGameSnapshot();
    snapshots.push(JSON.parse(snapshot.player).games[NASOBILKA_PROGRESS_ID]?.adaptive);
  });

  try {
    for (const id of ids) {
      const start = snapshots.length;
      recordNasobilkaAnswer(id, false);
      recordNasobilkaAnswer(id, true);
      recordNasobilkaAnswer(id, true);
      recordNasobilkaAnswer(id, true);
      assert.deepEqual(snapshots.slice(start).flatMap(progress => progress?.[id]?.streak ?? []), [0, 1, 2, 3]);
    }

    const exported = JSON.parse(readGameSnapshot().player).games[NASOBILKA_PROGRESS_ID].adaptive;
    delete globalThis.window;
    assert.deepEqual(getAdaptiveProgress(NASOBILKA_PROGRESS_ID), exported);
    assert.deepEqual(pickAdaptiveRound(ids.map(id => ({ id })), exported, 10), []);
  } finally {
    delete globalThis.localStorage;
    delete globalThis.window;
  }
});
