import assert from 'node:assert/strict';
import test from 'node:test';
import { exportGameProgress, importGameProgress, previewGameTransfer, readPreviousGameProgress, serializeGameTransfer, PYRAMID_STORAGE_KEY } from './gameStorage.js';

const PLAYER = 'laurickaPlayerV1';
const GARDEN = JSON.stringify({ flowers: 5, rows: [], solved: [], missed: [] });
function browser(entries = []) {
  const data = new Map(entries);
  globalThis.localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  return data;
}

test('tablet → phone transfer keeps local progress, credentials and settings', () => {
  const tablet = browser([[PLAYER, '{"name":"example"}'], [PYRAMID_STORAGE_KEY, GARDEN],
    ['laurickaPinDeviceV1:example', 'device-secret'], ['laurickaSoundPreferencesV1', '{"muted":true}']]);
  const raw = exportGameProgress('same-account');
  assert.equal(raw.includes('device-secret'), false);
  assert.equal(raw.includes('muted'), false);
  const phone = browser([[PLAYER, '{"name":"original"}'], ['yiBestStarsV1', '3'],
    ['laurickaPinDeviceV1:example', 'phone-secret']]);
  assert.throws(() => importGameProgress(raw, 'other-account'), /iného účtu/);
  assert.equal(phone.get(PLAYER), '{"name":"original"}');
  importGameProgress(raw, 'same-account');
  assert.equal(JSON.parse(phone.get(PLAYER)).name, 'original');
  assert.equal(phone.get(PYRAMID_STORAGE_KEY), tablet.get(PYRAMID_STORAGE_KEY));
  assert.equal(phone.get('yiBestStarsV1'), '3');
  assert.equal(phone.get('laurickaPinDeviceV1:example'), 'phone-secret');
  assert.equal(previewGameTransfer(readPreviousGameProgress('same-account'), 'same-account').player, '{"name":"original"}');
  assert.throws(() => previewGameTransfer('invalid', 'same-account'), /platná záloha/);
});

test('a failed write restores original local progress', () => {
  const tablet = browser([[PLAYER, '{}'], [PYRAMID_STORAGE_KEY, GARDEN]]);
  const raw = exportGameProgress('same-account');
  const phone = browser([[PLAYER, '{"name":"original"}']]);
  const set = localStorage.setItem;
  localStorage.setItem = (key, value) => {
    if (key === PYRAMID_STORAGE_KEY) throw new Error('quota');
    set(key, value);
  };
  assert.throws(() => importGameProgress(raw, 'same-account'), /quota/);
  assert.equal(phone.get(PLAYER), '{"name":"original"}');
  assert.equal(tablet.get(PYRAMID_STORAGE_KEY), GARDEN);
});

test('combines stars and mastery without counting repeated imports twice', () => {
  const account = 'same-account';
  browser([[PLAYER, JSON.stringify({
    playerName: 'Laurička',
    smileys: ['remote'],
    games: {
      words: { bestStars: 5, levelStars: [5, 1, 4], savedStates: { 1: { moves: 5 }, 2: { moves: 8 } } },
      math: { adaptive: { 'multiply-2-3': { correct: 5, wrong: 0, streak: 2 } } }
    }
  })], [PYRAMID_STORAGE_KEY, JSON.stringify({ flowers: 11, legacyFlowers: 2, rows: [], solved: [], missed: [] })]]);
  const exported = exportGameProgress(account);
  const oldGarden = JSON.stringify({ flowers: 8, rows: [['multiply-2-2']], solved: [], missed: [] });
  const oldPlayer = JSON.stringify({
    playerName: 'Laura',
    smileys: ['local'],
    games: {
      words: { bestStars: 4, levelStars: [1, 5], savedStates: { 1: { moves: 7 } } },
      math: { adaptive: { 'multiply-2-3': { correct: 4, wrong: 2, streak: 1 } } }
    }
  });
  const local = browser([[PLAYER, oldPlayer], [PYRAMID_STORAGE_KEY, oldGarden]]);
  assert.equal(importGameProgress(exported, account), true);
  const merged = JSON.parse(local.get(PLAYER));
  assert.equal(merged.playerName, 'Laura');
  assert.deepEqual(merged.smileys, ['local', 'remote']);
  assert.deepEqual(merged.games.words.levelStars, [5, 5, 4]);
  assert.deepEqual(merged.games.words.savedStates, { 1: { moves: 7 }, 2: { moves: 8 } });
  assert.deepEqual(merged.games.math.adaptive['multiply-2-3'], { correct: 5, wrong: 2, streak: 2 });
  assert.equal(JSON.parse(local.get(PYRAMID_STORAGE_KEY)).flowers, 13);
  assert.equal(previewGameTransfer(readPreviousGameProgress(account), account).pyramid, oldGarden);
  assert.equal(importGameProgress(exported, account), false);
});

test('rejects damaged source data and leaves the original browser copy intact', () => {
  browser([[PLAYER, '{}'], [PYRAMID_STORAGE_KEY, '{"flowers":0}']]);
  const exported = exportGameProgress('same-account');
  const local = browser([[PLAYER, '{"name":"Laura"}']]);
  assert.throws(() => importGameProgress(exported, 'same-account'), /poškodené/);
  assert.equal(local.get(PLAYER), '{"name":"Laura"}');
  assert.equal(local.has(PYRAMID_STORAGE_KEY), false);
});

test('cloud backup transfer excludes device settings and combines with the local save', () => {
  const local = browser([[PLAYER, '{"games":{"words":{"bestStars":4}}}'], ['laurickaSoundPreferencesV1', '{"muted":true}']]);
  const raw = serializeGameTransfer('cloud-user', { player: '{"games":{"math":{"bestStars":5}}}', sounds: '{"muted":false}' });
  assert.equal(importGameProgress(raw, 'cloud-user'), true);
  assert.deepEqual(JSON.parse(local.get(PLAYER)).games, { words: { bestStars: 4 }, math: { bestStars: 5 } });
  assert.equal(local.get('laurickaSoundPreferencesV1'), '{"muted":true}');
});
