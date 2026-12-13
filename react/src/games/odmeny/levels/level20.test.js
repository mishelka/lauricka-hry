import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getOccupiedCells, isDirAllowedForBlock } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';

const route = [
  {"id":"20-2","path":[[0,3],[-1,3]]},
  {"id":"20-1","path":[[0,0],[0,1],[0,2],[0,3]]},
  {"id":"20-4","path":[[1,1],[0,1],[-1,1]]},
  {"id":"20-6","path":[[2,3],[1,3],[0,3],[-1,3]]},
  {"id":"20-17","path":[[8,3],[8,4]]},
  {"id":"20-16","path":[[8,0],[8,1],[8,2],[8,3]]},
  {"id":"20-10","path":[[5,0],[6,0],[7,0]]},
  {"id":"20-12","path":[[5,2],[6,2],[7,2]]},
  {"id":"20-3","path":[[1,0],[0,0]]},
  {"id":"20-5","path":[[1,2],[0,2]]},
  {"id":"20-7","path":[[3,3],[3,2],[3,1],[3,0],[3,-1]]},
  {"id":"20-9","path":[[4,3],[3,3],[2,3],[1,3],[0,3],[-1,3]]},
  {"id":"20-8","path":[[4,0],[4,1],[4,2],[4,3]]},
  {"id":"20-3","path":[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0]]},
  {"id":"20-5","path":[[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2]]},
  {"id":"20-11","path":[[5,1],[4,1],[3,1],[2,1],[1,1],[0,1],[-1,1]]},
  {"id":"20-13","path":[[5,3],[5,2],[5,1],[5,0],[5,-1]]},
  {"id":"20-14","path":[[6,3],[5,3],[4,3],[3,3],[2,3],[1,3],[0,3],[-1,3]]},
  {"id":"20-15","path":[[6,4],[5,4],[4,4],[3,4],[2,4],[1,4],[0,4],[-1,4]]}
];

test('the 5 x 9 reference board is an independent, solvable Block Out level', () => {
  const level = BLOCK_OUT_LEVELS[19];
  assert.deepEqual([level.id, level.width, level.height, level.blocks.length], [20, 5, 9, 17]);
  const cells = level.blocks.flatMap(getOccupiedCells);
  assert(cells.every(({r,c}) => r >= 0 && c >= 0 && r < level.height && c < level.width));
  assert.equal(new Set(cells.map(({r,c}) => `${r},${c}`)).size, 45);
  for (const piece of level.blocks) {
    const horizontal = ['red', 'purple'].includes(piece.color);
    for (const dir of ['left', 'right', 'up', 'down']) {
      assert.equal(isDirAllowedForBlock(piece, dir), horizontal === (dir === 'left' || dir === 'right'));
    }
  }
  let currentBlocks = level.blocks.map(piece => ({ ...piece }));
  for (const { id, path } of route) {
    const block = currentBlocks.find(candidate => candidate.id === id);
    assert(block);
    assert.deepEqual(path[0], [block.r, block.c]);
    for (const [j, [toR, toC]] of path.slice(1).entries()) {
      const result = checkBlockOutStep({ level, levelWalls: [], doors: level.doors, block, fromR: block.r, fromC: block.c, toR, toC, currentBlocks });
      assert(result.valid, `${id} cannot move to ${toR},${toC}`);
      if (result.exit) {
        assert.equal(j, path.length - 2);
        currentBlocks = currentBlocks.filter(candidate => candidate.id !== id);
      } else {
        block.r = toR;
        block.c = toC;
      }
    }
  }
  assert.equal(currentBlocks.length, 0);
});

test('only P lesson 2 changes reward, to the approved level 20', () => {
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19,20,3,4,5,6,7,8,9]);
});
