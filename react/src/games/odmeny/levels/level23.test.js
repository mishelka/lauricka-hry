import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getOccupiedCells } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';

const route = [
  {"id":"23-5","path":[[2,0],[2,-1]]},
  {"id":"23-6","path":[[2,2],[2,1],[2,0]]},
  {"id":"23-7","path":[[2,3],[2,2],[2,1]]},
  {"id":"23-8","path":[[2,4],[2,3],[2,2]]},
  {"id":"23-9","path":[[3,3],[3,2],[3,1]]},
  {"id":"23-12","path":[[4,3],[3,3],[2,3]]},
  {"id":"23-13","path":[[4,4],[3,4],[2,4]]},
  {"id":"23-11","path":[[4,2],[4,3],[4,4]]},
  {"id":"23-11","path":[[4,4],[5,4]]},
  {"id":"23-10","path":[[4,0],[4,1],[4,2],[4,3],[4,4]]},
  {"id":"23-12","path":[[2,3],[3,3],[4,3]]},
  {"id":"23-9","path":[[3,1],[3,2]]},
  {"id":"23-7","path":[[2,1],[3,1],[4,1]]},
  {"id":"23-9","path":[[3,2],[3,1]]},
  {"id":"23-12","path":[[4,3],[3,3],[2,3]]},
  {"id":"23-7","path":[[4,1],[4,2],[4,3],[4,4],[4,5]]},
  {"id":"23-11","path":[[5,4],[4,4]]},
  {"id":"23-14","path":[[5,0],[5,1],[5,2],[5,3]]},
  {"id":"23-6","path":[[2,0],[3,0],[4,0]]},
  {"id":"23-9","path":[[3,1],[4,1],[5,1]]},
  {"id":"23-8","path":[[2,2],[3,2],[4,2]]},
  {"id":"23-12","path":[[2,3],[2,2],[2,1],[2,0],[2,-1]]},
  {"id":"23-2","path":[[0,2],[1,2],[2,2]]},
  {"id":"23-3","path":[[0,3],[0,2]]},
  {"id":"23-13","path":[[2,4],[1,4],[0,4],[-1,4]]},
  {"id":"23-11","path":[[4,4],[5,4]]},
  {"id":"23-8","path":[[4,2],[4,3],[4,4]]},
  {"id":"23-8","path":[[4,4],[3,4],[2,4],[1,4],[0,4],[-1,4]]},
  {"id":"23-2","path":[[2,2],[2,3],[2,4]]},
  {"id":"23-2","path":[[2,4],[1,4],[0,4]]},
  {"id":"23-2","path":[[0,4],[0,5]]},
  {"id":"23-12","path":[[2,0],[2,1],[2,2],[2,3],[2,4]]},
  {"id":"23-12","path":[[2,4],[1,4],[0,4]]},
  {"id":"23-12","path":[[0,4],[0,5]]},
  {"id":"23-4","path":[[1,0],[2,0],[3,0]]},
  {"id":"23-1","path":[[0,0],[1,0],[2,0]]},
  {"id":"23-3","path":[[0,2],[0,1],[0,0],[0,-1]]},
  {"id":"23-11","path":[[5,4],[4,4],[3,4],[2,4],[1,4],[0,4]]},
  {"id":"23-11","path":[[0,4],[0,3],[0,2],[0,1],[0,0],[0,-1]]},
  {"id":"23-4","path":[[3,0],[3,1]]},
  {"id":"23-4","path":[[3,1],[4,1]]},
  {"id":"23-4","path":[[4,1],[4,2],[4,3],[4,4]]},
  {"id":"23-6","path":[[4,0],[3,0]]},
  {"id":"23-6","path":[[3,0],[3,1],[3,2],[3,3]]},
  {"id":"23-6","path":[[3,3],[2,3],[1,3],[0,3],[-1,3]]},
  {"id":"23-6","path":[[0,3],[0,2],[0,1]]},
  {"id":"23-6","path":[[0,1],[-1,1]]},
  {"id":"23-9","path":[[5,1],[5,2]]},
  {"id":"23-1","path":[[2,0],[3,0],[4,0],[5,0],[6,0]]},
  {"id":"23-9","path":[[5,2],[5,1],[5,0]]},
  {"id":"23-9","path":[[5,0],[4,0],[3,0],[2,0],[1,0],[0,0],[-1,0]]}
];

test('the 5 x 6 Level 23 clears with original locks and both colors counted', () => {
  const level = BLOCK_OUT_LEVELS[22];
  assert.deepEqual([level.id, level.width, level.height, level.blocks.length], [23, 5, 6, 14]);
  const cells = level.blocks.flatMap(getOccupiedCells);
  assert(cells.every(({r,c}) => r >= 0 && c >= 0 && r < level.height && c < level.width));
  assert.equal(new Set(cells.map(({r,c}) => `${r},${c}`)).size, 30);
  assert.deepEqual(level.doors.map(({side,index,span,color,locked}) => [side,index,span,color,locked]), [["top",0,2,"yellow",7],["top",3,2,"cyan",5],["left",0,2,"purple",8],["right",0,2,"pink",6],["left",2,2,"orange",0],["right",4,1,"blue",1],["right",5,1,"red",3],["bottom",0,2,"green",8]]);
  let currentBlocks = level.blocks.map(piece => ({ ...piece }));
  let doors = level.doors.map(door => ({ ...door }));
  for (const { id, path } of route) {
    const block = currentBlocks.find(candidate => candidate.id === id);
    assert(block);
    assert.deepEqual(path[0], [block.r, block.c]);
    for (const [j, [toR, toC]] of path.slice(1).entries()) {
      const result = checkBlockOutStep({ level, levelWalls: [], doors, block, fromR: block.r, fromC: block.c, toR, toC, currentBlocks });
      assert(result.valid, `${id} cannot move to ${toR},${toC}`);
      if (result.exit) {
        assert.equal(j, path.length - 2);
        doors = doors.map(d => ({ ...d, locked: Math.max(0, d.locked - 1) }));
        currentBlocks = currentBlocks.flatMap(piece => {
          if (piece.id === id) return piece.innerColor ? [{ ...piece, color: piece.innerColor, innerColor: undefined }] : [];
          return [{ ...piece, frozen: Math.max(0, (piece.frozen ?? 0) - 1) }];
        });
      } else {
        block.r = toR;
        block.c = toC;
      }
    }
  }
  assert.equal(currentBlocks.length, 0);
});

test('the first five P lessons use the approved boards, and the rest are unchanged', () => {
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19,20,21,22,23,6,7,8,9]);
});
