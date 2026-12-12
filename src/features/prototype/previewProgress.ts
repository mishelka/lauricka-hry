import { useEffect, useState } from "react";
import { readSavedPyramidFlowerCount } from "../../../react/src/games/matematika/pyramidGarden.js";
import { NASOBENIE_DELENIE_FACTS } from "../../../react/src/data/nasobenieDelenieData.js";
import { isMastered } from "../../../react/src/utils/adaptiveRepetition.js";


type Fact = { streak?: number; masteryTarget?: number };
type RecordSummary = { bestStars?: number; levelStars?: number[]; adaptive?: Record<string, Fact> };
type Progress = { games?: Record<string, RecordSummary> };
const keys = ["B", "M", "P", "R", "S", "V", "Z"] as const;

export function readValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

export function storeValue(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The preview also works without storage. */ }
}

function readProgress() {
  const snapshot = readValue<Progress | null>("laurickaPlayerV1", null);
  const completed = (id: string) => snapshot?.games?.[id]?.levelStars?.filter(stars => stars === 5).length ?? 0;
  const best = (id: string) => snapshot?.games?.[id]?.bestStars === 5 ? 1 : 0;
  const practice = snapshot?.games?.adaptivneOpakovanie?.adaptive ?? {};
  const stats = NASOBENIE_DELENIE_FACTS.map(fact => practice[fact.id]);
  const mastered = stats.filter(isMastered).length;
  const almost = stats.filter(stat => !isMastered(stat) && (stat?.streak ?? 0) >= 2).length;
  const learning = stats.filter(stat => !isMastered(stat) && stat?.streak === 1).length;
  return {
    plus: completed("ratanie"),
    multiply: Math.round(100 * mastered / Math.max(1, stats.length)),
    mastery: { total: stats.length, mastered, almost, learning },
    flowers: readSavedPyramidFlowerCount(),
    yi: best("yi"), obojake: best("obojake"),
    words: keys.reduce((total, key) => total + completed("vybrane" + key), 0),
    slova: completed("slovaYi"), cudzie: best("cudzie"),
    doplnovacky: completed("doplnovacky_dtnl") + completed("doplnovacky_b"),
    block: completed("blockOut"),
  };
}

export function usePreviewProgress() {
  const [results, setResults] = useState(readProgress);
  useEffect(() => {
    const update = () => setResults(readProgress());
    const events = ["focus", "storage", "lauricka-player-progress", "lauricka-game-storage"];
    events.forEach(event => window.addEventListener(event, update));
    return () => events.forEach(event => window.removeEventListener(event, update));
  }, []);
  return results;
}
export type PreviewProgress = ReturnType<typeof readProgress>;
