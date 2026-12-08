import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_STORAGE_EVENT, readGameSnapshot, writeGameStorage } from './gameStorage.js';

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
