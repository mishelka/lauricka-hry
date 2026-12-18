import {useEffect,useMemo,useRef,useState,type ComponentType} from "react";
import OriginalYi from "../../../games/slovencina/YiGame.jsx";
import OriginalObojake from "../../../games/slovencina/ObojakeGame.jsx";
import WordsB from "../../../games/vybraneSlova/VybraneBGame.jsx";
import WordsM from "../../../games/vybraneSlova/VybraneMGame.jsx";
import WordsP from "../../../games/vybraneSlova/VybranePGame.jsx";
import WordsR from "../../../games/vybraneSlova/VybraneRGame.jsx";
import WordsS from "../../../games/vybraneSlova/VybraneSGame.jsx";
import WordsV from "../../../games/vybraneSlova/VybraneVGame.jsx";
import WordsZ from "../../../games/vybraneSlova/VybraneZGame.jsx";
import {openCupiLupiGameStore,type GameProgressStore} from "../childGameStore";
import {schoolLevelScore,schoolQuizScore,type QuizId,type WordLetter} from "../childSchoolProgress";
import {createPreschoolProgress} from "../childPreschoolProgress";
import {PRESCHOOL_MATH_REQUIRED_ROUNDS,PRESCHOOL_MATH_ROUND_SIZE,qualifyMathRound} from "./preschoolMathPractice";
import {PreschoolMath} from "./PreschoolMath";
import {PreschoolNumbers} from "./PreschoolNumbers";
import {parseNumberProgress} from "./numberProgress";
import type {CupiSession} from "../convexTransport";
import type {NativeAuth} from "./nativeAuth";

type Child=Extract<NonNullable<CupiSession>,{role:"child"}>;
type Engine=Awaited<ReturnType<typeof openCupiLupiGameStore>>;
type Phase="loading"|"ready"|"saving"|"blocked";
type GameId=QuizId|"preschoolMath"|"numbers"|{words:WordLetter};
type LevelScore=ReturnType<typeof schoolLevelScore>;
const wordLetters=["B","M","P","R","S","V","Z"] as const;
const wordGames={B:WordsB,M:WordsM,P:WordsP,R:WordsR,S:WordsS,V:WordsV,Z:WordsZ} as Record<WordLetter,ComponentType<{progressStore:LevelScore}>>;
const gameOrder=["yi","obojake"] as const;
const gameLabels={yi:"Mäkké či tvrdé?",obojake:"Mäkké, tvrdé, obojaké"};
// Vite's precisely matched overlay replaces legacy reads/writes before these
// modules can enter the native build. No fallback is allowed in this path.
const games={yi:OriginalYi,obojake:OriginalObojake} as Record<QuizId,ComponentType<{progressStore:GameProgressStore<number>}>>;
export function NativeSchoolGames({api,account,onLogout}:{api:NativeAuth;account:Child;onLogout:()=>Promise<void>}){
  const [engine,setEngine]=useState<Engine|null>(null),[phase,setPhase]=useState<Phase>("loading");
  const [game,setGame]=useState<GameId|null>(null),[working,setWorking]=useState(false),[again,retry]=useState(0);
  const leaving=useRef(false);
  let profile:{displayName?:string;name?:string;grade?:string;gender?:"girl"|"boy"|"unspecified"}={};
  try{profile=JSON.parse(account.profile)??{};}catch{/* Unrecognized profile has no school games. */}
  const grade=String(profile.grade??"");
  const eligible=/^[23]$/.test(grade);
  useEffect(()=>{
    let live=true;let owned:Engine|undefined;const port=api.childProgressPort(account);
    setEngine(null);setPhase("loading");setGame(null);
    void openCupiLupiGameStore(port,account.childId,value=>{if(live&&value!=="closed")setPhase(value);}).then(result=>{
      if(!live){result.close();return;}
      owned=result;setEngine(result);setPhase("ready");
    }).catch(()=>{if(live)setPhase("blocked");});
    return()=>{live=false;owned?.close();port.close();};
  },[api,account,again]);
  const quiz=game==="yi"||game==="obojake"?game:null;
  const Game=quiz?games[quiz]:null;
  const word=grade==="3"&&game&&typeof game==="object"?game.words:null;
  const WordGame=word?wordGames[word]:null;
  const wordStore=useMemo(()=>engine&&word?schoolLevelScore(engine,("vybrane"+word) as `vybrane${WordLetter}`):null,[engine,word]);
  const store=useMemo(()=>engine&&quiz?schoolQuizScore(engine,quiz):null,[engine,quiz]);
  const math=useMemo(()=>engine&&game==="preschoolMath"?createPreschoolProgress(engine,
    {roundSize:PRESCHOOL_MATH_ROUND_SIZE,roundsRequired:PRESCHOOL_MATH_REQUIRED_ROUNDS,qualify:qualifyMathRound}).math:null,[engine,game]);
  const numbers=useMemo(()=>engine&&game==="numbers"?engine.store("numbers",parseNumberProgress,value=>value):null,[engine,game]);
  async function leave(next:()=>void|Promise<void>){
    if(leaving.current)return;
    leaving.current=true;setWorking(true);
    try{
      if(engine&&(phase==="ready"||phase==="saving")&&!await engine.flush())return;
      await next();
    }finally{leaving.current=false;setWorking(false);}
  }
  return <section className="native-school">
    <h2>{profile.displayName??profile.name??"Detský profil"}</h2>
    {phase==="loading"&&<p role="status">Načítavam tvoj pokrok…</p>}
    {phase==="saving"&&<p role="status">Ukladám výsledok…</p>}
    {phase==="blocked"&&<><p role="alert">Posledný výsledok sa nepodarilo potvrdiť. Skús pokrok načítať znova.</p>
      <button type="button" onClick={()=>retry(i=>i+1)}>Načítať pokrok znova</button></>}
    {phase!=="loading"&&phase!=="blocked"&&((Game&&store)||(WordGame&&wordStore)||math||numbers?
      <div className="native-school-game">
        <button type="button" className="quiet" disabled={working} onClick={()=>void leave(()=>setGame(null))}>Späť na hry</button>
        {Game&&store?<Game key={quiz} progressStore={store}/>:WordGame&&wordStore?<div className="native-selected-words"><WordGame key={word} progressStore={wordStore}/></div>:math?<PreschoolMath persistence={math}/>:numbers&&<PreschoolNumbers progressStore={numbers} gender={profile.gender}/>}
      </div>:
      <><p role="status">Pokrok je načítaný.</p>
        <div className="native-school-list">
          {grade==="preschool"&&<button type="button" disabled={working} onClick={()=>setGame("preschoolMath")}>Plus a mínus</button>}
          {grade==="preschool"&&<button type="button" disabled={working} onClick={()=>setGame("numbers")}>Čísielka</button>}
          {grade==="3"&&wordLetters.map(letter=><button type="button" key={letter} disabled={working} onClick={()=>setGame({words:letter})}>Vybrané slová po {letter}</button>)}
          {(eligible?gameOrder:[]).map(id=>
          <button key={id} type="button" disabled={working} onClick={()=>setGame(id)}>{gameLabels[id]}</button>)}</div>
        {!eligible&&grade!=="preschool"&&<p>Hry pre tento ročník sa do tejto zostavy ešte pripájajú.</p>}
      </>)}
    <button className="quiet" disabled={working} type="button" onClick={()=>void leave(onLogout)}>Odhlásiť sa</button>
  </section>;
}
