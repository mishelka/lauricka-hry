import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getLevelWalls, getOccupiedCells } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';
import { solutions15To27 } from './levels15To27.solutions.js';

test('there are 27 consecutive boards and all nine P rewards address distinct boards 19–27', () => {
  assert.deepEqual(BLOCK_OUT_LEVELS.map(board => board.id), Array.from({ length: 27 }, (_, i) => i + 1));
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19, 20, 21, 22, 23, 24, 25, 26, 27]);
  for (const invalid of [-1, 9, null, 2.5, '2']) assert.equal(getVybranePBlockOutIndex(invalid), null);
  const added = BLOCK_OUT_LEVELS.slice(14);
  assert.equal(new Set(added.map(board => JSON.stringify([board.width, board.height, board.walls, board.blocks.map(({ r, c, cells }) => [r,c,cells])]))).size, 13);
});

for (const [i, levelsSolution] of solutions15To27.entries()) {
  const level = BLOCK_OUT_LEVELS[i + 14];
  if (levelsSolution === null) continue;
  test(`Block Out ${level.id} has a legal solution under the game's movement rules`, () => {
    const levelWalls = getLevelWalls(level);
    let doors = level.doors.map(door => ({ ...door }));
    let currentBlocks = level.blocks.map(block => ({ ...block }));
    const occupied = new Set(levelWalls.map(({r,c}) => `${r},${c}`));
    for (const block of currentBlocks) for (const { r, c } of getOccupiedCells(block)) {
      assert(r >= 0 && r < level.height && c >= 0 && c < level.width);
      assert(!occupied.has(`${r},${c}`));
      occupied.add(`${r},${c}`);
    }
    for (const { id, path } of levelsSolution) {
      const block = currentBlocks.find(item => item.id === id);
      assert(block);
      assert.deepEqual(path[0], [block.r, block.c]);
      let exited = false;
      for (const [j, [toR, toC]] of path.slice(1).entries()) {
        const step = checkBlockOutStep({ level, levelWalls, doors, block, fromR: block.r, fromC: block.c, toR, toC, currentBlocks });
        assert(step.valid, `block ${id} from ${block.r},${block.c} to ${toR},${toC}`);
        if (step.exit) {
          assert.equal(j, path.length - 2);
          exited = true;
        } else {
          block.r = toR;
          block.c = toC;
        }
      }
      if (!exited) continue;
      doors = doors.map(door => ({ ...door, locked: Math.max(0, (door.locked ?? 0) - 1) }));
      currentBlocks = currentBlocks.flatMap(item => {
        if (item.id === id) return item.innerColor ? [{ ...item, color: item.innerColor, innerColor: undefined }] : [];
        return [{ ...item, frozen: Math.max(0, (item.frozen ?? 0) - 1) }];
      });
    }
    assert.equal(currentBlocks.length, 0);
  });
}


test('level 15 keeps the reference start: seven numbered locks and two nested shells', () => {
  const level = BLOCK_OUT_LEVELS[14];
  assert.deepEqual(level.doors.map(d => [d.side,d.index,d.span,d.color,d.locked ?? 0]), [
    ['top',1,2,'white',4], ['top',3,2,'pink',8],
    ['left',0,3,'green',21], ['right',0,3,'red',16],
    ['left',6,3,'teal',14], ['right',6,3,'purple',13],
    ['bottom',0,2,'black',17], ['bottom',2,2,'blue',0]
  ]);
  assert.deepEqual(level.blocks.filter(b => b.innerColor).map(b=>[b.r,b.c,b.color,b.innerColor]), [
    [0,5,'teal','pink'], [6,0,'red','green']
  ]);
  const occupied = new Set(getLevelWalls(level).map(({r,c}) => `${r},${c}`));
  for (const block of level.blocks) for (const { r, c } of getOccupiedCells(block)) {
    assert(r>=0 && r<level.height && c>=0 && c<level.width);
    assert(!occupied.has(`${r},${c}`));
    occupied.add(`${r},${c}`);
  }
});
