import { useEffect, useState } from "react";
import { getMasteredPyramidLevels } from "../../../react/src/games/matematika/pyramidGarden.js";
import { NASOBENIE_DELENIE_FACTS } from "../../../react/src/data/nasobenieDelenieData.js";
import { isMastered } from "../../../react/src/utils/adaptiveRepetition.js";
import { getWordProgress, getWordsResume } from "./wordsResume";
import { ALL_SMILEYS } from "../../../react/src/data/smileysData.js";
import { PYRAMID_STORAGE_KEY } from "../../../react/src/utils/gameStorage.js";


type Fact = { streak?: number; masteryTarget?: number };
type RecordSummary = { bestStars?: number; levelStars?: number[]; adaptive?: Record<string, Fact> };
type Progress = { games?: Record<string, RecordSummary>; smileys?: string[] };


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

type SavedGarden = { masteredLevels?: number[]; flowers?: number; legacyFlowers?: number };

function readFlowerLevels() {
  const saved = readValue<SavedGarden | null>(PYRAMID_STORAGE_KEY, null);
  if (!saved) return [];
  if (Array.isArray(saved.masteredLevels)) return getMasteredPyramidLevels(saved);
  const flowers = saved.flowers ?? 0;
  if (!Number.isSafeInteger(flowers) || flowers < 0) return [];
  const legacy = saved.legacyFlowers ?? flowers;
  return getMasteredPyramidLevels({
    flowers,
    legacyFlowers: Number.isSafeInteger(legacy) && legacy >= 0 && legacy <= flowers ? legacy : flowers,
  });
}

function readProgress() {
  const flowerLevels = readFlowerLevels();
  const snapshot = readValue<Progress | null>("laurickaPlayerV1", null);
  const completed = (id: string) => snapshot?.games?.[id]?.levelStars?.filter(stars => stars === 5).length ?? 0;
  const best = (id: string) => snapshot?.games?.[id]?.bestStars === 5 ? 1 : 0;
  const practice = snapshot?.games?.adaptivneOpakovanie?.adaptive ?? {};
  const stats = NASOBENIE_DELENIE_FACTS.map(fact => practice[fact.id]);
  const mastered = stats.filter(isMastered).length;
  const almost = stats.filter(stat => !isMastered(stat) && (stat?.streak ?? 0) >= 2).length;
  const learning = stats.filter(stat => !isMastered(stat) && stat?.streak === 1).length;
  const readStars = (id: string) => snapshot?.games?.[id]?.levelStars ?? [];
  const wordProgress = getWordProgress(readStars);
  return {
    plus: completed("ratanie"),
    plusLevels: Array.from({ length: 10 }, (_, index) => readStars("ratanie")[index] === 5),
    smileys: ALL_SMILEYS.filter(item => snapshot?.smileys?.includes(item.id)),
    multiply: Math.round(100 * mastered / Math.max(1, stats.length)),
    mathPractice: practice,
    mastery: { total: stats.length, mastered, almost, learning },
    flowers: flowerLevels.length,
    flowerLevels,
    yi: best("yi"), obojake: best("obojake"),
    words: wordProgress.reduce((total, section) => total + section.completed, 0),
    wordProgress,
    wordsResume: getWordsResume(readStars),
    slova: completed("slovaYi"), cudzie: best("cudzie"),
    doplnovacky: completed("doplnovacky_dtnl") + completed("doplnovacky_b"),
    block: completed("blockOut"),
  };
}

export function usePreviewProgress() {
  const [results, setResults] = useState(readProgress);
  useEffect(() => {
    let queued = false;
    let active = true;
    const update = () => {
      if (queued) return;
      queued = true;
      // The embedded games can normalize their local save during rendering.
      queueMicrotask(() => {
        queued = false;
        if (active) setResults(readProgress());
      });
    };
    const events = ["focus", "storage", "lauricka-player-progress", "lauricka-game-storage"];
    events.forEach(event => window.addEventListener(event, update));
    return () => {
      active = false;
      events.forEach(event => window.removeEventListener(event, update));
    };
  }, []);
  return results;
}
export type PreviewProgress = ReturnType<typeof readProgress>;
