import { useEffect, useState } from 'react';
import { DEFAULT_CELL_SIZE, DEFAULT_DOOR_DEPTH, DEFAULT_GAP, DEFAULT_PADDING } from '../constants';

export default function useBoardLayout(level) {
  const [boardLayout, setBoardLayout] = useState({
    cellSize: DEFAULT_CELL_SIZE,
    gap: DEFAULT_GAP,
    padding: DEFAULT_PADDING,
    doorDepth: DEFAULT_DOOR_DEPTH
  });

  useEffect(() => {
    const chrome = document.querySelector('.game-chrome');
    const viewport = window.visualViewport;
    const compactLayout = window.matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 500px)');

    function handleResize() {
      const winW = window.innerWidth;
      const winH = Math.min(window.innerHeight, viewport?.height ?? window.innerHeight);
      const isSmallMobile = winW < 380 || winH < 620;
      const isMobile = winW < 540 || winH < 720;
      const currentGap = isSmallMobile ? 4 : isMobile ? 5 : 7;
      const currentPadding = isSmallMobile ? 6 : isMobile ? 8 : 10;
      const currentDoorDepth = isSmallMobile ? 18 : isMobile ? 20 : 24;
      const screenPadding = isSmallMobile ? 8 : isMobile ? 12 : 20;
      const wrapperPadding = isSmallMobile ? 12 : isMobile ? 16 : 24;
      const compact = compactLayout.matches;
      const overheadW = compact ? 2 * (currentDoorDepth + 6) : screenPadding + wrapperPadding + currentDoorDepth * 2;
      const maxAvailableWidth = Math.min(winW, 580) - overheadW;
      const cellFromWidth = Math.floor(
        (maxAvailableWidth - currentPadding * 2 - (level.width - 1) * currentGap) / level.width
      );
      const chromeHeight = chrome?.getBoundingClientRect().height ?? 80;
      // Compact layout leaves 20px for the board frame and its vertical margins.
      const overheadH = chromeHeight + (compact ? 20 : 48) + currentDoorDepth * 2 + currentPadding * 2;
      const maxAvailableHeight = winH - overheadH;
      const cellFromHeight = Math.floor(
        (Math.max(100, maxAvailableHeight) - (level.height - 1) * currentGap) / level.height
      );
      const calculated = Math.min(cellFromWidth, cellFromHeight);
      const safeCellSize = compact ? Math.max(12, Math.min(72, calculated)) : Math.max(18, Math.min(60, calculated));

      setBoardLayout({
        cellSize: safeCellSize,
        gap: currentGap,
        padding: currentPadding,
        doorDepth: currentDoorDepth
      });
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    viewport?.addEventListener('resize', handleResize);
    const observer = new ResizeObserver(handleResize);
    if (chrome) observer.observe(chrome);
    return () => {
      window.removeEventListener('resize', handleResize);
      viewport?.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [level.width, level.height]);

  return boardLayout;
}
