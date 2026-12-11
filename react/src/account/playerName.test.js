import test from 'node:test';
import assert from 'node:assert/strict';
import { nameFromSnapshot, normalizePlayerName } from '../../convex/playerNameRules.js';
import { getPlayerName, setPlayerName } from '../utils/player.js';

test('normalizes and compares names without case, invisible compatibility variants, or extra spaces', () => {
  assert.deepEqual(normalizePlayerName('   Laurička  Kvet  '), { name: 'Laurička Kvet', key: 'laurička kvet' });
  assert.equal(normalizePlayerName('ＬＡＵＲＡ').key, normalizePlayerName('laura').key);
  assert.equal(normalizePlayerName('  '), null);
  assert.equal(normalizePlayerName('a'.repeat(25)), null);
});

test('legacy collision checking tolerates missing or damaged snapshots', () => {
  assert.equal(nameFromSnapshot(undefined), null);
  assert.equal(nameFromSnapshot('{'), null);
  assert.equal(nameFromSnapshot('{"playerName":" Laura "}')?.key, 'laura');
  assert.equal(nameFromSnapshot('{"games":{"math":{}}}'), null);
});

test('applying an account name to game storage preserves progress unmodified', () => {
  const values = new Map([['laurickaPlayerV1', JSON.stringify({
    playerName: 'Hráč', games: { slovaYi: { levelStars: [5, 2] } }, smileys: ['existing']
  })]]);
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
  });
  try {
    assert.equal(setPlayerName(' Laura ', { restoreLegacyProgress: false }), 'Laura');
    assert.equal(getPlayerName(), 'Laura');
    assert.deepEqual(JSON.parse(values.get('laurickaPlayerV1')), {
      playerName: 'Laura', games: { slovaYi: { levelStars: [5, 2] } }, smileys: ['existing']
    });
  } finally {
    if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage);
    else delete globalThis.localStorage;
  }
});
