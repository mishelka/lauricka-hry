import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBlockOutBoard} from './boardLayout.js';

const cases = [
  { title: 'short split view from screenshot', viewportWidth:1003, viewportHeight:800, areaTop:126, safeInset:0 },
  { title: 'small phone with bottom gesture bar', viewportWidth:360, viewportHeight:600, areaTop:150, safeInset:24 },
  { title: 'landscape phone with toolbar', viewportWidth:740, viewportHeight:310, areaTop:96, safeInset:21 },
  { title: 'short desktop split view', viewportWidth:490, viewportHeight:410, areaTop:118, safeInset:0 }
];

for (const {title,viewportWidth,viewportHeight,areaTop,safeInset} of cases) {
  test(title + ': 9- and 11-row boards retain a lower gesture margin', () => {
    const compact = viewportWidth <= 760;
    const wrapperHeight = compact ? 12 : 30;
    for (const [width,height] of [[6,9],[7,11]]) {
      const areaHeight = viewportHeight - areaTop;
      const availableHeight = areaHeight - 32 - safeInset;
      const wrapperWidth = compact ? 16 : 28;
      const availableWidth = viewportWidth - (compact ? 4 : 24);
      const { cellSize, gap, padding, doorDepth } = fitBlockOutBoard({
        width,height,availableHeight,availableWidth,wrapperHeight,wrapperWidth,
        windowWidth:viewportWidth,windowHeight:viewportHeight,compact
      });
      const bottomOfFrame = areaTop + height * cellSize + (height - 1) * gap + 2 * padding +
        wrapperHeight + 2 * (doorDepth + 4);
      assert(viewportHeight - bottomOfFrame >= 32 + safeInset);
      assert(width * cellSize + (width-1) * gap + 2 * padding + wrapperWidth + 2 * doorDepth <= availableWidth);
      assert(cellSize >= 8);
    }
  });
}
