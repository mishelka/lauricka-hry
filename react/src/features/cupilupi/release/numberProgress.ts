export const NUMBER_ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type LearnedNumber = typeof NUMBER_ORDER[number];
export type NumberProgress = Partial<Record<LearnedNumber, number>>;
export const NUMBER_MASTERED = 3;
export function parseNumberProgress(input: unknown): NumberProgress {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const raw = input as Record<number, unknown>;
  return Object.fromEntries(NUMBER_ORDER.flatMap(number => {
    const points = raw[number];
    return typeof points === "number" && Number.isInteger(points) && points >= 1 && points <= NUMBER_MASTERED ? [[number, points]] : [];
  }));
}

export function scoreNumber(progress: NumberProgress, target: LearnedNumber, delta: -1 | 1): NumberProgress {
  const prior = progress[target] ?? 0;
  if (prior === NUMBER_MASTERED) return progress;
  const next = Math.max(0, Math.min(NUMBER_MASTERED, prior + delta));
  if (next === prior) return progress;
  const updated = { ...progress };
  if (next === 0) delete updated[target];
  else updated[target] = next;
  return updated;
}

export const masteredNumberCount = (progress: NumberProgress) =>
  NUMBER_ORDER.filter(number => progress[number] === NUMBER_MASTERED).length;

type Round = { target: LearnedNumber; choices: LearnedNumber[] };
export function makeNumberRound(progress: NumberProgress, previous?: LearnedNumber): Round | null {
  const active = NUMBER_ORDER.filter(number => (progress[number] ?? 0) < NUMBER_MASTERED).slice(0, 4);
  if (!active.length) return null;
  const withoutPrevious = active.filter(number => number !== previous);
  const candidates = withoutPrevious.length ? withoutPrevious : active;
  const weights = candidates.map(number => 1 / (2 ** (progress[number] ?? 0)));
  let draw = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex(weight => (draw -= weight) < 0);
  const target = candidates[index < 0 ? candidates.length - 1 : index];
  return { target, choices: shuffled(active) };
}

function shuffled(values: readonly LearnedNumber[]): LearnedNumber[] {
  const choices = [...values];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

export function makeNumberPracticeRound(previous?: LearnedNumber): Round {
  const pool = NUMBER_ORDER.filter(number => number !== previous);
  const target = pool[Math.floor(Math.random() * pool.length)];
  const distractors = shuffled(NUMBER_ORDER.filter(number => number !== target)).slice(0, 3);
  return { target, choices: shuffled([target, ...distractors]) };
}
