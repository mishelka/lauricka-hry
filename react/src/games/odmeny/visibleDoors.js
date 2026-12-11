function collectColors(blocks, colors = new Set()) {
  for (const block of blocks) {
    if (block.children?.length) {
      // A shutter reveals these pieces; the shutter's own color never exits.
      collectColors(block.children, colors);
    } else {
      colors.add(block.color);
      if (block.innerColor) colors.add(block.innerColor);
    }
  }
  return colors;
}

export function visibleDoors(doors, blocks, startingBlocks) {
  const activeColors = collectColors(blocks);
  const startingColors = collectColors(startingBlocks);
  // Keep the door through the exit animation: exiting pieces stay in blocks
  // until the animation finishes. Recomputing also restores doors on Undo.
  return doors.filter(door => activeColors.has(door.color) || !startingColors.has(door.color));
}
