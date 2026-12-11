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

test('first authenticated device with no backup keeps local progress and seeds the cloud', async () => {
  const local = JSON.stringify({ playerName: 'Laura', games: { slovaYi: { levelStars: [5, 2] } } });
  const { values, options } = setup({ laurickaPlayerV1: local });
  const result = await activateProgressAccount(options);
  assert.equal(result.seed, true);
  assert.equal(JSON.parse(values.get(ownerKey)).accountId, options.accountId);
  assert.equal(readGameSnapshot().player, local);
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

test('reopening an already signed-in browser restores the latest server save and preserves local recovery', async () => {
  const local = '{"games":{"yi":{"bestStars":3}}}';
  const cloud = '{"games":{"yi":{"bestStars":5}}}';
  const { options, values } = setup({
    owner: JSON.stringify({ accountId: 'authenticated-account', browserId: 'browser' }),
    laurickaBackupActiveSessionV1: 'browser', laurickaPlayerV1: local
  });
  const result = await activateProgressAccount({ ...options,
    listBackups: async () => [{ id: 'newer-on-another-device' }],
    readBackup: async () => ({ player: cloud })
  });
  assert.equal(result.seed, false);
  assert.equal(result.owner.browserId, 'browser');
  assert.equal(readGameSnapshot().player, cloud);
  assert.equal(result.baseline, JSON.stringify(readGameSnapshot()));
  assert.equal(JSON.parse(values.get('laurickaProgressBeforeTransferV1:before-account:authenticated-account')).progress.player, local);
});

test('if the network is unavailable on reopen, do not overwrite local or seed a stale backup', async () => {
  const local = '{"games":{"yi":{"bestStars":5}}}';
  const { options } = setup({
    owner: JSON.stringify({ accountId: 'authenticated-account', browserId: 'browser' }),
    laurickaBackupActiveSessionV1: 'browser', laurickaPlayerV1: local
  });
  await assert.rejects(activateProgressAccount({ ...options,
    listBackups: async () => { throw new Error('Offline'); }
  }), /Offline/);
  assert.equal(readGameSnapshot().player, local);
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
