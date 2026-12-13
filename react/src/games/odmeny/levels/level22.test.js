import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getOccupiedCells } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';

const route = [
  {"id":"22-18","path":[[6,2],[7,2]]},
  {"id":"22-15","path":[[5,2],[6,2]]},
  {"id":"22-14","path":[[5,0],[5,1]]},
  {"id":"22-14","path":[[5,1],[5,2]]},
  {"id":"22-17","path":[[6,0],[5,0]]},
  {"id":"22-15","path":[[6,2],[7,2]]},
  {"id":"22-15","path":[[7,2],[7,1]]},
  {"id":"22-14","path":[[5,2],[6,2]]},
  {"id":"22-15","path":[[7,1],[7,0]]},
  {"id":"22-14","path":[[6,2],[7,2]]},
  {"id":"22-14","path":[[7,2],[8,2]]},
  {"id":"22-7","path":[[3,0],[3,-1]]},
  {"id":"22-16","path":[[5,4],[5,3]]},
  {"id":"22-13","path":[[4,5],[5,5]]},
  {"id":"22-12","path":[[4,3],[4,4]]},
  {"id":"22-12","path":[[4,4],[4,5]]},
  {"id":"22-9","path":[[3,3],[4,3]]},
  {"id":"22-8","path":[[3,1],[3,2]]},
  {"id":"22-8","path":[[3,2],[3,3]]},
  {"id":"22-10","path":[[3,5],[4,5]]},
  {"id":"22-8","path":[[3,3],[3,4]]},
  {"id":"22-8","path":[[3,4],[3,5]]},
  {"id":"22-11","path":[[4,1],[4,0]]},
  {"id":"22-3","path":[[0,2],[1,2]]},
  {"id":"22-3","path":[[1,2],[2,2]]},
  {"id":"22-3","path":[[2,2],[3,2]]},
  {"id":"22-2","path":[[0,1],[0,2]]},
  {"id":"22-2","path":[[0,2],[-1,2]]},
  {"id":"22-3","path":[[3,2],[4,2]]},
  {"id":"22-3","path":[[4,2],[5,2]]},
  {"id":"22-3","path":[[5,2],[6,2]]},
  {"id":"22-11","path":[[4,0],[4,1]]},
  {"id":"22-11","path":[[4,1],[3,1]]},
  {"id":"22-11","path":[[3,1],[2,1]]},
  {"id":"22-11","path":[[2,1],[1,1]]},
  {"id":"22-11","path":[[1,1],[0,1]]},
  {"id":"22-4","path":[[0,3],[1,3]]},
  {"id":"22-11","path":[[0,1],[0,2]]},
  {"id":"22-11","path":[[0,2],[-1,2]]},
  {"id":"22-9","path":[[4,3],[4,2]]},
  {"id":"22-9","path":[[4,2],[4,1]]},
  {"id":"22-16","path":[[5,3],[4,3]]},
  {"id":"22-9","path":[[4,1],[3,1]]},
  {"id":"22-16","path":[[4,3],[4,2]]},
  {"id":"22-16","path":[[4,2],[4,1]]},
  {"id":"22-10","path":[[4,5],[4,4]]},
  {"id":"22-10","path":[[4,4],[4,3]]},
  {"id":"22-13","path":[[5,5],[4,5]]},
  {"id":"22-5","path":[[0,4],[1,4]]},
  {"id":"22-5","path":[[1,4],[2,4]]},
  {"id":"22-10","path":[[4,3],[5,3]]},
  {"id":"22-10","path":[[5,3],[6,3]]},
  {"id":"22-10","path":[[6,3],[7,3]]},
  {"id":"22-10","path":[[7,3],[8,3]]},
  {"id":"22-9","path":[[3,1],[2,1]]},
  {"id":"22-9","path":[[2,1],[1,1]]},
  {"id":"22-15","path":[[7,0],[7,1]]},
  {"id":"22-9","path":[[1,1],[0,1]]},
  {"id":"22-9","path":[[0,1],[0,2]]},
  {"id":"22-9","path":[[0,2],[-1,2]]},
  {"id":"22-4","path":[[1,3],[2,3]]},
  {"id":"22-4","path":[[2,3],[3,3]]},
  {"id":"22-4","path":[[3,3],[4,3]]},
  {"id":"22-4","path":[[4,3],[5,3]]},
  {"id":"22-4","path":[[5,3],[6,3]]},
  {"id":"22-5","path":[[2,4],[3,4]]},
  {"id":"22-6","path":[[0,5],[0,4]]},
  {"id":"22-6","path":[[0,4],[0,3]]},
  {"id":"22-6","path":[[0,3],[-1,3]]},
  {"id":"22-16","path":[[4,1],[4,0]]},
  {"id":"22-1","path":[[0,0],[0,1]]},
  {"id":"22-1","path":[[0,1],[0,2]]},
  {"id":"22-16","path":[[4,0],[3,0]]},
  {"id":"22-16","path":[[3,0],[2,0]]},
  {"id":"22-16","path":[[2,0],[1,0]]},
  {"id":"22-16","path":[[1,0],[0,0]]},
  {"id":"22-16","path":[[0,0],[-1,0]]},
  {"id":"22-5","path":[[3,4],[3,3]]},
  {"id":"22-1","path":[[0,2],[0,3]]},
  {"id":"22-1","path":[[0,3],[0,4]]},
  {"id":"22-1","path":[[0,4],[1,4]]},
  {"id":"22-13","path":[[4,5],[4,4]]},
  {"id":"22-1","path":[[1,4],[1,5]]},
  {"id":"22-1","path":[[1,5],[2,5]]},
  {"id":"22-1","path":[[2,5],[2,6]]},
  {"id":"22-5","path":[[3,3],[2,3]]},
  {"id":"22-5","path":[[2,3],[2,2]]},
  {"id":"22-5","path":[[2,2],[2,1]]},
  {"id":"22-5","path":[[2,1],[2,0]]},
  {"id":"22-5","path":[[2,0],[2,-1]]},
  {"id":"22-13","path":[[4,4],[4,3]]},
  {"id":"22-17","path":[[5,0],[4,0]]},
  {"id":"22-19","path":[[6,4],[5,4]]},
  {"id":"22-19","path":[[5,4],[4,4]]},
  {"id":"22-19","path":[[4,4],[3,4]]},
  {"id":"22-19","path":[[3,4],[2,4]]},
  {"id":"22-19","path":[[2,4],[1,4]]},
  {"id":"22-19","path":[[1,4],[0,4]]},
  {"id":"22-19","path":[[0,4],[-1,4]]},
  {"id":"22-17","path":[[4,0],[3,0]]},
  {"id":"22-17","path":[[3,0],[2,0]]},
  {"id":"22-17","path":[[2,0],[1,0]]},
  {"id":"22-17","path":[[1,0],[0,0]]},
  {"id":"22-17","path":[[0,0],[-1,0]]},
  {"id":"22-13","path":[[4,3],[4,2]]},
  {"id":"22-13","path":[[4,2],[4,1]]},
  {"id":"22-13","path":[[4,1],[4,0]]},
  {"id":"22-13","path":[[4,0],[4,-1]]},
  {"id":"22-15","path":[[7,1],[6,1]]},
  {"id":"22-15","path":[[6,1],[5,1]]},
  {"id":"22-15","path":[[5,1],[4,1]]},
  {"id":"22-15","path":[[4,1],[3,1]]},
  {"id":"22-15","path":[[3,1],[3,2]]},
  {"id":"22-15","path":[[3,2],[2,2]]},
  {"id":"22-15","path":[[2,2],[1,2]]},
  {"id":"22-15","path":[[1,2],[0,2]]},
  {"id":"22-15","path":[[0,2],[0,3]]},
  {"id":"22-15","path":[[0,3],[0,4]]},
  {"id":"22-15","path":[[0,4],[-1,4]]}
];

test('the 6 x 8 Level 22 is solvable with both distinct blue gates', () => {
  const level = BLOCK_OUT_LEVELS[21];
  assert.deepEqual([level.id, level.width, level.height, level.blocks.length], [22, 6, 8, 19]);
  const cells = level.blocks.flatMap(getOccupiedCells);
  assert(cells.every(({r,c}) => r >= 0 && c >= 0 && r < level.height && c < level.width));
  assert.equal(new Set(cells.map(({r,c}) => `${r},${c}`)).size, 48);
  assert.deepEqual(level.doors.map(({side,index,span,color,locked}) => [side,index,span,color,locked ?? 0]), [["top",0,2,"cyan",12],["top",2,2,"green",4],["top",4,2,"pink",14],["left",2,3,"blue",2],["right",2,3,"yellow",3],["bottom",2,2,"red",0]]);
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
        doors = doors.map(d => ({ ...d, locked: Math.max(0, (d.locked ?? 0) - 1) }));
        currentBlocks = currentBlocks.filter(piece => piece.id !== id);
      } else {
        block.r = toR;
        block.c = toC;
      }
    }
  }
  assert.equal(currentBlocks.length, 0);
});

test('the first four P lessons use the approved boards, and the rest are unchanged', () => {
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19,20,21,22,5,6,7,8,9]);
});
