import type { GameProgressStore, openCupiLupiGameStore } from "./childGameStore";

export type QuizId="yi"|"obojake";
type GameRecord={bestStars?:number;[field:string]:unknown};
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
