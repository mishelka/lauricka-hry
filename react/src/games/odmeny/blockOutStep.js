import { getBlockCells, getOccupiedCells, isDirAllowedForBlock, isBlockFrozen, isDoorLocked } from './blockOutLevels.js';

export function checkBlockOutStep({ level, levelWalls, doors, block, fromR, fromC, toR, toC, currentBlocks }) {
  const findDoorAt = (side, index, edge) => doors.find(door => door.side === side && (door.edge ?? null) === edge && index >= door.index && index < door.index + (door.span || 1));
  const isWall = cell => levelWalls.some(w => w.r === cell.r && w.c === cell.c);
  const blocked = { valid: false, exit: false, exitSide: null };
  if (isBlockFrozen(block)) {
    return { valid: false, exit: false, exitSide: null };
  }

  const dr = toR - fromR;
  const dc = toC - fromC;
  let dirName = null;
  if (dr === -1 && dc === 0) dirName = 'up';
  else if (dr === 1 && dc === 0) dirName = 'down';
  else if (dr === 0 && dc === -1) dirName = 'left';
  else if (dr === 0 && dc === 1) dirName = 'right';

  if (!dirName || !isDirAllowedForBlock(block, dirName)) {
    return { valid: false, exit: false, exitSide: null };
  }

  const blockCells = getBlockCells(block);
  const nextCells = blockCells.map(([rOff, cOff]) => ({
    r: toR + rOff,
    c: toC + cOff
  }));

  const exitingCells = nextCells.filter(
    c => c.r < 0 || c.r >= level.height || c.c < 0 || c.c >= level.width
  );

  if (exitingCells.length > 0) {
    for (const cell of exitingCells) {
      let door = null;
      if (dr === -1 && cell.r === -1 && cell.c >= 0 && cell.c < level.width) {
        door = findDoorAt('top', cell.c, null);
      } else if (dr === 1 && cell.r === level.height && cell.c >= 0 && cell.c < level.width) {
        door = findDoorAt('bottom', cell.c, null);
      } else if (dc === -1 && cell.c === -1 && cell.r >= 0 && cell.r < level.height) {
        door = findDoorAt('left', cell.r, null);
      } else if (dc === 1 && cell.c === level.width && cell.r >= 0 && cell.r < level.height) {
        door = findDoorAt('right', cell.r, null);
      }

      if (!door || door.color !== block.color || isDoorLocked(door)) {
        return { valid: false, exit: false, exitSide: null };
      }
    }
    const exitSide = dirName === 'up' ? 'top' : dirName === 'down' ? 'bottom' : dirName;
    return { valid: true, exit: true, exitSide };
  }

  const wallCells = nextCells.filter(isWall);

  const collidesWithOther = currentBlocks.some(other => {
    if (other.exiting || other.id === block.id) return false;
    const otherCells = getOccupiedCells(other);
    return nextCells.some(nc => otherCells.some(oc => oc.r === nc.r && oc.c === nc.c));
  });

  if (collidesWithOther) return blocked;

  if (wallCells.length > 0) {
    const exitSide = dirName === 'up' ? 'top' : dirName === 'down' ? 'bottom' : dirName;
    const footprint = new Set(getOccupiedCells({ ...block, r: fromR, c: fromC }).map(cell => `${cell.r},${cell.c}`));
    const leadingCells = nextCells.filter(cell => !footprint.has(`${cell.r},${cell.c}`));
    const matchingDoors = leadingCells.map(cell => {
      if (!isWall(cell)) return null;
      const edge = dr ? cell.r - dr : cell.c - dc;
      return findDoorAt(exitSide, dr ? cell.c : cell.r, edge);
    });
    const door = matchingDoors[0];
    if (!door || matchingDoors.some(candidate => candidate !== door) || door.color !== block.color || isDoorLocked(door)) return blocked;
    return { valid: true, exit: true, exitSide };
  }

  return { valid: true, exit: false, exitSide: null };
}
