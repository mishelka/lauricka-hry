// Only approved P rewards use the new boards; keep later rewards unchanged.
export function getVybranePBlockOutIndex(level) {
  return level === 0 || level === 1 || level === 2 ? 18 + level : level;
}
