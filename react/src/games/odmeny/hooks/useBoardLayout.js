import { useLayoutEffect, useState } from 'react';
import { DEFAULT_CELL_SIZE, DEFAULT_DOOR_DEPTH, DEFAULT_GAP, DEFAULT_PADDING } from '../constants';
import { fitBlockOutBoard } from '../boardLayout.js';

const px = value => Number.parseFloat(value) || 0;

export default function useBoardLayout(level, playAreaRef, isPlaying) {
  const [boardLayout, setBoardLayout] = useState({
    cellSize: DEFAULT_CELL_SIZE, gap: DEFAULT_GAP, padding: DEFAULT_PADDING, doorDepth: DEFAULT_DOOR_DEPTH
  });

  useLayoutEffect(() => {
    const area = playAreaRef.current;
    const frame = area?.firstElementChild;
    if (!isPlaying || !area || !frame) return;
    const viewport = window.visualViewport;
    const compactLayout = window.matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 500px)');

    function handleResize() {
      const areaStyle = getComputedStyle(area);
      const frameStyle = getComputedStyle(frame);
      const bounds = area.getBoundingClientRect();
      const visualBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const availableHeight = Math.min(bounds.bottom, visualBottom) - bounds.top -
        px(areaStyle.paddingTop) - px(areaStyle.paddingBottom);

      const next = fitBlockOutBoard({
        width: level.width, height: level.height,
        availableWidth: bounds.width - px(areaStyle.paddingLeft) - px(areaStyle.paddingRight),
        availableHeight,
        wrapperWidth: px(frameStyle.paddingLeft) + px(frameStyle.paddingRight),
        wrapperHeight: px(frameStyle.paddingTop) + px(frameStyle.paddingBottom) + px(frameStyle.marginTop) + px(frameStyle.marginBottom),
        windowWidth: window.innerWidth, windowHeight: Math.min(window.innerHeight, viewport?.height ?? window.innerHeight),
        compact: compactLayout.matches
      });
      setBoardLayout(previous => Object.keys(next).every(key => previous[key] === next[key]) ? previous : next);
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    viewport?.addEventListener('resize', handleResize);
    viewport?.addEventListener('scroll', handleResize);
    const observer = new ResizeObserver(handleResize);
    observer.observe(area);
    return () => {
      window.removeEventListener('resize', handleResize);
      viewport?.removeEventListener('resize', handleResize);
      viewport?.removeEventListener('scroll', handleResize);
      observer.disconnect();
    };
  }, [level.width, level.height, playAreaRef, isPlaying]);

  return boardLayout;
}
