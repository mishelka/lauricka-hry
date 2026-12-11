import { getBlockCells, getOccupiedCells, isDirAllowedForBlock, isBlockFrozen, isDoorLocked } from './blockOutLevels.js';

export function checkBlockOutStep({ level, levelWalls, doors, block, fromR, fromC, toR, toC, currentBlocks }) {
  const findDoorAt = (side, index) => doors.find(door => door.side === side && index >= door.index && index < door.index + (door.span || 1));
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
        door = findDoorAt('top', cell.c);
      } else if (dr === 1 && cell.r === level.height && cell.c >= 0 && cell.c < level.width) {
        door = findDoorAt('bottom', cell.c);
      } else if (dc === -1 && cell.c === -1 && cell.r >= 0 && cell.r < level.height) {
        door = findDoorAt('left', cell.r);
      } else if (dc === 1 && cell.c === level.width && cell.r >= 0 && cell.r < level.height) {
        door = findDoorAt('right', cell.r);
      }

      if (!door || door.color !== block.color || isDoorLocked(door)) {
        return { valid: false, exit: false, exitSide: null };
      }
    }
    const exitSide = dirName === 'up' ? 'top' : dirName === 'down' ? 'bottom' : dirName;
    return { valid: true, exit: true, exitSide };
  }

  if (nextCells.some(nc => levelWalls.some(w => w.r === nc.r && w.c === nc.c))) {
    return { valid: false, exit: false, exitSide: null };
  }

  const collidesWithOther = currentBlocks.some(other => {
    if (other.exiting || other.id === block.id) return false;
    const otherCells = getOccupiedCells(other);
    return nextCells.some(nc => otherCells.some(oc => oc.r === nc.r && oc.c === nc.c));
  });

  if (collidesWithOther) {
    return { valid: false, exit: false, exitSide: null };
  }

  return { valid: true, exit: false, exitSide: null };
}
