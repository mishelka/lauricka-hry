import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { PreschoolMath } from "cupi-games/PreschoolMath";
import { MiniFlowersGame } from "cupi-games/MiniFlowersGame";
import { PRESCHOOL_MATH_REQUIRED_ROUNDS, PRESCHOOL_MATH_ROUND_SIZE, qualifyMathRound } from "cupi-games/preschoolMathPractice";
import { createPreschoolProgress } from "./childPreschoolProgress";
import { PreschoolLetters } from "cupi-games/PreschoolLetters";
import { PreschoolNumbers } from "cupi-games/PreschoolNumbers";
import { parseLetterProgress, type LetterProgress } from "cupi-games/letterProgress";
import { parseNumberProgress } from "cupi-games/numberProgress";
import { childProgressFor,currentCupiSession } from "./cupi-pages-bridge.js";
import { openCupiLupiGameStore } from "./childGameStore";
import type { CupiSession } from "./convexTransport";
import YiGame from "cupi-school/YiGame.jsx";
import ObojakeGame from "cupi-school/ObojakeGame.jsx";
import CudzieGame from "cupi-school/CudzieGame.jsx";
import {GradeDtnl} from "cupi-games/GradeDtnl";
import VybraneBGame from "cupi-school-words/VybraneBGame.jsx";
import VybraneMGame from "cupi-school-words/VybraneMGame.jsx";
import VybranePGame from "cupi-school-words/VybranePGame.jsx";
import VybraneRGame from "cupi-school-words/VybraneRGame.jsx";
import VybraneSGame from "cupi-school-words/VybraneSGame.jsx";
import VybraneVGame from "cupi-school-words/VybraneVGame.jsx";
import VybraneZGame from "cupi-school-words/VybraneZGame.jsx";
import SlovaYiGame from "cupi-school/SlovaYiGame.jsx";
import AdaptivneOpakovanieGame from "cupi-school-math/AdaptivneOpakovanieGame.jsx";
import Nasobenie5Game from "cupi-school-math/Nasobenie5Game.jsx";
import Delenie5Game from "cupi-school-math/Delenie5Game.jsx";
import {applyAnswer} from "cupi-school-utils/adaptiveRepetition.js";
import {validFact} from "../../../convex/cupilupiRules/familyBackupProgress.mjs";
import RatanieGame from "cupi-school-math/RatanieGame.jsx";
import { GameControlsContext } from "cupi-game-ui/GameControls.jsx";
import WordFillGame from "cupi-game-ui/WordFillGame.jsx";
import { DOPLNOVACKY_DTNL_GROUPS, DOPLNOVACKY_B_GROUPS } from "cupi-school-data/tasks.js";

import { ChildGamePrimaryButton, GameChoices } from "cupi-games/GameChoices";
import { gradeGames, canPlayAtGrade } from "cupi-catalog/gradeGames";
import { setSoundPreferences } from "cupi-sounds";
import { schoolAdaptivePractice, schoolFactPractice, schoolLevelScore, schoolQuizScore, type QuizId, type WordLetter } from "./childSchoolProgress";
import "./childPreview.css";

const schoolQuizzes={yi:YiGame,obojake:ObojakeGame};
const schoolRoutes=[...gradeGames["1"],...gradeGames["2"],...gradeGames["3"]]
  .filter(game=>game.id==="multiply"||game.id==="multiply5"||game.id==="divide5"||game.id==="plus"||game.id==="plus100"||game.id==="yi"||game.id==="obojake"||game.id==="cudzie"||game.id==="slova"||game.id==="words"||game.id==="dtnl"||game.id==="doplnovacky");
const levelGames={cudzie:CudzieGame,slova:SlovaYiGame,dtnl:GradeDtnl};
const selectedWordGames:Record<WordLetter,typeof VybraneBGame>={B:VybraneBGame,M:VybraneMGame,P:VybranePGame,R:VybraneRGame,S:VybraneSGame,V:VybraneVGame,Z:VybraneZGame};
const wordLetters=Object.keys(selectedWordGames) as WordLetter[];
const fillVariants={
  fillDtnl:{route:"/doplnovacky/dtnl",id:"doplnovacky_dtnl",title:"Doplňovačky d, t, n, l",groups:DOPLNOVACKY_DTNL_GROUPS},
  fillB:{route:"/doplnovacky/b",id:"doplnovacky_b",title:"Doplňovačky B",groups:DOPLNOVACKY_B_GROUPS},
} as const;
const fillKeys=Object.keys(fillVariants) as Array<keyof typeof fillVariants>;

const controls={Choices:GameChoices};
const writtenControls={...controls,Primary:ChildGamePrimaryButton};

type Child=Extract<NonNullable<CupiSession>,{role:"child"}>;
type Active=Awaited<ReturnType<typeof openCupiLupiGameStore>>;
type Screen="home"|"letters"|"numbers"|"math"|"garden"|QuizId|"dtnl"|"doplnovacky"|keyof typeof fillVariants|`words${WordLetter}`|"cudzie"|"slova"|"plus"|"plus100"|"multiply5"|"divide5"|"multiply";
type Phase="loading"|"ready"|"saving"|"blocked"|"closed";
const encodeLetters=({upper,lower}:LetterProgress)=>({upper,lower});

function ChildPreview({child,onSignOut}:{child:Child;onSignOut:()=>void}) {
  const [phase,setPhase]=useState<Phase>("loading");
  const [screen,setScreen]=useState<Screen>("home");
  const [attempt,tryAgain]=useState(0);
  const [engine,setEngine]=useState<Active|null>(null);
  const [muted,setMuted]=useState(false);
  const [leavePending,setLeavePending]=useState(false);
  const mounted=useRef(true);
  const profile=JSON.parse(child.profile);
  const who=typeof profile.displayName==="string"?profile.displayName:"Hráč";
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  useEffect(()=>{
    let active=true;
    let opened:Active|undefined;
    const port=childProgressFor(child);
    setPhase("loading");setEngine(null);setScreen("home");
    void openCupiLupiGameStore(port,child.childId,value=>{if(active)setPhase(value);}).then(value=>{
      if(!active){value.close();return;}
      opened=value;setEngine(value);setPhase("ready");
    }).catch(()=>{if(active)setPhase("blocked");});
    return ()=>{active=false;opened?.close();port.close();};
  },[child,attempt]);
  const canPlay=phase==="ready"||phase==="saving";
  async function leave(next:()=>void){
    if(leavePending)return;
    setLeavePending(true);
    try{
      if(engine&&canPlay&&!await engine.flush())return;
      if(mounted.current)next();
    }finally{if(mounted.current)setLeavePending(false);}
  }
  const arithmetic=engine&&canPlay?createPreschoolProgress(engine,{roundSize:PRESCHOOL_MATH_ROUND_SIZE,roundsRequired:PRESCHOOL_MATH_REQUIRED_ROUNDS,qualify:qualifyMathRound}):null;
  const school=screen==="yi"||screen==="obojake"?screen:null;
  const schoolScore=useMemo(()=>engine&&school?schoolQuizScore(engine,school):null,[engine,school]);
  const letter=wordLetters.find(value=>screen==="words"+value&&canPlayAtGrade("/vybrane-"+value.toLowerCase(),profile.grade));
  const level=screen==="dtnl"&&canPlayAtGrade("/doplnovacky-dtnl-zaklady",profile.grade)?screen:
    screen==="cudzie"||screen==="slova"?screen:null;
  const levelScore=useMemo(()=>engine&&(level||letter)?schoolLevelScore(engine,letter?`vybrane${letter}`:
    level==="slova"?"slovaYi":level==="dtnl"?"glass_dtnl_zaklady":"cudzie"):null,[engine,level,letter]);
  const LevelGame=letter?selectedWordGames[letter]:level?levelGames[level]:null;
  const fill=fillKeys.find(variant=>screen===variant&&canPlayAtGrade(fillVariants[variant].route,profile.grade));
  const fillGame=fill?fillVariants[fill]:null;
  const fillScore=useMemo(()=>engine&&fill?schoolLevelScore(engine,fillVariants[fill].id):null,[engine,fill]);

  const range=screen==="plus"&&canPlayAtGrade("/ratanie",profile.grade)?1:
    screen==="plus100"&&canPlayAtGrade("/ratanie-100",profile.grade)?2:null;
  const writtenScore=useMemo(()=>engine&&range?schoolLevelScore(engine,"ratanie",range===1?[0,3]:[3,10]):null,[engine,range]);
  const facts=screen==="multiply5"||screen==="divide5"?screen:null;
  const FactGame=facts==="multiply5"?Nasobenie5Game:facts==="divide5"?Delenie5Game:null;
  const factPractice=useMemo(()=>engine&&facts?schoolFactPractice(engine,facts==="multiply5"?"nasobenie5":"delenie5",
    {accepts:validFact,answer:applyAnswer}):null,[engine,facts]);
  const adaptive=screen==="multiply"&&canPlayAtGrade("/adaptivne-opakovanie",profile.grade);
  const sharedFacts=useMemo(()=>engine&&adaptive?schoolAdaptivePractice(engine,{accepts:validFact,answer:applyAnswer}):null,[engine,adaptive]);
  const SchoolGame=school?schoolQuizzes[school]:null;
  useEffect(()=>{setSoundPreferences({muted});},[muted]);
  const signOut=()=>{if(phase==="blocked"||phase==="loading")onSignOut();else void leave(onSignOut);};
  const gender=profile.gender==="girl"||profile.gender==="boy"?profile.gender:undefined;
  return <main className="cupi-child-preview">
    <header className="cupi-child-preview__bar">
      {screen!=="home"&&<button type="button" disabled={leavePending} onClick={()=>void leave(()=>setScreen(fill?"doplnovacky":"home"))}>{fill?"Späť na doplňovačky":"Späť na hry"}</button>}
      <span>{who}</span>
      <button type="button" onClick={()=>setMuted(v=>!v)}>{muted?"Zapnúť zvuk":"Stíšiť zvuk"}</button>
      <button type="button" disabled={leavePending} onClick={signOut}>Odhlásiť sa</button>
    </header>
    {phase==="loading"&&<p role="status">Načítavam uložený pokrok…</p>}
    {phase==="saving"&&<p role="status">Ukladám pokrok…</p>}
    {phase==="blocked"&&<section><p role="alert">Pokrok sa nepodarilo potvrdiť. Načítaj posledný uložený pokrok pred ďalšou hrou.</p>
      <button type="button" onClick={()=>tryAgain(n=>n+1)}>Načítať znova</button></section>}
    {canPlay&&engine&&screen==="home"&&<section><h1>Čo si dnes zahráme?</h1>
      {profile.grade==="preschool"?<div className="cupi-child-preview__choices">
        <button type="button" onClick={()=>setScreen("numbers")}>Čísielka</button>
        <button type="button" onClick={()=>setScreen("letters")}>Písmenká</button>
        <button type="button" onClick={()=>setScreen("math")}>Plus a mínus</button>
        <button type="button" onClick={()=>setScreen("garden")}>Mini kvietky</button>
      </div>:<div className="cupi-child-preview__choices">
        {schoolRoutes.filter(game=>canPlayAtGrade(game.route,profile.grade)).flatMap(game=>game.id==="words"?
          wordLetters.filter(letter=>canPlayAtGrade("/vybrane-"+letter.toLowerCase(),profile.grade))
            .map(letter=><button type="button" key={"words"+letter} onClick={()=>setScreen(`words${letter}`)}>Vybrané slová po {letter}</button>):
          [<button type="button" key={game.id} onClick={()=>setScreen(game.id as Screen)}>{game.id==="dtnl"?"i/y po d, t, n, l":game.title}</button>])}
        {!schoolRoutes.some(game=>canPlayAtGrade(game.route,profile.grade))&&<p>Hry pre tento ročník ešte nie sú súčasťou skúšky.</p>}
      </div>}
    </section>}
    {canPlay&&engine&&screen==="doplnovacky"&&canPlayAtGrade("/doplnovacky",profile.grade)&&
      <section><h1>Doplňovačky</h1><div className="cupi-child-preview__choices">
        {fillKeys.map(variant=>{
          const {title,groups,id}=fillVariants[variant];
          const complete=schoolLevelScore(engine,id).read(groups.length).filter(stars=>stars===5).length;
          return <button key={variant} type="button" onClick={()=>setScreen(variant)}>{title} <small>{complete} z {groups.length}</small></button>;
        })}
      </div></section>}
    {canPlay&&fillGame&&fillScore&&<section className="cupi-school-quiz cupi-school-level">
      <GameControlsContext.Provider value={controls}>
        <WordFillGame key={fill} title={fillGame.title} levelGroups={fillGame.groups} progressStore={fillScore}/>
      </GameControlsContext.Provider></section>}
    {canPlay&&SchoolGame&&schoolScore&&<section className="cupi-school-quiz"><SchoolGame key={school} progressStore={schoolScore}/></section>}
    {canPlay&&LevelGame&&levelScore&&<section className="cupi-school-quiz cupi-school-level">
      <GameControlsContext.Provider value={controls}><LevelGame key={letter??level} progressStore={levelScore}/></GameControlsContext.Provider>
    </section>}
    {canPlay&&range&&writtenScore&&<section className="cupi-school-quiz cupi-school-level cupi-school-written">
      <GameControlsContext.Provider value={writtenControls}>
        <RatanieGame key={range} gradeRange={range} progressStore={writtenScore}/>
      </GameControlsContext.Provider>
    </section>}
    {canPlay&&FactGame&&factPractice&&<section className="cupi-school-quiz cupi-school-level cupi-school-written cupi-school-facts">
      <GameControlsContext.Provider value={writtenControls}>
        <FactGame key={facts} progressStore={factPractice}/>
      </GameControlsContext.Provider>
    </section>}
    {canPlay&&sharedFacts&&<section className="cupi-school-quiz cupi-school-level cupi-school-written cupi-school-facts cupi-school-adaptive">
      <GameControlsContext.Provider value={writtenControls}>
        <AdaptivneOpakovanieGame progressStore={sharedFacts} onLeave={()=>void leave(()=>setScreen("home"))}/>
      </GameControlsContext.Provider>
    </section>}
    {arithmetic&&screen==="math"&&<PreschoolMath soundEnabled={!muted} persistence={arithmetic.math}/>}
    {arithmetic&&screen==="garden"&&<MiniFlowersGame soundEnabled={!muted} persistence={arithmetic.garden} onGarden={()=>void leave(()=>setScreen("home"))}/>}
    {canPlay&&engine&&screen==="letters"&&<PreschoolLetters soundEnabled={!muted} gender={gender}
      progressStore={engine.store("letters",parseLetterProgress,encodeLetters)}/>}
    {canPlay&&engine&&screen==="numbers"&&<PreschoolNumbers soundEnabled={!muted} gender={gender}
      progressStore={engine.store("numbers",parseNumberProgress,value=>value)}/>}
  </main>;
}

export function mountChildPreview(node:HTMLElement,accountId:string,onSignOut:()=>void){
  const child=currentCupiSession();
  if(child?.role!=="child"||child.id!==accountId)throw new Error("Child scope changed");
  const root=createRoot(node);
  root.render(<ChildPreview child={child} onSignOut={onSignOut}/>);
  return ()=>root.unmount();
}
