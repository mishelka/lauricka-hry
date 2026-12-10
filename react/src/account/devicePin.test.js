import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import test from 'node:test';
import { readGameSnapshot } from '../utils/gameStorage.js';
import { getPinCredentials, getPinLinkCode, rememberPinDevice } from './devicePin.js';

function useBrowser(entries = new Map()) {
  globalThis.localStorage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value)
  };
  return entries;
}

test('supports four digits including leading zeroes and keeps device data out of game backups', async () => {
  const savedCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: webcrypto });
  try {
    const ipad = useBrowser();
    for (const pin of ['000', '00000', '00a0', '0000\n', 0]) {
      assert.equal(await getPinCredentials('test-player', pin, { register: true }), null);
    }
    assert.equal(ipad.size, 0);

    const credentials = await getPinCredentials('test-player', '0042', { register: true });
    assert.match(credentials.password, /^[0-9a-f]{64}$/);
    assert.notEqual(credentials.password, credentials.code);
    assert.notEqual((await getPinCredentials('test-player', '0010')).password, credentials.password);
    rememberPinDevice('test-player-id', 'test-player', credentials.code);
    assert.equal(getPinLinkCode('test-player-id'), credentials.code);
    assert.equal(getPinLinkCode('other-user'), null);
    assert.deepEqual(readGameSnapshot(), {});

    const secondDevice = useBrowser();
    assert.equal(await getPinCredentials('test-player', '0042'), null);
    assert.equal(await getPinCredentials('test-player', '0042', { linkCode: 'not-a-code' }), null);
    assert.equal(secondDevice.size, 0);
    const paired = await getPinCredentials('test-player', '0042', { linkCode: credentials.code });
    assert.deepEqual(paired, credentials);
    assert.equal(secondDevice.size, 0, 'store linked credentials only after successful sign-in');
    rememberPinDevice('test-player-id', 'test-player', paired.code);
    assert.deepEqual(await getPinCredentials('test-player', '0042'), credentials);

    useBrowser(ipad);
    assert.deepEqual(await getPinCredentials('test-player', '0042'), credentials);
  } finally {
    delete globalThis.localStorage;
    if (savedCrypto) Object.defineProperty(globalThis, 'crypto', savedCrypto);
    else delete globalThis.crypto;
  }
});
