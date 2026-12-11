import test from 'node:test';
import assert from 'node:assert/strict';
import { checkBlockOutStep } from './blockOutStep.js';

const red = { id: 'one', r: 1, c: 1, color: 'red', cells: [[0, 0]] };
const door = { side: 'right', edge: 1, index: 1, span: 1, color: 'red' };
const level = { width: 4, height: 4 };
const walls = [{ r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }];
const step = (block, doors = [door], oth = []) => checkBlockOutStep({
  level, levelWalls: walls, doors, block, fromR: block.r, fromC: block.c,
  toR: block.r, toC: block.c + 1, currentBlocks: [block, ...oth]
});
test('a recessed door absorbs matching blocks, but not locked or wrong-color blocks', () => {
  assert.deepEqual(step(red), { valid: true, exit: true, exitSide: 'right' });
  assert.equal(step(red, [{ ...door, locked: 1 }]).valid, false);
  assert.equal(step({ ...red, color: 'blue' }).valid, false);
  assert.equal(step(red, [{ ...door, edge: undefined }]).valid, false);
});
test('wide blocks must fit the recessed door', () => {
  const block = { ...red, cells: [[0, 0], [1, 0]] };
  assert.equal(step(block).valid, false);
  assert.equal(step(block, [{ ...door, span: 2 }]).exit, true);
});
test('an inset door cannot act as an outer-perimeter exit', () => {
  assert.equal(step({ ...red, c: 3 }).valid, false);
  assert.equal(step({ ...red, c: 3 }, [{ ...door, edge: undefined }]).exit, true);
});
test('a matching door on a playable tile does not absorb the block', () => {
  const block = { ...red, r: 3 };
  assert.deepEqual(step(block, [{ ...door, index: 3 }]), { valid: true, exit: false, exitSide: null });
});
