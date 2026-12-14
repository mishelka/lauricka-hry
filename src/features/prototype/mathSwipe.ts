export const TABLE_SWIPE_EDGE = 36;
export type SwipePoint = { x: number; y: number };

export function startsInSwipeArea(x: number, viewportWidth: number) {
  return x >= TABLE_SWIPE_EDGE && x <= viewportWidth - TABLE_SWIPE_EDGE;
}

export function getTableSwipeStep(start: SwipePoint, end: SwipePoint, table: number) {
  const horizontal = end.x - start.x;
  const vertical = Math.abs(end.y - start.y);
  if (Math.abs(horizontal) < 52 || vertical > Math.abs(horizontal) * .55) return table;
  return Math.max(1, Math.min(10, table + (horizontal < 0 ? 1 : -1)));
}
