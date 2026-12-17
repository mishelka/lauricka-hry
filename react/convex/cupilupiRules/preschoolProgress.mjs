import { MINI_FLOWER_CHAINS, arithmeticFromGarden, EMPTY_ARITHMETIC_EVIDENCE, mergeArithmeticEvidence, validArithmeticEvidence } from "./preschoolArithmeticEvidence.mjs";

export const PROGRESS_VERSION=1;
export const PERMISSION_VERSION=1;
export const LETTERS=Object.freeze([
  'A','S','Á','I','M','Í','O','V','E','J','U','Ú','P','Y','H','L','K','B','C','T','Z','N',
  'D','R','F','G','Č','Ď','Ľ','Ň','Š','Ť','Ž','DZ','DŽ','CH','Ô','Ä','Ĺ','Ŕ','X','É','Ó','Ý','Q','W',
]);
const validLetters=new Set(LETTERS);
const deferredLetters=new Set(['Á','É','Í','Ĺ','Ó','Ŕ','Ú','Ý','Č','Ď','Ľ','Ň','Š','Ť','Ž','DŽ']);
const ACTIVE_LETTERS=LETTERS.filter(letter=>!deferredLetters.has(letter));
export const PRESCHOOL_NUMBER_STORAGE='cupilupi:preschool-numbers:v1';
export const PRESCHOOL_NUMBER_ROUTE='/predskolske-cisielka';
export const PRESCHOOL_ROUTES=new Set(['/predskolske-ratanie','/predskolske-pismenka','/predskolske-kvietky',PRESCHOOL_NUMBER_ROUTE]);

export const hasShape=(input,keys)=>input!==null&&typeof input==='object'&&!Array.isArray(input)&&
  Object.keys(input).length===keys.length&&keys.every(key=>Object.hasOwn(input,key));
export const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;

export const emptyProgress=()=>({
  version:PROGRESS_VERSION,letters:{upper:{},lower:{}},
  math:{plus:0,minus:0,consecutiveRounds:0,minusUnlocked:false},
  miniFlowers:null,recentGames:[],
});

function scores(input) {
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const entries=Object.entries(input);
  if(entries.length>LETTERS.length||entries.some(([letter,score])=>!validLetters.has(letter)||!int(score,3)))return null;
  return Object.fromEntries(LETTERS.flatMap(letter=>input[letter]>0?[[letter,input[letter]]]:[]));
}

const numberKeys=Array.from({length:11},(_,n)=>String(n));
export const preschoolCatalogTotals=Object.freeze({
  numbers:numberKeys.length, upper:ACTIVE_LETTERS.length, lower:ACTIVE_LETTERS.length,
  flowers:MINI_FLOWER_CHAINS.length/3
});
export const countActiveLetterMastery=scores=>ACTIVE_LETTERS.filter(letter=>scores?.[letter]===3).length;

const validNumbers=new Set(numberKeys);
export function validateNumberScores(input) {
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const entries=Object.entries(input);
  if(entries.length>numberKeys.length||entries.some(([key,score])=>!validNumbers.has(key)||!int(score,3)))return null;
  return Object.fromEntries(numberKeys.flatMap(key=>input[key]>0?[[key,input[key]]]:[]));
}

/** @returns {{numbers?: Record<string, number>}} */
export function numberProgressFields(before,after) {
  const best=Object.fromEntries(numberKeys.flatMap(key=>{
    const score=Math.max(before?.[key]??0,after?.[key]??0);
    return score>0?[[key,score]]:[];
  }));
  return Object.keys(best).length?{numbers:best}:{};
}

const originalKeys=['version','letters','math','miniFlowers','recentGames'];
const oldMathKeys = ['plus','minus','consecutiveRounds','minusUnlocked'];
const validMathShape = math => hasShape(math, oldMathKeys) ||
  (hasShape(math, [...oldMathKeys, 'facts']) && validArithmeticEvidence(math.facts));

export function validateProgress(payload) {
  if((!hasShape(payload,originalKeys)&&!hasShape(payload,[...originalKeys,'numbers']))||payload.version!==PROGRESS_VERSION||
    !hasShape(payload.letters,['upper','lower'])||!validMathShape(payload.math))return null;
  const upper=scores(payload.letters.upper),lower=scores(payload.letters.lower),
    {plus,minus,consecutiveRounds,minusUnlocked}=payload.math;
  if(!upper||!lower||!int(plus,10)||!int(minus,10)||!int(consecutiveRounds,3)||typeof minusUnlocked!=='boolean'||
    (minus>0&&!minusUnlocked)||(minusUnlocked!== (consecutiveRounds===3))||
    ((minusUnlocked||consecutiveRounds>0)&&plus!==10))return null;
  const numbers=Object.hasOwn(payload,'numbers')?validateNumberScores(payload.numbers):{};
  if(!numbers)return null;
  let miniFlowers=null;
  if(payload.miniFlowers!==null){
    if(!hasShape(payload.miniFlowers,['flower','round','step','planted']))return null;
    const {flower,round,step,planted}=payload.miniFlowers;
    if(!int(flower,1)||!int(round,2)||!int(step,6)||planted!==true)return null;
    miniFlowers={flower,round,step,planted};
  }
  const {recentGames}=payload;
  if(!Array.isArray(recentGames)||recentGames.length>PRESCHOOL_ROUTES.size||new Set(recentGames).size!==recentGames.length||
    recentGames.some(route=>!PRESCHOOL_ROUTES.has(route)))return null;
  return {version:PROGRESS_VERSION,letters:{upper,lower},math:{plus,minus,consecutiveRounds,minusUnlocked,
    ...mergedArithmeticMath(payload.math?.facts, arithmeticFromGarden(miniFlowers))},miniFlowers,recentGames,...numberProgressFields(undefined,numbers)};
}

export function mergedArithmeticMath(previous, next) {
  const facts = mergeArithmeticEvidence(previous, next);
  return facts === EMPTY_ARITHMETIC_EVIDENCE ? {} : {facts};
}

export function canUpdateProgress(before,after,{importing=false}={}) {
  if(!importing&&!ACTIVE_LETTERS.every(letter=>after.letters.upper[letter]===3)){
    // Once earned, lower-case scores survive later loss of upper-case mastery.
    if(!LETTERS.every(letter=>(after.letters.lower[letter]??0)===(before.letters.lower[letter]??0)))return 'lowercase_locked';
  }
  if(before.math.minusUnlocked&&!after.math.minusUnlocked)return 'minus_already_unlocked';
  return null;
}
