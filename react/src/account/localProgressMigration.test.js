import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocalMigrationOffer, validatePinSetup } from './localProgressMigration.js';

const snapshotFor = value => ({ player: JSON.stringify(value) });

test('an empty profile or player name alone never prompts for account migration', () => {
  assert.equal(getLocalMigrationOffer({ snapshot: snapshotFor({ playerName: 'Laura', games: { yi: { bestStars: 0, levelStars: [0] } } }) }), null);
  assert.equal(getLocalMigrationOffer({ snapshot: { player: 'not JSON' } }), null);
});

test('local progress offers setup, preserving the existing player name exactly except surrounding space', () => {
  const snapshot = snapshotFor({ playerName: '  Laurička  ', games: { yi: { bestStars: 5 } } });
  assert.deepEqual(getLocalMigrationOffer({ snapshot }), { playerName: 'Laurička' });
  assert.equal(getLocalMigrationOffer({ snapshot, hasAccountOwner: true }), null);
});

test('legacy game data can qualify without a locally saved player name', () => {
  assert.deepEqual(getLocalMigrationOffer({ snapshot: { yiStars: '2' } }), { playerName: '' });
});

test('four-digit PINs are validated as text and must be confirmed', () => {
  assert.equal(validatePinSetup({ pin: '0752', confirmation: '0752' }), null);
  for (const pin of [752, '123', '1e05', '12345', '12 3', '１234', '1234\n']) {
    assert.match(validatePinSetup({ pin, confirmation: pin }), /štyri/);
  }
  assert.match(validatePinSetup({ pin: '0752', confirmation: '0753' }), /nezhodujú/);
});
