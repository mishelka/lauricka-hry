// Fixed 132-bit set, one bit for each exact + / − equation whose result is 0–10.
// Kept compact for backup; bitwise union is monotonic, commutative and idempotent.
export const PRESCHOOL_ARITHMETIC_TOTAL = 132;
export const EMPTY_ARITHMETIC_EVIDENCE = "0".repeat(33);
export const ARITHMETIC_EVIDENCE_STORAGE = "cupilupi:preschool-arithmetic-facts:v1";
export const TABLET_BACKUP_RECEIPT_STORAGE = "cupilupi:tablet-play:v1:backup-revision";

/** @param {unknown} value */
export function validArithmeticEvidence(value) {
  return typeof value === "string" && /^[0-9a-f]{33}$/.test(value);
}

/** @param {unknown} value */
const bits = value => validArithmeticEvidence(value) ? BigInt("0x" + value) : 0n;
/** @param {bigint} value */
const serialize = value => value.toString(16).padStart(33, "0");

/** @param {"plus"|"minus"} operation @param {number} left @param {number} right */
function equationBit(operation, left, right) {
  if (!Number.isInteger(left) || !Number.isInteger(right) || left < 0 || left > 10 || right < 0 || right > 10) return 0n;
  // Enumerate by resulting sum (plus) or left operand (minus), then right operand.
  const row = operation === "plus" ? left + right : left;
  if (row > 10 || right > row) return 0n;
  return 1n << BigInt((operation === "minus" ? 66 : 0) + row * (row + 1) / 2 + right);
}
/** @param {unknown} evidence @param {"plus"|"minus"} operation @param {number} left @param {number} right */
export function addArithmeticEquation(evidence, operation, left, right) {
  return serialize(bits(evidence) | equationBit(operation, left, right));
}
/** @param {unknown} evidence @param {"plus"|"minus"} operation @param {number} left @param {number} right */
export function hasArithmeticEquation(evidence, operation, left, right) {
  return (bits(evidence) & equationBit(operation, left, right)) !== 0n;
}
/** @param {unknown} a @param {unknown} b */
export function mergeArithmeticEvidence(a, b) { return serialize(bits(a) | bits(b)); }
/** @param {unknown} evidence */
export function countArithmeticEvidence(evidence) {
  return bits(evidence).toString(2).replaceAll("0", "").length;
}

export const MINI_FLOWER_CHAINS = [
  { start: 1, moves: [2, 1, -3, 2, 3, -1] },
  { start: 2, moves: [2, 3, -1, 2, -3, 2] },
  { start: 3, moves: [3, 2, -4, 5, -1, 2] },
  { start: 1, moves: [3, 2, -4, 3, 1, -2] },
  { start: 2, moves: [4, -2, 4, -3, 2, 1] },
  { start: 3, moves: [4, 3, -4, 2, -3, 4] },
];

/** @param {{flower:number,round:number,step:number,planted:boolean}|null} mini */
export function arithmeticFromGarden(mini) {
  let evidence = EMPTY_ARITHMETIC_EVIDENCE;
  if (!mini?.planted || !Number.isInteger(mini.flower) || mini.flower < 0 || mini.flower > 1 ||
      !Number.isInteger(mini.round) || mini.round < 0 || mini.round > 2 ||
      !Number.isInteger(mini.step) || mini.step < 0 || mini.step > 6) return evidence;
  const currentRound = mini.flower * 3 + mini.round;
  for (let round = 0; round <= currentRound; round++) {
    const { start, moves } = MINI_FLOWER_CHAINS[round];
    let left = start;
    for (const move of moves.slice(0, round === currentRound ? mini.step : moves.length)) {
      evidence = addArithmeticEquation(evidence, move < 0 ? "minus" : "plus", left, Math.abs(move));
      left += move;
    }
  }
  return evidence;
}
