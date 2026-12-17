import type { GameProgressStore, openCupiLupiGameStore } from "./childGameStore";

export type QuizId="yi"|"obojake";
export type LevelGameId="cudzie"|"slovaYi"|"ratanie";
type GameRecord={bestStars?:number;levelStars?:number[];[field:string]:unknown};
type SchoolGames={player?:Record<string,GameRecord>;pyramid?:unknown};
type Engine=Awaited<ReturnType<typeof openCupiLupiGameStore>>;

export function schoolQuizScore(engine:Engine,id:QuizId):GameProgressStore<number>{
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
