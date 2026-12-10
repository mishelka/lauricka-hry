import assert from 'node:assert/strict';
import test from 'node:test';
import { exportGameProgress, importGameProgress, previewGameTransfer, PYRAMID_STORAGE_KEY } from './gameStorage.js';

const PLAYER = 'laurickaPlayerV1';
function browser(entries = []) {
  const data = new Map(entries);
  globalThis.localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  return data;
}

test('tablet → phone transfer copies progress without credentials or settings', () => {
  const tablet = browser([[PLAYER, '{"name":"example"}'], [PYRAMID_STORAGE_KEY, '{"stars":5}'],
    ['laurickaPinDeviceV1:example', 'device-secret'], ['laurickaSoundPreferencesV1', '{"muted":true}']]);
  const raw = exportGameProgress('same-account');
  assert.equal(raw.includes('device-secret'), false);
  assert.equal(raw.includes('muted'), false);
  const phone = browser([[PLAYER, '{"name":"original"}'], ['yiBestStarsV1', '3'],
    ['laurickaPinDeviceV1:example', 'phone-secret']]);
  assert.throws(() => importGameProgress(raw, 'other-account'), /iného účtu/);
  assert.equal(phone.get(PLAYER), '{"name":"original"}');
  importGameProgress(raw, 'same-account');
  assert.equal(phone.get(PLAYER), tablet.get(PLAYER));
  assert.equal(phone.get(PYRAMID_STORAGE_KEY), tablet.get(PYRAMID_STORAGE_KEY));
  assert.equal(phone.has('yiBestStarsV1'), false);
  assert.equal(phone.get('laurickaPinDeviceV1:example'), 'phone-secret');
  assert.equal(previewGameTransfer(phone.get('laurickaProgressBeforeTransferV1'), 'same-account').player, '{"name":"original"}');
  assert.throws(() => previewGameTransfer('invalid', 'same-account'), /platná záloha/);
});

test('a failed write restores original local progress', () => {
  const tablet = browser([[PLAYER, '{}'], [PYRAMID_STORAGE_KEY, '{"stars":5}']]);
  const raw = exportGameProgress('same-account');
  const phone = browser([[PLAYER, '{"name":"original"}']]);
  const set = localStorage.setItem;
  localStorage.setItem = (key, value) => {
    if (key === PYRAMID_STORAGE_KEY) throw new Error('quota');
    set(key, value);
  };
  assert.throws(() => importGameProgress(raw, 'same-account'), /quota/);
  assert.equal(phone.get(PLAYER), '{"name":"original"}');
  assert.equal(tablet.get(PYRAMID_STORAGE_KEY), '{"stars":5}');
});
