import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getBlockCells } from './blockOutLevels.js';
import { restoreBlockOutSavedGeometry, serializeBlockOutBlocks } from './blockOutSave.js';

const level = BLOCK_OUT_LEVELS[23];
const allPieces = level.blocks.flatMap(piece => piece.children ?? [piece]);
const irregularPieces = allPieces.filter(piece => piece.cells);

test('all seven authored footprints survive a JSON save round trip', () => {
  assert.equal(irregularPieces.length, 7);
  const blocks = JSON.parse(JSON.stringify(serializeBlockOutBlocks(irregularPieces)));
  assert.deepEqual(blocks.map(getBlockCells), irregularPieces.map(getBlockCells));
});

test('older snapshots recover only known geometry, including opened shutters and undo', () => {
  const shaped = allPieces.find(piece => piece.id === '24-13-cyan4');
  const moved = { id: shaped.id, r: 4, c: 1, color: 'green', frozen: 1, direction: 'horizontal' };
  const unknown = { id: 'foreign-piece', r: 0, c: 0, frozen: 2 };
  const doors = [{ id: 'door', locked: 8 }];
  const untouched = { ...moved, cells: [[0, 0], [1, 0]] };
  const saved = { revision: level.revision, blocks: [moved, unknown], doors, moves: 17,
    history: [{ blocks: [moved], moves: 15, doors }, { blocks: [untouched], moves: 16, doors }] };
  const recovered = restoreBlockOutSavedGeometry(saved, level);

  assert.deepEqual(recovered.blocks, [{ ...moved, cells: shaped.cells }, unknown]);
  assert.deepEqual(recovered.history[0].blocks, [{ ...moved, cells: shaped.cells }]);
  assert.deepEqual(recovered.history[1].blocks, [untouched]);
  assert.equal(recovered.moves, 17);
  assert.equal(recovered.history[0].moves, 15);
  assert.equal(recovered.doors, doors);
  assert.equal(recovered.history[0].doors, doors);
  assert.equal(recovered.blocks.length, saved.blocks.length);
  assert(!('cells' in saved.blocks[0]));
  const otherRevision = { ...saved, revision: level.revision - 1 };
  assert.equal(restoreBlockOutSavedGeometry(otherRevision, level), otherRevision);
});
