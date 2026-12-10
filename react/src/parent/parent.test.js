import assert from 'node:assert/strict';
import test from 'node:test';
import { checkParentPin, hasParentPin, isValidParentPin, setupParentPin } from './parentPin.js';
import { getBestStars, getLevelStars, setParentGameMastered, setParentCurrentLevel, setParentLevelMastered, updateLevelBestStars } from '../utils/player.js';

function setupStorage(entries = []) {
  const data = new Map(entries);
  globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  return data;
}

test('PIN is set once, scoped to the current profile, and never stored as digits', async () => {
  const storage = setupStorage();
  assert.equal(isValidParentPin('0007'), true);
  assert.equal(isValidParentPin('0007\n'), false);
  assert.equal(await setupParentPin('first', '5081'), true);
  assert.equal(hasParentPin('first'), true);
  assert.equal(hasParentPin('second'), false);
  assert.equal(await checkParentPin('first', '5081'), true);
  assert.equal(await checkParentPin('first', '5082'), false);
  assert.equal(await checkParentPin('second', '5081'), false);
  assert.equal(await setupParentPin('first', '5082'), false);
  const entry = JSON.parse([...storage.values()][0]);
  assert.deepEqual(Object.keys(entry).sort(), ['hash', 'salt']);
});

test('level decisions survive rereads and old saves do not undo a parent reset', () => {
  setupStorage([['slovaYiLevelStarsV1', '[5,3,5,0,0,0,0,0]'], ['yiBestStarsV1', '5']]);
  assert.deepEqual(getLevelStars('slovaYi', 8).slice(0, 4), [5,3,5,0]);
  assert.deepEqual(setParentLevelMastered('slovaYi', 0, 8, false).slice(0, 4), [0,3,5,0]);
  assert.deepEqual(setParentLevelMastered('slovaYi', 3, 8, true).slice(0, 4), [0,3,5,5]);
  assert.deepEqual(getLevelStars('slovaYi', 8).slice(0, 4), [0,3,5,5]);
  assert.equal(updateLevelBestStars('slovaYi', 0, 5, 8)[0], 5);
  assert.equal(setParentGameMastered('yi', false), 0);
  assert.equal(getBestStars('yi'), 0);
  assert.throws(() => setParentLevelMastered('slovaYi', 8, 8, true), /Neplatný/);
});

test('selecting a boundary clears later mastery while keeping partial stars', () => {
  setupStorage([['slovaYiLevelStarsV1', '[5,3,5,0,4,0,0,0]']]);
  assert.deepEqual(setParentCurrentLevel('slovaYi', 3, 8), [5,5,0,0,4,0,0,0]);
  assert.deepEqual(getLevelStars('slovaYi', 8), [5,5,0,0,4,0,0,0]);
  assert.deepEqual(setParentCurrentLevel('slovaYi', 5, 8), [5,5,5,5,4,0,0,0]);
  assert.deepEqual(setParentCurrentLevel('slovaYi', 9, 8), Array(8).fill(5));
  assert.deepEqual(setParentCurrentLevel('slovaYi', 2, 8), [5,0,0,0,0,0,0,0]);
  assert.deepEqual(getLevelStars('slovaYi', 8), [5,0,0,0,0,0,0,0]);
  assert.throws(() => setParentCurrentLevel('slovaYi', 10, 8), /Neplatný/);
});

test('parent save applies all decisions and does not publish a partial save', async () => {
  const { saveParentDraft } = await import('./parentDraft.js');
  const { PYRAMID_STORAGE_KEY } = await import('../utils/gameStorage.js');
  const data = setupStorage();
  const storage = globalThis.localStorage;
  storage.removeItem = key => data.delete(key);
  const drafts = {
    ratanie: { kind: 'level', gameId: 'ratanie', nextLevel: 3, count: 10 },
    yi: { kind: 'single', gameId: 'yi', mastered: true },
    pyramid: { kind: 'pyramid', nextLevel: 4 }
  };
  const writes = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === PYRAMID_STORAGE_KEY) throw new Error('Storage full');
    writes(key, value);
  };
  assert.throws(() => saveParentDraft(drafts), /Storage full/);
  assert.equal(data.size, 0);
  storage.setItem = writes;
  saveParentDraft(drafts);
  assert.deepEqual(getLevelStars('ratanie', 10).slice(0, 3), [5, 5, 0]);
  assert.equal(getBestStars('yi'), 5);
  assert.equal(JSON.parse(data.get(PYRAMID_STORAGE_KEY)).roundLevel, 4);
});
