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
