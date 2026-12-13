// Keep puzzle geometry in snapshots, including children uncovered after a shutter opens.
export function serializeBlockOutBlocks(blocks) {
  return blocks.filter(block => !block.exiting).map(block => ({
    id: block.id,
    shape: block.shape,
    cells: block.cells,
    r: block.r,
    c: block.c,
    color: block.color,
    direction: block.direction,
    axis: block.axis,
    frozen: block.frozen ?? 0,
    arrowRow: block.arrowRow,
    arrowCol: block.arrowCol,
    innerColor: block.innerColor,
    children: block.children
  }));
}

export function restoreBlockOutSavedGeometry(saved, level) {
  if (!saved || !level || (saved.revision ?? 0) !== (level.revision ?? 0)) return saved;

  const authoredCells = new Map();
  function collect(blocks) {
    for (const block of blocks) {
      if (Array.isArray(block.cells) && block.cells.length) authoredCells.set(block.id, block.cells);
      if (Array.isArray(block.children)) collect(block.children);
    }
  }
  collect(level.blocks);
  if (!authoredCells.size) return saved;

  function restoreBlocks(blocks) {
    if (!Array.isArray(blocks)) return blocks;
    return blocks.map(block => {
      if (!block || (Array.isArray(block.cells) && block.cells.length)) return block;
      const cells = authoredCells.get(block.id);
      // A matching board revision guarantees the author's geometry, never its placement.
      return cells ? { ...block, cells } : block;
    });
  }

  return {
    ...saved,
    blocks: restoreBlocks(saved.blocks),
    history: Array.isArray(saved.history)
      ? saved.history.map(entry => entry && ({ ...entry, blocks: restoreBlocks(entry.blocks) }))
      : saved.history
  };
}
