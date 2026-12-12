import test from 'node:test';
import assert from 'node:assert/strict';
import { activateProgressAccount, hasLocalGameProgress } from './automaticProgress.js';
import { readGameSnapshot } from '../utils/gameStorage.js';

const ownerKey = 'owner';
function setup(entries = {}) {
  const values = new Map(Object.entries(entries));
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  return { values, options: {
    accountId: 'authenticated-account', ownerKey,
    readOwner: () => JSON.parse(localStorage.getItem(ownerKey)),
    stillSignedIn: () => true,
    listBackups: async () => [],
    readBackup: async () => { throw new Error('Unexpected read'); }
  } };
}

test('an account with no server save starts fresh and archives local progress without inheriting it', async () => {
  const local = JSON.stringify({ playerName: 'Laura', games: { slovaYi: { levelStars: [5, 2] } } });
  const { values, options } = setup({ laurickaPlayerV1: local });
  const result = await activateProgressAccount(options);
  assert.equal(result.seed, true);
  assert.equal(JSON.parse(values.get(ownerKey)).accountId, options.accountId);
  assert.equal(readGameSnapshot().player, undefined);
  assert.equal(JSON.parse(values.get('laurickaProgressBeforeTransferV1:before-account:unbound')).progress.player, local);
});

test('second device uses the authenticated server save exactly and keeps a local recovery copy', async () => {
  const previous = JSON.stringify({ games: { ratanie: { levelStars: [5, 5, 5] } } });
  const cloud = JSON.stringify({ games: { ratanie: { levelStars: [5, 0, 0], parentEditedLevels: { 1: true, 2: true } } } });
  const { values, options } = setup({ laurickaPlayerV1: previous, ratanieBestStarsV1: '5', laurickaSoundPreferencesV1: '{}',
    owner: JSON.stringify({ accountId: 'different-account', browserId: 'browser' }) });
  const result = await activateProgressAccount({ ...options,
    listBackups: async id => { assert.equal(id, options.accountId); return [{ id: 'gone' }, { id: 'good' }]; },
    readBackup: async (id, accountId) => {
      assert.equal(accountId, options.accountId);
      return id === 'gone' ? null : { player: cloud };
    } });
  assert.equal(result.seed, false);
  assert.equal(readGameSnapshot().player, cloud);
  assert.equal(values.has('ratanieBestStarsV1'), false);
  assert.equal(readGameSnapshot().sounds, '{}');
  assert.equal(JSON.parse(values.get('laurickaProgressBeforeTransferV1:before-account:different-account')).progress.player, previous);
  assert.equal(hasLocalGameProgress({ player: cloud }), true);
});

test('no binding or upload is possible on failed read or after identity changes during the read', async () => {
  const { values, options } = setup();
  await assert.rejects(activateProgressAccount({ ...options, listBackups: async () => { throw new Error('Offline'); } }), /Offline/);
  assert.equal(values.size, 0);
  let authenticated = true;
  const result = await activateProgressAccount({ ...options,
    stillSignedIn: () => authenticated,
    listBackups: async () => [{ id: 'old' }],
    readBackup: async () => { authenticated = false; return { ratanieStars: '5' }; }
  });
  assert.equal(result, null);
  assert.equal(values.size, 0);
});

test('a previously signed-in browser restores the server save before it can upload', async () => {
  const local = '{"games":{"yi":{"bestStars":5}}}';
  const cloud = '{"games":{"yi":{"bestStars":1}}}';
  const { values, options } = setup({ owner: JSON.stringify({ accountId: 'authenticated-account', browserId: 'browser' }),
    activation: 'browser', laurickaPlayerV1: local });
  const result = await activateProgressAccount({ ...options,
    listBackups: async () => [{ id: 'latest' }], readBackup: async () => ({ player: cloud })
  });
  assert.equal(result.owner.browserId, 'browser');
  assert.equal(result.seed, false);
  assert.equal(readGameSnapshot().player, cloud);
  assert.equal(JSON.parse(values.get('laurickaProgressBeforeTransferV1:before-account:authenticated-account')).progress.player, local);
});

test('an intentionally empty server save beats progress on a different device', async () => {
  const local = JSON.stringify({ playerName: 'Guest', games: { yi: { bestStars: 5 } } });
  const cloud = JSON.stringify({ playerName: 'Server', games: {} });
  const { options } = setup({ laurickaPlayerV1: local });
  const result = await activateProgressAccount({ ...options,
    listBackups: async () => [{ id: 'latest-empty' }],
    readBackup: async () => ({ player: cloud })
  });
  assert.equal(result.seed, false);
  assert.equal(readGameSnapshot().player, cloud);
});

test('if an existing backup cannot be read, keep the device disconnected and local data intact', async () => {
  const local = JSON.stringify({ games: { yi: { bestStars: 5 } } });
  const { options, values } = setup({ laurickaPlayerV1: local });
  await assert.rejects(activateProgressAccount({ ...options,
    listBackups: async () => [{ id: 'listed' }],
    readBackup: async () => null
  }), /Server backup changed/);
  assert.equal(values.has(ownerKey), false);
  assert.equal(readGameSnapshot().player, local);
});

test('Laura restores the server save with both multiplication families mastered without changing division or local-only data', async () => {
  const cloudPlayer = { playerName: 'Lauri', games: { yi: { bestStars: 2 }, adaptivneOpakovanie: {
    adaptive: { 'divide-5-1': { correct: 1, wrong: 2, streak: 1 }, 'multiply-2-3': { correct: 2, wrong: 0, streak: 2, masteryTarget: 3 } }
  } } };
  const local = JSON.stringify({ playerName: 'Laura', games: { yi: { bestStars: 5 } } });
  const { options } = setup({ laurickaPlayerV1: local });
  const overrides = {
    ...options, listBackups: async () => [{ id: 'latest' }], readBackup: async () => ({ player: JSON.stringify(cloudPlayer) })
  };
  await activateProgressAccount({ ...overrides, readAccountLogin: async () => 'Mamka' });
  assert.deepEqual(JSON.parse(readGameSnapshot().player), cloudPlayer);
  const result = await activateProgressAccount({ ...overrides, readAccountLogin: async () => 'Laura' });
  assert.equal(result.seed, true);
  const restored = JSON.parse(readGameSnapshot().player);
  assert.deepEqual(restored.games.yi, cloudPlayer.games.yi);
  const prior = cloudPlayer.games.adaptivneOpakovanie.adaptive;
  const progress = restored.games.adaptivneOpakovanie.adaptive;
  assert.equal(Object.keys(progress).length, 38);
  for (const [id, stat] of Object.entries(prior)) assert.deepEqual(progress[id], stat);
  for (const [id, stat] of Object.entries(progress)) if (!Object.hasOwn(prior, id)) {
    assert.match(id, /^multiply-(?:(?:1|10)-\d+|\d+-(?:1|10))$/);
    assert.equal(stat.streak, 2);
  }
  const same = await activateProgressAccount({ ...overrides, readAccountLogin: async () => 'Laura',
    readBackup: async () => ({ player: JSON.stringify(restored) })
  });
  assert.equal(same.seed, false);
});
