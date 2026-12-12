import test from 'node:test';
import assert from 'node:assert/strict';
import { getAtlasGrowthFrame } from './pyramidGrowthFrames.js';

test('flower atlas addresses all four distinct growth frames for each plant', () => {
  const cells = new Set();
  for (let row = 0; row < 4; row += 1) {
    for (let stage = 1; stage <= 4; stage += 1) {
      const frame = getAtlasGrowthFrame('growth.webp', row, stage);
      assert.equal(frame.backgroundImage, 'url("growth.webp")');
      assert.equal(frame.backgroundSize, '400% 400%');
      cells.add(frame.backgroundPosition);
    }
  }
  assert.equal(cells.size, 16);
  assert.equal(getAtlasGrowthFrame('growth.webp', 0, 1).backgroundPosition, '0% 0%');
  assert.equal(getAtlasGrowthFrame('growth.webp', 3, 4).backgroundPosition, '100% 100%');
  assert.throws(() => getAtlasGrowthFrame('growth.webp', 4, 1), RangeError);
  assert.throws(() => getAtlasGrowthFrame('growth.webp', 0, 0), RangeError);
});
