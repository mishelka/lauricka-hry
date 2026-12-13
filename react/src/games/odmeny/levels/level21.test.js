import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_OUT_LEVELS, getOccupiedCells } from '../blockOutLevels.js';
import { checkBlockOutStep } from '../blockOutStep.js';
import { getVybranePBlockOutIndex } from '../../vybraneSlova/vybranePRewards.js';

const route = [
  {"id":"21-4","path":[[1,3],[1,4]]},
  {"id":"21-2","path":[[0,3],[1,3]]},
  {"id":"21-1","path":[[0,0],[0,1],[0,2],[0,3],[0,4]]},
  {"id":"21-2","path":[[1,3],[0,3]]},
  {"id":"21-6","path":[[2,3],[1,3]]},
  {"id":"21-5","path":[[2,0],[2,1],[2,2],[2,3],[2,4]]},
  {"id":"21-2","path":[[0,3],[0,2],[0,1],[0,0]]},
  {"id":"21-2","path":[[0,0],[-1,0]]},
  {"id":"21-6","path":[[1,3],[0,3]]},
  {"id":"21-6","path":[[0,3],[0,2],[0,1]]},
  {"id":"21-9","path":[[3,4],[2,4],[1,4],[0,4],[-1,4]]},
  {"id":"21-8","path":[[3,3],[2,3],[1,3]]},
  {"id":"21-10","path":[[3,5],[2,5],[1,5]]},
  {"id":"21-11","path":[[4,0],[4,1],[4,2],[4,3],[4,4]]},
  {"id":"21-10","path":[[1,5],[2,5],[3,5],[4,5]]},
  {"id":"21-6","path":[[0,1],[0,2],[0,3]]},
  {"id":"21-7","path":[[3,0],[2,0]]},
  {"id":"21-8","path":[[1,3],[2,3],[3,3]]},
  {"id":"21-3","path":[[1,0],[1,1],[1,2],[1,3]]},
  {"id":"21-7","path":[[2,0],[2,1],[2,2],[2,3]]},
  {"id":"21-12","path":[[5,0],[4,0],[3,0],[2,0],[1,0],[0,0],[-1,0]]},
  {"id":"21-3","path":[[1,3],[1,2],[1,1],[1,0]]},
  {"id":"21-3","path":[[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]]},
  {"id":"21-3","path":[[5,0],[4,0],[3,0],[2,0],[1,0]]},
  {"id":"21-7","path":[[2,3],[2,2],[2,1],[2,0]]},
  {"id":"21-7","path":[[2,0],[3,0],[4,0],[5,0],[6,0]]},
  {"id":"21-3","path":[[1,0],[1,1],[1,2],[1,3]]},
  {"id":"21-6","path":[[0,3],[0,2],[0,1],[0,0]]},
  {"id":"21-6","path":[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]]},
  {"id":"21-8","path":[[3,3],[3,2]]},
  {"id":"21-8","path":[[3,2],[2,2],[1,2],[0,2]]},
  {"id":"21-8","path":[[0,2],[0,1],[0,0],[0,-1]]},
  {"id":"21-10","path":[[3,5],[3,4],[3,3],[3,2]]},
  {"id":"21-3","path":[[1,3],[2,3],[3,3],[4,3],[5,3],[6,3]]},
  {"id":"21-10","path":[[3,2],[2,2],[1,2],[0,2]]},
  {"id":"21-10","path":[[0,2],[0,1],[0,0],[0,-1]]}
];

test('the 6 x 6 reference board is solvable with its frozen and layered pieces', () => {
  const level = BLOCK_OUT_LEVELS[20];
  assert.deepEqual([level.id, level.width, level.height, level.blocks.length], [21, 6, 6, 12]);
  const cells = level.blocks.flatMap(getOccupiedCells);
  assert(cells.every(({r,c}) => r >= 0 && c >= 0 && r < level.height && c < level.width));
  assert.equal(new Set(cells.map(({r,c}) => `${r},${c}`)).size, 36);
  assert.deepEqual(level.doors.map(({side,index,span,color,locked}) => [side,index,span,color,locked]), [["top",0,3,"green",3],["top",4,1,"red",4],["left",0,3,"purple",10],["right",0,3,"red",0],["right",4,1,"red",5],["bottom",0,3,"yellow",8],["bottom",3,3,"blue",6]]);
  assert.deepEqual(level.blocks.filter(p => p.frozen).map(({color,frozen}) => [color,frozen]), [['yellow',7]]);
  assert.deepEqual(level.blocks.filter(p => p.innerColor).map(({color,innerColor}) => [color,innerColor]), [['yellow','blue'],['blue','purple']]);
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

test('the first three P lessons use the approved boards, and the rest are unchanged', () => {
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => BLOCK_OUT_LEVELS[getVybranePBlockOutIndex(i)].id),
    [19,20,21,4,5,6,7,8,9]);
});
