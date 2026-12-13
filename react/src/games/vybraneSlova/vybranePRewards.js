// Only approved P rewards use new boards; keep later rewards unchanged.
export function getVybranePBlockOutIndex(level) {
  return [0, 1, 2, 3, 4, 5].includes(level) ? 18 + level : level;
}
