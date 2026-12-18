import {resolve} from "node:path";

// Vite module IDs use slashes even on Windows, unlike node:path.resolve.
export const modulePath=id=>id.split("?")[0].replaceAll("\\","/");
const normalizeSource=code=>code.replace(/\r\n/g,"\n");
const swap=(value,from,to)=>{
  if(value.split(from).length!==2)throw new Error("Unrecognized game integration source");
  return value.replace(from,to);
};
export function sealPreschoolSources(sourceRoot,code,id) {
  code=normalizeSource(code);
  const fromGame=name=>modulePath(id)===modulePath(resolve(sourceRoot,"src/games",name));
  if(fromGame("GradeDtnl.tsx")){
    code=swap(code,"function GradeDtnl()","function GradeDtnl({progressStore})");
    return swap(code,"<WordFillGame title=","<WordFillGame progressStore={progressStore} title=");
  }
  if(fromGame("PreschoolMath.tsx")) {
    code=swap(code,'import {\n  PRESCHOOL_MATH_ROUND_SIZE as ROUND_SIZE, readPreschoolMathStage, recordPreschoolMathRound,\n} from "./preschoolMathProgress";',
      'import {PRESCHOOL_MATH_ROUND_SIZE as ROUND_SIZE} from "./preschoolMathPractice";');
    code=swap(code,'import { readPreschoolArithmeticEvidence, recordPreschoolArithmeticAnswer } from "./preschoolArithmeticProgress";',"");
    code=code.replace(/^(\s*)learningSounds\./gm,"$1soundEnabled && learningSounds.");
    return swap(code,"export function PreschoolMath() {",
      'export function PreschoolMath({persistence,soundEnabled}) {\n'+
      'if(!persistence)throw new Error("Verified math store required");\n'+
      'const {readPreschoolMathStage,recordPreschoolMathRound,readPreschoolArithmeticEvidence,recordPreschoolArithmeticAnswer}=persistence;\n');
  }
  if(fromGame("MiniFlowersGame.tsx")) {
    code=swap(code,'  completeMiniFlowerStep, miniFlowerChain, miniFlowerMature, miniFlowerStage, nextMiniFlowerRound,\n  plantMiniFlower, readMiniFlowerProgress,\n',
      '  miniFlowerChain, miniFlowerMature, miniFlowerStage,\n');
    code=code.replace(/^(\s*)learningSounds\./gm,"$1soundEnabled && learningSounds.");
    code=swap(code,'<MiniFlowerDetail id={id} autoPlay ','<MiniFlowerDetail id={id} autoPlay={soundEnabled} ');
    return swap(code,'export function MiniFlowersGame({ onGarden }: { onGarden?: () => void } = {}) {',
      'export function MiniFlowersGame({onGarden,persistence,soundEnabled}) {\n'+
      'if(!persistence)throw new Error("Verified garden store required");\n'+
      'const {completeMiniFlowerStep,nextMiniFlowerRound,plantMiniFlower,readMiniFlowerProgress}=persistence;\n');
  }
  if(fromGame("MiniFlowerNarration.tsx")) {
    code=swap(code,'import { readProfileSettings } from "../features/prototype/profilePreferences";',"");
    return swap(code,'    if (!manual && readProfileSettings().muted) return;','    if (!manual && !autoPlay) return;');
  }
  if(fromGame("miniFlowersProgress.ts")) {
    const first=code.indexOf("const initial:");
    const second=code.indexOf("export function miniFlowerRoundsComplete(");
    const third=code.indexOf("export function plantMiniFlower(");
    if(first<0||second<=first||third<=second)throw new Error("Unrecognized garden persistence module");
    return (code.slice(0,first)+code.slice(second,third))
      .replace(/^import .*familyProgressScope\.js.*;\s*$/m,"")
      .replace(/^import .*gameStorage\.js.*;\s*$/m,"")
      .replace(/^const storage = .*;\s*$/m,"");
  }
}

export function sealSchoolSources(sourceRoot,code,id) {
  code=normalizeSource(code);
  const is=file=>modulePath(id)===modulePath(resolve(sourceRoot,"react/src",file));
  for(const [file,game] of [["YiGame","yi"],["ObojakeGame","obojake"]]){
    if(!is("games/slovencina/"+file+".jsx"))continue;
    code=swap(code,"import { getBestStars, updateBestStars } from '../../utils/player';","");
    code=swap(code,"import { useState } from 'react';","import { useCallback, useState } from 'react';");
    code=swap(code,`function ${file}() {`,`function ${file}({progressStore}) {`);
    code=swap(code,`  const [bestStars, setBestStars] = useState(() => getBestStars('${game}'));`,
      "  if(!progressStore)throw new Error('Verified quiz store required');\n"+
      "  const [bestStars,setBestStars]=useState(()=>progressStore.read());\n"+
      "  const saveResult=useCallback(stars=>{progressStore.write(stars);setBestStars(current=>Math.max(current,stars));},[progressStore]);");
    return swap(code,`onResult={stars => setBestStars(updateBestStars('${game}', stars))}`,"onResult={saveResult}");
  }
  for(const letter of ["B","M","P","R","S","V","Z"]){
    const game="vybrane"+letter,file="Vybrane"+letter+"Game";
    if(!is("games/vybraneSlova/"+file+".jsx"))continue;
    const strip=(start,end)=>{
      const a=code.indexOf(start),b=code.indexOf(end,a+start.length);
      if(a<0||b<=a)throw new Error("Unrecognized vybrané slová game section");
      code=code.slice(0,a)+code.slice(b);
    };
    for(const line of [
      "import { getLevelStars, updateLevelBestStars } from '../../utils/player';",
      "import useDevUnlock from '../../utils/useDevUnlock';",
      "import BlockOutGame from '../odmeny/BlockOutGame';",
      "import { isBlockOutLevelImplemented } from '../odmeny/blockOutLevels';",
      "import { TopActionsContext } from '../../App';",
      "  const { setRightAction } = useContext(TopActionsContext);",
      `  useDevUnlock({ gameId: '${game}', levelCount: groups.length, onUnlock: setLevelStars });`,
      "  const [playingRewardLevel, setPlayingRewardLevel] = useState(null);",
    ])code=swap(code,line+"\n","");
    for(const pattern of [/^\s*const isRewardImplemented = .*;\n/gm,/^[ \t]*const rewardLevelIndex = .*;\n/gm]){
      code=code.replace(pattern,"");
    }
    if(letter==="M")code=code.replace(/^const REWARD_LEVEL_OFFSET = .*\n/m,"");
    if(letter==="P")code=swap(code,'import { getVybranePBlockOutIndex } from "./vybranePRewards.js";\n',"");
    code=swap(code,"useContext, useEffect,","useEffect,");
    code=swap(code,"LevelsMenuIcon, GameIcon, HelpIcon","LevelsMenuIcon, HelpIcon");
    code=swap(code,`function ${file}()`,`function ${file}({progressStore})`);
    code=swap(code,`  const [levelStars, setLevelStars] = useState(() => getLevelStars('${game}', groups.length));`,
      "  if(!progressStore)throw new Error('Verified vybrané slová store required');\n  const [levelStars,setLevelStars]=useState(()=>progressStore.read(groups.length));");
    strip("  useEffect(() => {","  const [order, setOrder]");
    strip("  if (playingRewardLevel !== null) {","  if (selectedLevel === null) {");
    strip("                {best === MAX_STARS && (","              </div>\n            );");
    strip("            {stars === 5 && (","          </div>\n          <div className=\"result-actions-nav\">");
    code=swap(code,"        {showRules && renderRulesPanel()}",
      `        <button type="button" className="btn-secondary" aria-expanded={showRules} onClick={()=>setShowRules(prev=>!prev)}><HelpIcon size={20}/> Prehľad vybraných slov po ${letter}</button>\n        {showRules && renderRulesPanel()}`);
    const reviewedWrite=`updateLevelBestStars('${game}', selectedLevel, best, groups.length`;
    const withPlayMetadata=reviewedWrite+", { playedStars: stars })";
    if(code.includes(withPlayMetadata))code=swap(code,withPlayMetadata,reviewedWrite+")");
    code=swap(code,`updateLevelBestStars('${game}', selectedLevel, best, groups.length)`,
      "progressStore.improve(selectedLevel,best,groups.length)");
    code=swap(code,"  const fireworksRef = useRef(null);",
      "  const fireworksRef = useRef(null);\n  const nextTimer=useRef(null);\n"+
      "  const clearNext=()=>clearTimeout(nextTimer.current);\n  useEffect(()=>clearNext,[]);\n"+
      "  const exitLevel=()=>{clearNext();setSelectedLevel(null);};");
    code=swap(code,"  function startLevel(level) {\n    if (!isLevelUnlocked(level)) return;",
      "  function startLevel(level) {\n    if (!isLevelUnlocked(level)) return;\n    clearNext();");
    code=swap(code,"      setTimeout(() => {","      nextTimer.current=setTimeout(() => {");
    if(/BlockOutGame|useDevUnlock|setPlayingRewardLevel|TopActionsContext|isRewardImplemented/.test(code))throw new Error("Unscoped reward code in "+game);
    return code.replaceAll("() => setSelectedLevel(null)","exitLevel")
      .replace("ďalšej úrovne a odmeny","ďalšej úrovne")
      .replace("Odomkla sa ti odmena Block Out a ďalší level.","Odomkol sa ti ďalší level.")
      .replace("do ďalšieho levelu a odmenu","do ďalšieho levelu");
  }
  if(is("games/slovencina/CudzieGame.jsx")){
    code=swap(code,"function CudzieGame()","function CudzieGame({progressStore})");
    return swap(code,"<WordFillGame title=","<WordFillGame progressStore={progressStore} title=");
  }
  if(is("atomic/WordFillGame.jsx")||is("games/slovencina/SlovaYiGame.jsx")){
    const fill=is("atomic/WordFillGame.jsx");
    code=code.replace(/^import .* from ['"].*utils\/(?:player|useDevUnlock)['"];\s*$/gm,"");
    if(code.includes('from "../utils/player')||code.includes("import useDevUnlock"))throw new Error("Unscoped level progress");
    if(fill){
      code=swap(code,"GameToolbar, GameStatus, GameLayoutContext","GameToolbar, GameStatus");
      code=swap(code,"useContext, useMemo","useMemo");
      code=swap(code,"{ title, gameId, levelGroups, sourceWords, blankFilter }","{ title, levelGroups, sourceWords, blankFilter, progressStore }");
      code=swap(code,"  const layout = useContext(GameLayoutContext);\n  const paged = Boolean(layout.statusSlot?.closest('[data-game-route]'));","  const paged = true;");
      code=swap(code,"  const [submitted, setSubmitted] = useState(false);","  const [submitted,setSubmitted]=useState(false);\n  const [resultStars,setResultStars]=useState(0);");
      code=swap(code,"    const stars = getStarCount(mistakesCount);","    const stars=getStarCount(mistakesCount);\n    setResultStars(stars);");
      code=swap(code,"const currentStars = submitted ? getStarCount(wrongWords.size) : 0;","const currentStars=submitted?resultStars:0;");

    }else{
      code=swap(code,"useMemo, useRef, useState","useEffect, useMemo, useRef, useState");
      code=swap(code,"function SlovaYiGame()","function SlovaYiGame({progressStore})");
      code=swap(code,"  const fireworksRef = useRef(null);",
        "  const fireworksRef = useRef(null);\n  const nextTimer=useRef(null);\n"+
        "  const clearNext=()=>clearTimeout(nextTimer.current);\n  useEffect(()=>clearNext,[]);\n"+
        "  const exitLevel=()=>{clearNext();setSelectedLevel(null);};");
      code=swap(code,"  function startLevel(level) {","  function startLevel(level) {\n    clearNext();");
      code=swap(code,"      setTimeout(() => {","      nextTimer.current=setTimeout(() => {");
      code=code.replaceAll("() => setSelectedLevel(null)","exitLevel");
    }
    const key=fill?"gameId":"'slovaYi'";
    code=swap(code,`  const [levelStars, setLevelStars] = useState(() => getLevelStars(${key}, groups.length));\n  useDevUnlock({ ${fill?"gameId":"gameId: 'slovaYi'"}, levelCount: groups.length, onUnlock: setLevelStars });`,
      "  if(!progressStore)throw new Error('Verified level store required');\n  const [levelStars,setLevelStars]=useState(()=>progressStore.read(groups.length));");
    return swap(code,`updateLevelBestStars(${key}, selectedLevel, best, groups.length)`,
      "progressStore.improve(selectedLevel,best,groups.length)");
  }
  if(is("games/matematika/RatanieGame.jsx")){
    code=swap(code,"import { getBestStars, getLevelStars, updateLevelBestStars } from '../../utils/player';","");
    code=swap(code,"import useDevUnlock from '../../utils/useDevUnlock';","");
    code=swap(code,"useRef, useState","useEffect, useRef, useState");
    code=swap(code,"function RatanieGame({ gradeRange } = {})","function RatanieGame({ gradeRange,progressStore })");
    const from=code.indexOf("  const [levelStars, setLevelStars] = useState");
    const to=code.indexOf("  const [selectedLevel, setSelectedLevel]",from);
    if(from<0||to<=from)throw new Error("Unrecognized written score setup");
    code=code.slice(0,from)+
      "  if(!progressStore||(gradeRange!==1&&gradeRange!==2))throw new Error('Verified written game range and store required');\n"+
      "  const [levelStars,setLevelStars]=useState(()=>progressStore.read(LEVELS.length));\n"+code.slice(to);
    code=swap(code,"  const fireworksRef = useRef(null);",
      "  const fireworksRef=useRef(null);\n  const nextTimer=useRef(null);\n"+
      "  const clearNext=()=>clearTimeout(nextTimer.current);\n  useEffect(()=>clearNext,[]);\n"+
      "  const exitLevel=()=>{clearNext();setSelectedLevel(null);};");
    code=swap(code,"  function startLevel(level) {","  function startLevel(level) {\n    clearNext();");
    code=swap(code,"      setTimeout(nextQuestion, 1200);","      nextTimer.current=setTimeout(nextQuestion,1200);");
    code=swap(code,"updateLevelBestStars('ratanie', selectedLevel, best, LEVELS.length)",
      "progressStore.improve(selectedLevel,best,LEVELS.length)");
    code=swap(code,'<div className="vertical-math">','<div className="vertical-math" data-digits={digitCount}>');
    code=swap(code,'                        onClick={() => !locked && setActiveDigit(i)}',
      '                        aria-label={`Číslica ${i+1}`} aria-pressed={activeDigit===i} disabled={locked}\n                        onClick={() => !locked && setActiveDigit(i)}');
    return code.replaceAll("() => setSelectedLevel(null)","exitLevel");
  }
  if(is("atomic/IyChoiceButtons.jsx"))return swap(code,
    "<div className={className}>",
    '<div className={className} role="group" aria-label="Možnosti odpovede">');
  if(is("atomic/NumericKeypad.jsx"))return swap(code,
    "input, textarea, select, [contenteditable=", ".cupi-child-preview__bar, input, textarea, select, [contenteditable=");
  for(const [file,key,topic,op] of [
    ["Nasobenie5Game","nasobenie5","násobenia","multiply"],
    ["Delenie5Game","delenie5","delenia","divide"],
  ]){
    if(!is("games/matematika/"+file+".jsx"))continue;
    for(const importLine of [
      "import { getLevelStars, recordNasobilkaAnswer, updateLevelBestStars } from '../../utils/player';",
      "import useDevUnlock from '../../utils/useDevUnlock';",
      "import BlockOutGame from '../odmeny/BlockOutGame';",
      "import { isBlockOutLevelImplemented } from '../odmeny/blockOutLevels';",
      "import { TopActionsContext } from '../../App';",
    ])code=swap(code,importLine,"");
    code=swap(code,"useContext, useEffect","useEffect");
    code=swap(code,`function ${file}() {`,`function ${file}({progressStore}) {`);
    code=swap(code,"  const { setRightAction } = useContext(TopActionsContext);",
      "  if(!progressStore)throw new Error('Verified fact and level store required');");
    code=swap(code,`useState(() => getLevelStars('${key}', groups.length))`,"useState(()=>progressStore.read(groups.length))");
    code=swap(code,`  useDevUnlock({ gameId: '${key}', levelCount: groups.length, onUnlock: setLevelStars });`,"");
    const start=code.indexOf("  const [playingRewardLevel, setPlayingRewardLevel]");
    const end=code.indexOf("  const [examples, setExamples]",start);
    if(start<0||end<=start)throw new Error("Unrecognized reward-linked UI");
    code=code.slice(0,start)+"  const [showRules,setShowRules]=useState(false);\n"+code.slice(end);
    const rewardStart=code.indexOf("  if (playingRewardLevel !== null)");
    const rewardEnd=code.indexOf("  const levelDone =",rewardStart);
    if(rewardStart<0||rewardEnd<=rewardStart)throw new Error("Unrecognized reward-linked route");
    code=code.slice(0,rewardStart)+code.slice(rewardEnd);
    code=swap(code,"    const isRewardImplemented = selectedLevel !== null && isBlockOutLevelImplemented(selectedLevel);","");
    const playStart=code.indexOf("            {stars === 5 && (");
    const playEnd=code.indexOf("          </div>",playStart);
    if(playStart<0||playEnd<=playStart)throw new Error("Unrecognized reward-linked action");
    code=code.slice(0,playStart)+code.slice(playEnd);
    code=swap(code,"Odomkla sa ti odmena Block Out a ďalší level.","Odomkla sa ti ďalšia úroveň.");
    code=swap(code,"do ďalšieho levelu a odmenu","do ďalšej úrovne");
    const title=op==="multiply"?"Násobenie do 5":"Delenie do 5";
    code=swap(code,`<GameToolbar title="${title}" />`,
      `<GameToolbar title="${title}" actions={<button type="button" aria-expanded={showRules} onClick={()=>setShowRules(value=>!value)}>Pravidlá ${topic}</button>} />`);
    code=swap(code,`updateLevelBestStars('${key}', selectedLevel, best, groups.length)`,"progressStore.improve(selectedLevel,best,groups.length)");
    code=swap(code,`recordNasobilkaAnswer(getMathFactId('${op}', current.a, current.b), true)`,
      `if(isFirstAttempt)progressStore.record(getMathFactId('${op}',current.a,current.b),true)`);
    code=swap(code,`recordNasobilkaAnswer(getMathFactId('${op}', current.a, current.b), false)`,
      `progressStore.record(getMathFactId('${op}',current.a,current.b),false)`);
    code=swap(code,"  const fireworksRef = useRef(null);",
      "  const fireworksRef=useRef(null);\n  const nextTimer=useRef(null);\n"+
      "  const clearNext=()=>clearTimeout(nextTimer.current);\n  useEffect(()=>clearNext,[]);\n"+
      "  const exitLevel=()=>{clearNext();setSelectedLevel(null);};");
    code=swap(code,"  function startLevel(level) {","  function startLevel(level) {\n    clearNext();");
    code=swap(code,"    if (status === 'correct' || resultVisible || !current) return;",
      "    if(status!=='idle'||resultVisible||!current)return;");
    code=swap(code,"            disabled={status === 'correct'}","            disabled={status !== 'idle'}");
    return code.replaceAll("() => setSelectedLevel(null)","exitLevel").replaceAll("setTimeout(() => {","nextTimer.current=setTimeout(() => {");
  }
  if(is("games/matematika/AdaptivneOpakovanieGame.jsx")){
    for(const line of [
      "import { GamePrimaryAction } from '../../atomic/GameControls';",
      "import { useNavigate } from 'react-router-dom';",
      "import { HelpIcon, SmileyIcon } from '../../atomic/Icons';",
      "import PlayerProfileModal from '../../atomic/PlayerProfileModal';",
      "import { TopActionsContext } from '../../App';",
      `import {
  getAdaptiveProgress,
  getBestStars,
  recordNasobilkaAnswer,
  resetAdaptiveProgress,
  updateBestStars
} from '../../utils/player';`
    ])code=swap(code,line,"");
    code=swap(code,"useContext, useEffect","useEffect");
    code=swap(code,"countMastered, NASOBILKA_PROGRESS_ID as GAME_ID, pickAdaptiveRound","countMastered, pickAdaptiveRound");
    code=swap(code,`function AdaptivneOpakovanieGame() {
  const { setRightAction } = useContext(TopActionsContext);
  const navigate = useNavigate();`,`function AdaptivneOpakovanieGame({progressStore,onLeave}) {
  if(!progressStore)throw new Error("Verified adaptive progress is required");`);
    code=code.replaceAll("getAdaptiveProgress(GAME_ID)","progressStore.read()");
    code=swap(code,`  const [pendingRewards, setPendingRewards] = useState([]);
  const [pendingNext, setPendingNext] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const fireworksRef = useRef(null);`,
      "  const fireworksRef=useRef(null);\n  const nextTimer=useRef(null);\n"+
      "  const clearNext=()=>clearTimeout(nextTimer.current);\n  useEffect(()=>clearNext,[]);");
    const remove=(start,end,replacement="")=>{
      const a=code.indexOf(start),b=code.indexOf(end,a+1);
      if(a<0||b<=a)throw new Error("Unrecognized adaptive game UI");
      code=code.slice(0,a)+replacement+code.slice(b);
    };
    remove("  useEffect(() => {\n    setRightAction(","  function startRound");
    code=swap(code,"  function startRound(nextProgress = progress) {",
      "  function startRound(nextProgress = progressStore.read()) {\n    clearNext();");
    code=code.replaceAll("    setPendingRewards([]);\n    setPendingNext(null);","");
    remove("  function startOver()","  function finishRound",
      "  function recordAnswer(firstTry){setProgress(progressStore.record(current.id,firstTry));}\n");
    code=swap(code,"updateBestStars(GAME_ID, stars);","progressStore.improve(stars);");
    remove("      let earnedRewards = [];","    setStatus('wrong');",
      "      if(isFirstAttempt){setHit(previous=>previous+1);recordAnswer(true);}\n"+
      "      triggerFireworks(fireworksRef.current);\n      nextTimer.current=setTimeout(()=>nextQuestion(index+1,miss),1200);\n      return;\n    }\n\n");
    code=swap(code,"    setTimeout(() => {","    nextTimer.current=setTimeout(() => {");
    remove("  useEffect(() => {\n    if (pendingRewards","  if ((resultVisible");
    code=swap(code,"roundStars ?? getBestStars(GAME_ID)","roundStars ?? progressStore.best()");
    code=code.replaceAll("{profileModal}","")
      .replaceAll('          <div className="result-actions-icons">{nasobilkaButton}</div>',"")
      .replaceAll("onClick={() => navigate('/')}","onClick={onLeave}");
    code=swap(code,". Môžeš začať odznova a precvičiť si ich znovu.\n          Získané smajlíky ti ostanú v zbierke.",".");
    code=swap(code,'            <button className="btn-secondary" onClick={startOver}>Začať odznova</button>',"");
    remove("      {pendingRewards.length > 0 && (","      <GameToolbar title=");
    code=swap(code,'<GameToolbar title="Adaptívne rátanie" />',
      '<GameToolbar title="Krát a deleno" actions={<button type="button" aria-expanded={showRules} onClick={()=>setShowRules(value=>!value)}>Pravidlá</button>} />');
    code=swap(code,"ADAPTIVNE_OPAKOVANIE_RULES.map","ADAPTIVNE_OPAKOVANIE_RULES.slice(0,-1).map");
    return swap(code,"disabled={status === 'correct' || pendingRewards.length > 0 || showProfileModal}",
      "disabled={status!=='idle'} keyboardEnabled={!showRules}");
  }
  if(is("atomic/GameLayout.jsx")){
    // Only the child fixture's inline controls, never the legacy profile/router bootstrap.
    return `import React from 'react';
export function GameToolbar({title,onRestart,onBack,actions}){
  return <div className="cupi-school-toolbar">{title&&<h1>{title}</h1>}{actions}{title&&onBack&&<button type="button" onClick={onBack}>Späť na úrovne</button>}
    {title&&onRestart&&<button type="button" onClick={onRestart} aria-label="Reštartovať hru">↻</button>}</div>;
}
export function GameStatus({children,variant}){return <section className={["written","math"].includes(variant)?"game-status game-status-"+variant:undefined} aria-label="Stav hry">{children}</section>;}`;
  }
}

export function sealLearningSounds(sourceRoot,code,id) {
  if(modulePath(id)!==modulePath(resolve(sourceRoot,"react/src/utils/learningSounds.js")))return;
  code=normalizeSource(code);
  code=swap(code,"import { writeGameStorage } from './gameStorage.js';","");
  code=swap(code,`function readPreferences() {
  try { return normalize(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch { return normalize(null); }
}`,"");
  code=swap(code,"let preferences = readPreferences();","let preferences = normalize(null);");
  code=swap(code,"  try { writeGameStorage(STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Keep the setting for this session. */ }","");
  code=swap(code,`if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    preferences = readPreferences();
    applyMute();
  });
}`,"");
  if(code.includes("localStorage")||code.includes("writeGameStorage"))throw new Error("Unexpected shared sound state");
  return code;
}
