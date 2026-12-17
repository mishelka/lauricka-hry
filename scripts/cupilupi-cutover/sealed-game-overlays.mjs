import {resolve} from "node:path";
const swap=(value,from,to)=>{
  if(value.split(from).length!==2)throw new Error("Unrecognized game integration source");
  return value.replace(from,to);
};
export function sealPreschoolSources(sourceRoot,code,id) {
  const fromGame=name=>id.split("?")[0]===resolve(sourceRoot,"src/games",name);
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
  const is=file=>id.split("?")[0]===resolve(sourceRoot,"react/src",file);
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
  if(is("atomic/GameLayout.jsx")){
    // Only the child fixture's inline controls, never the legacy profile/router bootstrap.
    return `import React from 'react';
export function GameToolbar({title,onRestart}){
  return <div className="cupi-school-toolbar">{title&&<h1>{title}</h1>}
    {title&&onRestart&&<button type="button" onClick={onRestart} aria-label="Reštartovať hru">↻</button>}</div>;
}
export function GameStatus({children}){return <section aria-label="Stav hry">{children}</section>;}`;
  }
}

export function sealLearningSounds(sourceRoot,code,id) {
  if(id.split("?")[0]!==resolve(sourceRoot,"react/src/utils/learningSounds.js"))return;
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
