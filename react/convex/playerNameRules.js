export function normalizePlayerName(value) {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if (!name || name.length > 24 || /\p{Cc}/u.test(name)) return null;
  return { name, key: name.toLowerCase().normalize('NFKC') };
}

export function nameFromSnapshot(player) {
  if (typeof player !== 'string') return null;
  try { return normalizePlayerName(JSON.parse(player)?.playerName); }
  catch { return null; }
}
