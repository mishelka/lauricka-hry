import type { GameProgressStore, openCupiLupiGameStore } from "./childGameStore";

export type QuizId="yi"|"obojake";
type ScoreId=QuizId|"adaptivneOpakovanie";
export type WordLetter="B"|"M"|"P"|"R"|"S"|"V"|"Z";
export type LevelGameId="glass_dtnl_zaklady"|`vybrane${WordLetter}`|"doplnovacky_dtnl"|"doplnovacky_b"|"cudzie"|"slovaYi"|"ratanie"|"nasobenie5"|"delenie5";
type GameRecord={bestStars?:number;levelStars?:number[];[field:string]:unknown};
type SchoolGames={player?:Record<string,GameRecord>;pyramid?:unknown};
type Engine=Awaited<ReturnType<typeof openCupiLupiGameStore>>;

export function schoolQuizScore(engine:Engine,id:ScoreId):GameProgressStore<number>{
  const games=engine.store<SchoolGames>("games",value=>(value as SchoolGames|undefined)??{},value=>value);
  return {
    read:()=>games.read().player?.[id]?.bestStars??0,
    write(stars){
      if(!Number.isInteger(stars)||stars<0||stars>5)return;
      const current=games.read(), previous=current.player?.[id];
      if(stars<=(previous?.bestStars??0))return;
      games.write({...current,player:{...current.player,[id]:{...previous,bestStars:stars}}});
    },
  };
}

export function schoolLevelScore(engine:Engine,id:LevelGameId,bounds?:readonly [number,number]){
  const games=engine.store<SchoolGames>("games",value=>(value as SchoolGames|undefined)??{},value=>value);
  const levels=(record:GameRecord|undefined,count:number)=>{
    const padded=Array.from({length:count},(_,index)=>record?.levelStars?.[index]??0);
    if(id==="ratanie"&&!record?.levelStars?.some(score=>score>0)&&record?.bestStars&&count>0)
      padded[0]=record.bestStars;
    return padded;
  };
  return {
    read:(count:number)=>levels(games.read().player?.[id],count),
    improve(index:number,stars:number,count:number){
      const current=games.read(),previous=current.player?.[id];
      const available=levels(previous,count);
      if(!Number.isInteger(index)||index<0||index>=count||(bounds&&(index<bounds[0]||index>=bounds[1]))||!Number.isInteger(stars)||stars>5||stars<=available[index])
        return available;
      available[index]=stars;
      const archived=previous?.levelStars?.slice(count)??[];
      games.write({...current,player:{...current.player,[id]:{...previous,
        bestStars:Math.max(previous?.bestStars??0,stars),levelStars:[...available,...archived]}}});
      return available;
    },
  };
}


type FactStat={correct:number;wrong:number;streak:number;masteryTarget?:3};
type Adaptive=Record<string,FactStat>;

type FactRules={
  accepts:(factId:string)=>boolean;
  answer:(progress:Adaptive,factId:string,firstTry:boolean)=>Adaptive;
};

export function schoolAdaptivePractice(engine:Engine,rules:FactRules){
  const games=engine.store<SchoolGames>("games",value=>(value as SchoolGames|undefined)??{},value=>value);
  const stars=schoolQuizScore(engine,"adaptivneOpakovanie");
  return {
    read:()=>(games.read().player?.adaptivneOpakovanie?.adaptive??{}) as Adaptive,
    best:stars.read,
    improve:stars.write,
    record(factId:string,firstTry:boolean){
      const current=games.read(),existing=current.player?.adaptivneOpakovanie;
      const previous=(existing?.adaptive??{}) as Adaptive;
      if(!rules.accepts(factId))return previous;
      const adaptive=rules.answer(previous,factId,firstTry);
      const scored=adaptive[factId];
      const next={...scored};
      for(const key of ["correct","wrong","streak"] as const)next[key]=Math.min(next[key],1_000_000);
      const kept={...adaptive,[factId]:next};
      games.write({...current,player:{...current.player,adaptivneOpakovanie:{...existing,adaptive:kept}}});
      return kept;
    },
  };
}

export function schoolFactPractice(engine:Engine,id:"nasobenie5"|"delenie5",rules:FactRules){
  const scores=schoolLevelScore(engine,id);
  const adaptive=schoolAdaptivePractice(engine,rules);
  return {...scores,record(factId:string,firstTry:boolean){
    // Zero is in the authored rounds, not in the shared 1–10 fact table.
    // The round counts it normally; it must not invalidate the entire save.
    const operation=id==="nasobenie5"?"multiply-":"divide-";
    if(factId.startsWith(operation))adaptive.record(factId,firstTry);
  }};
}
