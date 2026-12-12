import assert from 'node:assert/strict';
import test from 'node:test';
import { getMathFactId } from '../data/nasobenieDelenieData.js';
import { NASOBILKA_PROGRESS_ID, pickAdaptiveRound } from './adaptiveRepetition.js';
import { GAME_STORAGE_EVENT, PYRAMID_STORAGE_KEY, readGameSnapshot, writeGameStorage } from './gameStorage.js';
import { getAdaptiveProgress, initializeSharedNasobilkaProgress, recordNasobilkaAnswer, resetAdaptiveProgress } from './player.js';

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

test('the Convex snapshot contains shared progress from multiplication and division', () => {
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

test('legacy flower practice joins adaptive practice once and appears in the backup', () => {
  const id = getMathFactId('multiply', 2, 3);
  const garden = JSON.stringify({ flowers: 2, progress: { [id]: { correct: 1, wrong: 0, streak: 1 } } });
  const before = {
    playerName: 'Laurička',
    smileys: ['happy'],
    settings: { sound: false },
    games: {
      [NASOBILKA_PROGRESS_ID]: { adaptive: { [id]: { correct: 1, wrong: 0, streak: 1 } }, bestStars: 4 },
      blockOut: { savedStates: { 2: { moves: 7 } } },
      vybraneP: { levelStars: [5, 5, 5, 5, 3] }
    }
  };
  const saved = new Map([
    [PYRAMID_STORAGE_KEY, garden],
    ['laurickaPlayerV1', JSON.stringify(before)],
    ['laurickaSoundPreferencesV1', '{"muted":true}']
  ]);
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  try {
    initializeSharedNasobilkaProgress();
    initializeSharedNasobilkaProgress();

    const snapshot = readGameSnapshot();
    assert.equal(snapshot.pyramid, garden);
    const migrated = JSON.parse(snapshot.player);
    for (const field of ['playerName', 'smileys', 'settings']) assert.deepEqual(migrated[field], before[field]);
    for (const game of ['blockOut', 'vybraneP']) assert.deepEqual(migrated.games[game], before.games[game]);
    assert.equal(snapshot.sounds, '{"muted":true}');
    assert.equal(migrated.games[NASOBILKA_PROGRESS_ID].bestStars, 4);
    assert.deepEqual(migrated.games[NASOBILKA_PROGRESS_ID].adaptive[id], {
      correct: 2, wrong: 0, streak: 2
    });

    resetAdaptiveProgress(NASOBILKA_PROGRESS_ID);
    initializeSharedNasobilkaProgress();
    assert.deepEqual(getAdaptiveProgress(NASOBILKA_PROGRESS_ID), {});
  } finally {
    delete globalThis.localStorage;
  }
});

test('the progress migration leaves unreadable player data available for recovery', () => {
  const id = getMathFactId('multiply', 2, 3);
  const garden = JSON.stringify({ progress: { [id]: { correct: 1, wrong: 0, streak: 1 } } });
  const saved = new Map([[PYRAMID_STORAGE_KEY, garden]]);
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  try {
    for (const original of ['{', '{"games":{"adaptivneOpakovanie":{"adaptive":{"bad":{}}}}}']) {
      saved.set('laurickaPlayerV1', original);
      initializeSharedNasobilkaProgress();
      assert.equal(saved.get('laurickaPlayerV1'), original);
      assert.equal(saved.get(PYRAMID_STORAGE_KEY), garden);
    }
  } finally {
    delete globalThis.localStorage;
  }
});
