import { wordSections } from "./wordsResume";

const playerKey = "laurickaPlayerV1";
const presetKey = "cupilupi:local-words-demo-v1";
const demoCounts: Partial<Record<typeof wordSections[number]["letter"], number>> = { B: Infinity, M: Infinity, P: 2 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function withLocalWordsDemo(player: unknown) {
  if (!isRecord(player) || (player.games !== undefined && !isRecord(player.games))) return null;
  const games = isRecord(player.games) ? player.games : {};
  // Do not change any existing result, in-progress attempt, or parent edit.
  if (wordSections.some(({ id }) => {
    const record = games[id];
    if (record === undefined) return false;
    if (!isRecord(record)) return true;
    const { levelStars, bestStars, ...rest } = record;
    if (Array.isArray(levelStars) && levelStars.some(stars => Number(stars) > 0) || Number(bestStars) > 0) return true;
    return Object.values(rest).some(value => isRecord(value) ? Object.keys(value).length > 0 : Array.isArray(value) ? value.some(Boolean) : Boolean(value));
  })) return null;
  const nextGames = { ...games };
  for (const { id, letter, total } of wordSections) {
    const count = demoCounts[letter];
    if (!count) continue;
    const existing = isRecord(games[id]) ? games[id] : {};
    nextGames[id] = { ...existing, bestStars: 5, levelStars: Array.from({ length: total }, (_, index) => index < count ? 5 : 0) };
  }
  return { ...player, games: nextGames };
}

export function prepareLocalWordsDemo() {
  if (!import.meta.env.DEV || !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return;
  try {
    if (localStorage.getItem(presetKey)) return;
    const raw = localStorage.getItem(playerKey);
    const next = withLocalWordsDemo(raw === null ? {} : JSON.parse(raw));
    if (next) localStorage.setItem(playerKey, JSON.stringify(next));
    localStorage.setItem(presetKey, "1");
  } catch {
    // Invalid or unavailable local storage should never block the prototype.
  }
}
