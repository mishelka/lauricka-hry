import { hasShape, int, validateProgress } from './preschoolProgress.mjs';

export const schoolGameIds = Object.freeze([
  'adaptivneOpakovanie','blockOut','cudzie','delenie5','doplnovacky_b','doplnovacky_dtnl',
  'glass_dtnl_zaklady','nasobenie5','obojake','ratanie','slovaYi',
  'vybraneB','vybraneM','vybraneOpakovanie','vybraneP','vybraneR','vybraneS','vybraneV','vybraneZ','yi',
]);
const gameIds=new Set(schoolGameIds);
const playerKeys=new Set(['bestStars','levelStars','levelPlays','adaptive']);
const limitedRecord=(value, allowed)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).every(key=>allowed.has(key));
const counterMax=1_000_000;
const gameKeys=new Set(['player','pyramid']);

export function validFact(id) {
  const match=/^(multiply|divide)-([1-9][0-9]{0,2})-([1-9][0-9]?)$/.exec(id);
  if(!match)return false;
  const [op,a,b]=[match[1],Number(match[2]),Number(match[3])];
  return b<=10&&(op==='multiply'?a<=10:a%b===0&&a/b<=10);
}

function factStats(value) {
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const entries=Object.entries(value);
  if(entries.length>200)return null;
  const keys=['correct','wrong','streak'];
  const output={};
  for(const [id,stat] of entries.sort(([a],[b])=>a<b?-1:a>b?1:0)){
    if(!validFact(id)||(!hasShape(stat,keys)&&!hasShape(stat,[...keys,'masteryTarget']))||
      !keys.every(key=>int(stat[key],counterMax))||
      (Object.hasOwn(stat,'masteryTarget')&&stat.masteryTarget!==3))return null;
    const {correct,wrong,streak,masteryTarget}=stat;
    output[id]={correct,wrong,streak,...(masteryTarget===3?{masteryTarget}:{})};
  }
  return output;
}

const validLevels=(value,max)=>Array.isArray(value)&&value.length<=128&&value.every(n=>int(n,max));
function schoolPlayer(value) {
  if(!limitedRecord(value,gameIds))return null;
  const player={};
  for(const id of schoolGameIds){
    if(!Object.hasOwn(value,id))continue;
    const input=value[id];
    if(!limitedRecord(input,playerKeys)||!Object.keys(input).length)return null;
    const record={};
    if(Object.hasOwn(input,'bestStars')){
      if(!int(input.bestStars,5))return null;
      record.bestStars=input.bestStars;
    }
    for(const [key,max] of [['levelStars',5],['levelPlays',counterMax]]){
      if(!Object.hasOwn(input,key))continue;
      if(!validLevels(input[key],max))return null;
      record[key]=[...input[key]];
    }
    if(Object.hasOwn(input,'adaptive')){
      if(id!=='adaptivneOpakovanie')return null;
      record.adaptive=factStats(input.adaptive);
      if(!record.adaptive)return null;
    }
    player[id]=record;
  }
  return player;
}

function schoolGarden(input) {
  if(!hasShape(input,['masteredLevels'])&&!hasShape(input,['masteredLevels','flowers']))return null;
  const {masteredLevels}=input;
  if(!Array.isArray(masteredLevels)||masteredLevels.length>30||new Set(masteredLevels).size!==masteredLevels.length||
     masteredLevels.some(level=>level===0||!int(level,30)))return null;
  if(Object.hasOwn(input,'flowers')&&!int(input.flowers,10000))return null;
  return {masteredLevels:[...masteredLevels].sort((a,b)=>a-b),
    ...(Object.hasOwn(input,'flowers')?{flowers:input.flowers}:{})};
}

export function validateSchoolGames(input) {
  if(!limitedRecord(input,gameKeys))return null;
  const games={};
  if(Object.hasOwn(input,'player')){
    games.player=schoolPlayer(input.player);
    if(!games.player)return null;
  }
  if(Object.hasOwn(input,'pyramid')){
    games.pyramid=schoolGarden(input.pyramid);
    if(!games.pyramid)return null;
  }
  return games;
}

/** @returns {(NonNullable<ReturnType<typeof validateProgress>> & {games?: NonNullable<ReturnType<typeof validateSchoolGames>>}) | null} */
export function validateFamilyBackupProgress(input) {
  if(input===null||typeof input!=='object'||Array.isArray(input))return null;
  const {games,...preschool}=input;
  const progress=validateProgress(preschool);
  if(!progress)return null;
  if(!Object.hasOwn(input,'games'))return progress;
  const valid=validateSchoolGames(games);
  return valid?{...progress,games:valid}:null;
}

// The caller reads only the document's frozen child-scoped storage keys.
// Never serialize raw storage: it also holds local state and unrelated flags.
export function projectSchoolGames(player,garden) {
  const result={};
  if(player?.games&&typeof player.games==='object'&&!Array.isArray(player.games)){
    const projected={};
    for(const id of schoolGameIds){
      const game=player.games[id];
      if(!game||typeof game!=='object'||Array.isArray(game))continue;
      const record={};
      for(const field of playerKeys){
        if(!Object.hasOwn(game,field)||(field==='adaptive'&&id!=='adaptivneOpakovanie'))continue;
        if(schoolPlayer({[id]:{[field]:game[field]}}))record[field]=game[field];
      }
      if(Object.keys(record).length)projected[id]=record;
    }
    if(Object.keys(projected).length)result.player=projected;
  }
  if(garden&&typeof garden==='object'&&!Array.isArray(garden)){
    const rawFlowers=int(garden.flowers,10000)?garden.flowers:undefined;
    const legacy=int(garden.legacyFlowers,rawFlowers??0)?garden.legacyFlowers:rawFlowers;
    const total=rawFlowers===undefined?undefined:Math.min(30,Math.min(6,legacy)+rawFlowers-legacy);
    const masteredLevels=Array.isArray(garden.masteredLevels)
      ?[...new Set(garden.masteredLevels.filter(level=>level>0&&int(level,30)))]
      :total===undefined?undefined:Array.from({length:total},(_,i)=>i+1);
    if(masteredLevels)result.pyramid={masteredLevels,...(rawFlowers===undefined?{}:{flowers:rawFlowers})};
  }
  return validateSchoolGames(result);
}

// Older senders and partial local caches must not erase a school's checkpoint.
export function carrySchoolGames(before,after) {
  if(!before&&!after)return {};
  const player={...before?.player}, incoming=after?.player;
  if(incoming)for(const id of Object.keys(incoming)){
    const old=player[id], next=incoming[id], merged={...old,...next};
    if(old?.bestStars!==undefined||next.bestStars!==undefined)
      merged.bestStars=Math.max(old?.bestStars??0,next.bestStars??0);
    for(const lane of ["levelStars","levelPlays"]){
      if(old?.[lane]||next[lane])merged[lane]=Array.from(
        {length:Math.max(old?.[lane]?.length??0,next[lane]?.length??0)},
        (_,i)=>Math.max(old?.[lane]?.[i]??0,next[lane]?.[i]??0),
      );
    }
    if(id==="adaptivneOpakovanie"&&(old?.adaptive||next.adaptive)){
      const facts={...old?.adaptive};
      for(const [key,newer] of Object.entries(next.adaptive??{})){
        const earlier=facts[key];
        facts[key]=earlier?{correct:Math.max(earlier.correct,newer.correct),wrong:Math.max(earlier.wrong,newer.wrong),
          streak:Math.max(earlier.streak,newer.streak),
          ...(earlier.masteryTarget===3||newer.masteryTarget===3?{masteryTarget:3}:{})}:newer;
      }
      merged.adaptive=facts;
    }
    player[id]=merged;
  }
  const games=validateSchoolGames({
    ...(before?.player||incoming?{player}:{}),
    ...(after?.pyramid||before?.pyramid?{pyramid:after?.pyramid??before.pyramid}:{}),
  });
  return {games};
}
