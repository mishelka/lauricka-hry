import { getMathFactId, NASOBILKA_TABLES } from "../../../react/src/data/nasobenieDelenieData.js";
import { getMasteryTarget } from "../../../react/src/utils/adaptiveRepetition.js";
import { getFactState, getStreak } from "../../../react/src/utils/nasobilkaRewards.js";

export type MathPracticeSnapshot = Readonly<Record<string, { streak?: number; masteryTarget?: number }>>;
export const practiceStates = [
  { id: "fresh", label: "Ešte neprecvičené" },
  { id: "learning", label: "Učím sa" },
  { id: "almost", label: "Už skoro viem" },
  { id: "mastered", label: "Viem dobre" },
] as const;
export type PracticeState = (typeof practiceStates)[number]["id"];

export type PracticeFact = {
  id: string;
  expression: string;
  result: number;
  target: number;
  streak: number;
  state: PracticeState;
};

const factors = NASOBILKA_TABLES;
const demoMastery = new Set([1, 2, 5]);

// Match the design's sample without writing it into the player's game save.
function sampleStreak(table: number, factor: number, division: boolean, target: number) {
  if (demoMastery.has(table)) return target;
  if (table === 3) {
    if (division) return factor <= 2 ? factor : 0;
    return factor <= 5 ? target : factor === 6 ? 1 : factor === 7 ? 2 : 0;
  }
  if (table === 10) {
    if (!division && factor <= 5) return target;
    if (division ? factor <= 2 : factor <= 7) return 1;
  }
  return 0;
}

export function buildMathTables(snapshot: MathPracticeSnapshot, sample = false) {
  return factors.map(table => {
    const makeFacts = (division: boolean): PracticeFact[] => factors.map(factor => {
      const product = table * factor;
      const id = division ? getMathFactId("divide", product, table) : getMathFactId("multiply", table, factor);
      const target = sample ? (table === 1 || table === 10 ? 2 : 3) : getMasteryTarget(id);
      const stat = snapshot[id];
      const streak = sample ? sampleStreak(table, factor, division, target) : getStreak(stat, target);
      const state = sample
        ? streak === target ? "mastered" : streak === 2 ? "almost" : streak === 1 ? "learning" : "fresh"
        : getFactState(stat);
      return {
        id, target, streak, state,
        expression: division ? `${product} : ${table}` : `${table} × ${factor}`,
        result: division ? factor : product,
      };
    });
    const multiplication = makeFacts(false);
    const division = makeFacts(true);
    const facts = [...multiplication, ...division];
    const distribution = [...practiceStates].reverse().map(state => ({
      ...state,
      count: facts.filter(fact => fact.state === state.id).length,
    })).filter(state => state.count > 0);
    let offset = 0;
    const stops = distribution.map(({ id, count }) => {
      const start = offset * 100 / facts.length;
      offset += count;
      return `var(--practice-${id}) ${start}% ${offset * 100 / facts.length}%`;
    });
    return {
      table, multiplication, division,
      background: distribution.length === 1
        ? `var(--practice-${distribution[0].id})`
        : `linear-gradient(to top, ${stops.join(", ")})`,
      summary: distribution.map(({ label, count }) => `${label}: ${count} z ${facts.length}`).join(", "),
    };
  });
}
