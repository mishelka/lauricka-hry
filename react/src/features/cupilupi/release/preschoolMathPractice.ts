import { hasArithmeticEquation } from "../../../../convex/cupilupiRules/preschoolArithmeticEvidence.mjs";

export const PRESCHOOL_MATH_ROUND_SIZE = 10;
export const PRESCHOOL_MATH_REQUIRED_ROUNDS = 3;
export const PRESCHOOL_MATH_MEDIAN_LIMIT_MS = 6_000;

export type MathUnlock = { consecutiveRounds: number; minusUnlocked: boolean };

export function qualifyMathRound(previous: MathUnlock, correctFirstTry: number, responseMs: readonly number[]): MathUnlock {
  if (previous.minusUnlocked) return previous;
  let qualifies = correctFirstTry === PRESCHOOL_MATH_ROUND_SIZE
    && responseMs.length === PRESCHOOL_MATH_ROUND_SIZE
    && responseMs.every(time => Number.isFinite(time) && time >= 0);
  if (qualifies) {
    const sorted = [...responseMs].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    qualifies = (sorted[middle - 1] + sorted[middle]) / 2 <= PRESCHOOL_MATH_MEDIAN_LIMIT_MS;
  }
  const consecutiveRounds = qualifies ? previous.consecutiveRounds + 1 : 0;
  return { consecutiveRounds, minusUnlocked: consecutiveRounds >= PRESCHOOL_MATH_REQUIRED_ROUNDS };
}

export function startAnswerClock(now: number, visible: boolean) {
  let activeSince: number | null = visible ? now : null;
  let elapsed = 0;
  let response: number | null = null;
  const total = (at: number) => elapsed + (activeSince === null ? 0 : Math.max(0, at - activeSince));
  return {
    visibility(at: number, visibleNow: boolean) {
      if (response !== null) return;
      if (!visibleNow) {
        elapsed = total(at);
        activeSince = null;
      } else if (activeSince === null) {
        activeSince = at;
      }
    },
    firstAnswer(at: number) {
      if (response === null) response = total(at);
      return response;
    },
  };
}


export type PreschoolMathOperation = "plus" | "minus";
export type PreschoolMathStage = PreschoolMathOperation | "mixed";
export type PreschoolMathProblem = { operation: PreschoolMathOperation; left: number; right: number; result: number; choices: number[] };

function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makePreschoolMathRound(stage: PreschoolMathStage, evidence?: string): PreschoolMathProblem[] {
  const results = shuffled(Array.from({ length: 11 }, (_, i) => i)).slice(0, PRESCHOOL_MATH_ROUND_SIZE);
  return results.map((result, index) => {
    const operation = stage === "mixed" ? (index % 2 === 0 ? "plus" : "minus") : stage;
    const operands = shuffled(Array.from({ length: (operation === "plus" ? result : 10 - result) + 1 }, (_, n) => n));
    const other = operands.find(n => !hasArithmeticEquation(evidence, operation,
      operation === "plus" ? result - n : result + n, n)) ?? operands[0];
    const wrong = shuffled(Array.from({ length: 11 }, (_, i) => i)
      .filter(n => n !== result && Math.abs(n - result) <= 3)).slice(0, 3);
    return {
      operation,
      left: operation === "plus" ? result - other : result + other,
      right: other,
      result,
      choices: shuffled([result, ...wrong]),
    };
  });
}
