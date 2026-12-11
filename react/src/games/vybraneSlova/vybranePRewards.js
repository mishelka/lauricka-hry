// Move only the first P reward to the newly verified board 19.
export function getVybranePBlockOutIndex(level) {
  return level === 0 ? 18 : level;
}
