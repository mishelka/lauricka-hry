export function fitBlockOutBoard({
  width, height, availableWidth, availableHeight, wrapperWidth, wrapperHeight,
  windowWidth, windowHeight, compact
}) {
  const small = windowWidth < 380 || windowHeight < 620;
  const mobile = windowWidth < 540 || windowHeight < 720;
  const extraShort = availableHeight < 200;
  const gap = extraShort ? 2 : small ? 4 : mobile ? 5 : 7;
  const padding = extraShort ? 3 : small ? 6 : mobile ? 8 : 10;
  const doorDepth = extraShort ? 12 : small ? 18 : mobile ? 20 : 24;
  const byWidth = (Math.min(availableWidth, 580) - wrapperWidth - 2 * doorDepth - 2 * padding - (width - 1) * gap) / width;
  // The actual board wrapper also reserves doorDepth + 4px above and below.
  const byHeight = (availableHeight - wrapperHeight - 2 * (doorDepth + 4) - 2 * padding - (height - 1) * gap) / height;
  const cellSize = Math.max(1, Math.min(compact ? 72 : 60, Math.floor(byWidth), Math.floor(byHeight)));
  return { cellSize, gap, padding, doorDepth };
}
