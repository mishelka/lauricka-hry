import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getLevelWalls, getOccupiedCells, revealUnfrozenGroups } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';

const route = [
  {"id":"25-lower-green","path":[[5,4],[5,5]]},
  {"id":"25-lower-blue","path":[[5,2],[5,3]]},
  {"id":"25-lower-yellow","path":[[5,0],[5,1]]},
  {"id":"25-lower-blue","path":[[5,3],[5,4],[5,5]]},
  {"id":"25-lower-yellow","path":[[5,1],[5,2],[5,3]]},
  {"id":"25-mid-green","path":[[4,0],[5,0]]},
  {"id":"25-small-red","path":[[4,3],[4,2]]},
  {"id":"25-arrow-blue","path":[[4,4],[4,3]]},
  {"id":"25-small-red","path":[[4,2],[4,1]]},
  {"id":"25-arrow-blue","path":[[4,3],[4,2]]},
  {"id":"25-lower-blue","path":[[5,5],[4,5]]},
  {"id":"25-lower-yellow","path":[[5,3],[5,4]]},
  {"id":"25-mid-green","path":[[5,0],[5,1]]},
  {"id":"25-lower-yellow","path":[[5,4],[5,5]]},
  {"id":"25-mid-green","path":[[5,1],[5,2]]},
  {"id":"25-small-red","path":[[4,1],[5,1]]},
  {"id":"25-arrow-blue","path":[[4,2],[4,1]]},
  {"id":"25-lower-blue","path":[[4,5],[4,4]]},
  {"id":"25-arrow-blue","path":[[4,1],[4,0]]},
  {"id":"25-lower-blue","path":[[4,4],[4,3]]},
  {"id":"25-lower-yellow","path":[[5,5],[4,5]]},
  {"id":"25-mid-green","path":[[5,2],[5,3],[5,4],[5,5]]},
  {"id":"25-arrow-blue","path":[[4,0],[4,-1]]},
  {"id":"25-lower-blue","path":[[4,3],[4,2],[4,1],[4,0],[4,-1]]},
  {"id":"25-mid-red","path":[[3,0],[4,0]]},
  {"id":"25-mid-purple","path":[[3,2],[4,2]]},
  {"id":"25-top-cyan","path":[[2,0],[3,0]]},
  {"id":"25-top-blue","path":[[1,0],[2,0]]},
  {"id":"25-mid-purple","path":[[4,2],[5,2]]},
  {"id":"25-mid-red","path":[[4,0],[4,1],[4,2],[4,3]]},
  {"id":"25-top-cyan","path":[[3,0],[4,0]]},
  {"id":"25-top-blue","path":[[2,0],[3,0]]},
  {"id":"25-mid-purple","path":[[5,2],[5,3],[5,4]]},
  {"id":"25-small-red","path":[[5,1],[5,2],[5,3]]},
  {"id":"25-top-cyan","path":[[4,0],[5,0]]},
  {"id":"25-top-blue","path":[[3,0],[4,0]]},
  {"id":"25-top-blue","path":[[4,0],[4,-1]]},
  {"id":"25-mid-cyan","path":[[3,4],[3,3],[3,2],[3,1],[3,0]]},
  {"id":"25-ice-yellow-left","path":[[0,3],[1,3]]},
  {"id":"25-top-red","path":[[0,0],[0,1]]},
  {"id":"25-ice-green","path":[[0,4],[1,4]]},
  {"id":"25-top-red","path":[[0,1],[0,2]]},
  {"id":"25-ice-yellow-right","path":[[0,5],[1,5]]},
  {"id":"25-top-red","path":[[0,2],[0,3]]},
  {"id":"25-ice-purple","path":[[0,6],[1,6]]},
  {"id":"25-top-red","path":[[0,3],[0,4],[0,5]]},
  {"id":"25-mid-purple","path":[[5,4],[5,5]]},
  {"id":"25-small-red","path":[[5,3],[5,4]]},
  {"id":"25-mid-red","path":[[4,3],[4,2]]},
  {"id":"25-small-red","path":[[5,4],[4,4]]},
  {"id":"25-ice-green","path":[[1,4],[0,4]]},
  {"id":"25-small-red","path":[[4,4],[3,4]]},
  {"id":"25-mid-red","path":[[4,2],[4,1]]},
  {"id":"25-ice-yellow-left","path":[[1,3],[2,3],[3,3]]},
  {"id":"25-ice-green","path":[[0,4],[0,3]]},
  {"id":"25-small-red","path":[[3,4],[2,4],[1,4],[0,4]]},
  {"id":"25-small-red","path":[[0,4],[0,5],[0,6],[0,7]]},
  {"id":"25-ice-green","path":[[0,3],[0,4]]},
  {"id":"25-ice-green","path":[[0,4],[1,4],[2,4],[3,4]]},
  {"id":"25-mid-cyan","path":[[3,0],[2,0]]},
  {"id":"25-mid-red","path":[[4,1],[3,1]]},
  {"id":"25-mid-cyan","path":[[2,0],[1,0]]},
  {"id":"25-mid-red","path":[[3,1],[2,1]]},
  {"id":"25-mid-red","path":[[2,1],[2,2],[2,3]]},
  {"id":"25-mid-red","path":[[2,3],[1,3],[0,3]]},
  {"id":"25-mid-red","path":[[0,3],[0,4],[0,5],[0,6]]},
  {"id":"25-top-cyan","path":[[5,0],[4,0]]},
  {"id":"25-inside-green","path":[[6,0],[5,0]]},
  {"id":"25-top-cyan","path":[[4,0],[3,0]]},
  {"id":"25-inside-green","path":[[5,0],[4,0]]},
  {"id":"25-inside-purple","path":[[6,2],[6,1],[6,0]]},
  {"id":"25-ice-yellow-left","path":[[3,3],[4,3]]},
  {"id":"25-inside-blue","path":[[7,2],[7,1],[7,0]]},
  {"id":"25-ice-yellow-left","path":[[4,3],[5,3],[6,3]]},
  {"id":"25-ice-green","path":[[3,4],[2,4],[1,4]]},
  {"id":"25-lower-yellow","path":[[4,5],[4,4],[4,3]]},
  {"id":"25-lower-yellow","path":[[4,3],[5,3],[6,3],[7,3],[8,3]]},
  {"id":"25-mid-purple","path":[[5,5],[5,4]]},
  {"id":"25-ice-yellow-right","path":[[1,5],[2,5]]},
  {"id":"25-mid-purple","path":[[5,4],[5,3]]},
  {"id":"25-ice-yellow-right","path":[[2,5],[3,5]]},
  {"id":"25-inside-pink","path":[[6,5],[6,4],[6,3]]},
  {"id":"25-ice-yellow-right","path":[[3,5],[4,5],[5,5],[6,5]]},
  {"id":"25-ice-green","path":[[1,4],[1,5]]},
  {"id":"25-ice-green","path":[[1,5],[2,5],[3,5],[4,5],[5,5]]},
  {"id":"25-ice-green","path":[[5,5],[5,6],[5,7]]},
  {"id":"25-mid-purple","path":[[5,3],[4,3],[3,3],[2,3],[1,3],[0,3]]},
  {"id":"25-mid-purple","path":[[0,3],[0,2],[0,1]]},
  {"id":"25-mid-purple","path":[[0,1],[-1,1]]},
  {"id":"25-inside-green","path":[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5]]},
  {"id":"25-inside-green","path":[[4,5],[5,5]]},
  {"id":"25-inside-green","path":[[5,5],[5,6]]},
  {"id":"25-inside-purple","path":[[6,0],[5,0]]},
  {"id":"25-inside-blue","path":[[7,0],[6,0]]},
  {"id":"25-inside-purple","path":[[5,0],[4,0]]},
  {"id":"25-inside-blue","path":[[6,0],[5,0]]},
  {"id":"25-top-cyan","path":[[3,0],[2,0]]},
  {"id":"25-inside-purple","path":[[4,0],[3,0]]},
  {"id":"25-inside-blue","path":[[5,0],[4,0]]},
  {"id":"25-inside-blue","path":[[4,0],[4,-1]]},
  {"id":"25-inside-pink","path":[[6,3],[6,2],[6,1],[6,0],[6,-1]]},
  {"id":"25-ice-purple","path":[[1,6],[1,5],[1,4]]},
  {"id":"25-ice-purple","path":[[1,4],[0,4]]},
  {"id":"25-ice-purple","path":[[0,4],[0,3]]},
  {"id":"25-inside-purple","path":[[3,0],[4,0]]},
  {"id":"25-top-cyan","path":[[2,0],[3,0]]},
  {"id":"25-mid-cyan","path":[[1,0],[2,0]]},
  {"id":"25-inside-purple","path":[[4,0],[5,0]]},
  {"id":"25-top-cyan","path":[[3,0],[4,0]]},
  {"id":"25-mid-cyan","path":[[2,0],[3,0]]},
  {"id":"25-ice-purple","path":[[0,3],[0,2]]},
  {"id":"25-ice-purple","path":[[0,2],[-1,2]]},
  {"id":"25-inside-purple","path":[[5,0],[6,0]]},
  {"id":"25-top-cyan","path":[[4,0],[5,0]]},
  {"id":"25-inside-purple","path":[[6,0],[7,0]]},
  {"id":"25-top-cyan","path":[[5,0],[6,0]]},
  {"id":"25-inside-purple","path":[[7,0],[7,1],[7,2],[7,3]]},
  {"id":"25-top-cyan","path":[[6,0],[7,0],[8,0]]},
  {"id":"25-mid-cyan","path":[[3,0],[4,0],[5,0],[6,0],[7,0],[8,0]]},
  {"id":"25-inside-purple","path":[[7,3],[6,3],[5,3],[4,3],[3,3],[2,3],[1,3],[0,3]]},
  {"id":"25-inside-purple","path":[[0,3],[0,2],[0,1],[0,0]]},
  {"id":"25-inside-purple","path":[[0,0],[-1,0]]}
];

test('level 25 matches the 7 x 8 reference, frozen columns and bottom shutter', () => {
  const board = BLOCK_OUT_LEVELS[24];
  assert.deepEqual([board.width, board.height, board.blocks.length], [7, 8, 17]);
  const cells = board.blocks.flatMap(getOccupiedCells);
  assert(cells.every(({r,c}) => r >= 0 && r < 8 && c >= 0 && c < 7));
  assert.equal(cells.length, 56);
  assert.equal(new Set(cells.map(({r,c}) => r * 7 + c)).size, 56);
  assert.deepEqual(board.doors.map(({side,index,span,color,locked}) => [side,index,span,color,locked]), [
    ['top',0,3,'purple',8], ['right',0,2,'red',0], ['left',4,1,'blue',2], ['right',5,3,'green',0],
    ['left',6,2,'pink',8], ['bottom',0,3,'cyan',8], ['bottom',3,3,'yellow',8]
  ]);
  assert.deepEqual(board.blocks.filter(b => b.frozen === 5).map(b => [b.r,b.c,b.color,b.direction]), [
    [0,3,'yellow','vertical'], [0,4,'green',undefined], [0,5,'yellow','vertical'], [0,6,'purple',undefined]
  ]);
  const shutter = board.blocks.find(b => b.frozen === 8);
  assert.deepEqual([shutter.r,shutter.c,shutter.shape], [6,0,'2x7']);
  assert.deepEqual(shutter.children.map(b=>[b.r,b.c,b.shape,b.color,b.direction]), [
    [0,0,'2x2','green',undefined], [0,2,'1x3','purple',undefined],
    [1,2,'1x3','blue',undefined], [0,5,'2x2','pink','horizontal']
  ]);
});

test('Level 25 clears with the original ice, shutter and exit counts', () => {
  const level = BLOCK_OUT_LEVELS[24];
  const levelWalls = getLevelWalls(level);
  let currentBlocks = level.blocks.map(block => ({ ...block }));
  let doors = level.doors.map(door => ({ ...door }));
  let absorbed = 0;
  let peeled = 0;

  for (const { id, path } of route) {
    const block = currentBlocks.find(candidate => candidate.id === id);
    assert(block, id);
    assert.deepEqual(path[0], [block.r, block.c]);
    for (const [j, [toR, toC]] of path.slice(1).entries()) {
      const step = checkBlockOutStep({ level, levelWalls, doors, block, fromR: block.r, fromC: block.c, toR, toC, currentBlocks });
      assert(step.valid, id + ' cannot move to ' + toR + ',' + toC);
      if (!step.exit) {
        block.r = toR;
        block.c = toC;
        continue;
      }

      assert.equal(j, path.length - 2);
      absorbed += 1;
      if (block.innerColor) peeled += 1;
      doors = doors.map(door => ({ ...door, locked: Math.max(0, door.locked - 1) }));
      currentBlocks = revealUnfrozenGroups(currentBlocks.flatMap(piece => {
        if (piece.id !== id) return [{ ...piece, frozen: Math.max(0, (piece.frozen ?? 0) - 1) }];
        return piece.innerColor ? [{ ...piece, color: piece.innerColor, innerColor: undefined }] : [];
      }));
    }
  }

  assert.equal(peeled, 0);
  assert.equal(absorbed, 20);
  assert.deepEqual(currentBlocks, []);
});

test('Level 25 is the seventh P reward, with the remaining lessons unchanged', () => {
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19, 20, 21, 22, 23, 24, 25, 8, 9]);
});
