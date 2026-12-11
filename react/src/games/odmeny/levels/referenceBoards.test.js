import test from 'node:test';
import assert from 'node:assert/strict';
import { levels15To19 } from './levels15To19.js';
import { COLOR_CONFIG, getOccupiedCells, getLevelWalls, revealUnfrozenGroups } from './index.js';
import { checkBlockOutStep } from '../blockOutStep.js';

const openings = {16:[0,0,-1,0],17:[4,5,4,6],18:[8,0,9,0],19:[8,4,9,4]};
const expected = {16:[19,22],17:[9],18:[3,7],19:[20,25]};
const coord = ({r,c}) => `${r},${c}`;
for (const level of levels15To19.slice(1,5).filter(level => level.revision === 2)) {
  test(`reference ${level.id}: exact shutter coverage, valid door edges and playable opening`, () => {
    const walls = getLevelWalls(level);
    const used = new Set(walls.map(coord));
    const groups = level.blocks.filter(block => block.children);
    assert.deepEqual(groups.map(block=>block.frozen).sort((a,b)=>a-b), expected[level.id]);
    for (const piece of level.blocks) {
      assert(piece.color in COLOR_CONFIG);
      for (const cell of getOccupiedCells(piece)) {
        assert(cell.r >= 0 && cell.r < level.height && cell.c >= 0 && cell.c < level.width);
        assert(!used.has(coord(cell)), `overlap: ${piece.id}, ${coord(cell)}`);
        used.add(coord(cell));
      }
    }
    assert.equal(used.size, level.height * level.width);
    for (const group of groups) {
      const covered = getOccupiedCells(group).map(coord).sort();
      const children = revealUnfrozenGroups([{...group, frozen:0}]);
      assert.deepEqual(children.flatMap(getOccupiedCells).map(coord).sort(), covered);
      assert(children.every(child => child.color in COLOR_CONFIG && (!child.innerColor || child.innerColor in COLOR_CONFIG)));
    }
    for (const door of level.doors) {
      assert(door.color in COLOR_CONFIG);
      const vertical = ['left','right'].includes(door.side);
      const towardLow = ['left','top'].includes(door.side);
      const pos = door.edge ?? (towardLow ? 0 : (vertical ? level.width : level.height) - 1);
      const sign = towardLow ? -1 : 1;
      for (let i=0;i<door.span;i++) {
        const a = door.index+i;
        const r = vertical ? a : pos, c = vertical ? pos : a;
        assert(r>=0 && r<level.height && c>=0 && c<level.width);
        assert(!walls.some(cell => coord(cell)===coord({r,c})));
        if (door.edge != null) {
          const outside = { r: vertical ? r : r+sign, c: vertical ? c+sign : c };
          assert(walls.some(cell => coord(cell)===coord(outside)));
        }
      }
    }
    const [fromR,fromC,toR,toC] = openings[level.id];
    const block=level.blocks.find(p => p.r===fromR && p.c===fromC);
    assert(checkBlockOutStep({ level, levelWalls:walls, doors:level.doors, block, fromR, fromC, toR, toC, currentBlocks:level.blocks }).exit);
  });
}
