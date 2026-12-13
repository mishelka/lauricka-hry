// Only the two approved P rewards use new boards; keep the later rewards unchanged.
export function getVybranePBlockOutIndex(level) {
  return level === 0 ? 18 : level === 1 ? 19 : level;
}
