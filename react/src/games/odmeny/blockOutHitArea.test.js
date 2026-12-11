import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileString } from 'sass';
import { BLOCK_OUT_LEVELS, getOccupiedCells } from './blockOutLevels.js';
import { checkBlockOutStep } from './blockOutStep.js';

test('level 19: the white block in the empty corner of the red T can move down', () => {
  const level = BLOCK_OUT_LEVELS[18];
  const white = level.blocks.find(block => block.r === 5 && block.c === 3);
  const t = level.blocks.find(block => block.r === 3 && block.c === 3 && block.color === 'red');
  // This is the visible mid-level state: the black block below was moved away.
  const blocks = level.blocks.filter(block => block.r !== 6 || block.c !== 3);
  assert.equal(white.color, 'white');
  assert.equal(t.color, 'red');
  assert(!getOccupiedCells(t).some(({r,c}) => r === white.r && c === white.c));
  assert.deepEqual(checkBlockOutStep({
    level, levelWalls: [], doors: level.doors, block:white,
    fromR:5, fromC:3, toR:6, toC:3, currentBlocks:blocks
  }), {valid:true, exit:false, exitSide:null});
});

test('only visible tiles and bridges are interactive inside an irregular piece', () => {
  const dir = new URL('./components/blocks/', import.meta.url);
  const read = path => readFileSync(new URL(path, dir), 'utf8');
  const css = compileString(read('BlockPiece.module.scss')).css;
  assert.match(css, /\.irregular\s*\{\s*pointer-events: none;/);
  assert.match(css, /\.irregular:not\(\.exiting\) \[data-block-hit\]\s*\{\s*pointer-events: auto;/);
  assert.match(read('BlockPiece.jsx'), /!isRectangular && styles\.irregular/);
  assert.equal((read('BlockSubcell.jsx').match(/data-block-hit/g) ?? []).length, 4);
  assert.doesNotMatch(read('BlockSubcell.jsx'), /data-block-hit[^>]+subcellWrapper/);
});
