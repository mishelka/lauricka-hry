import { addArithmeticEquation, arithmeticFromGarden, mergeArithmeticEvidence, validArithmeticEvidence } from "../../../convex/cupilupiRules/preschoolArithmeticEvidence.mjs";
import type { GameProgressStore, openCupiLupiGameStore } from "./childGameStore";

type Unlock={consecutiveRounds:number;minusUnlocked:boolean};
type Stage="plus"|"minus"|"mixed";
type MathState=Unlock&{plus:number;minus:number;facts?:string};
type Flower={flower:number;round:number;step:number;planted:boolean};
type MathOptions={roundSize:number;roundsRequired:number;
  qualify:(prior:Unlock,score:number,times:readonly number[])=>Unlock};
const emptyFlower:Flower={flower:0,round:0,step:0,planted:false};
const int=(v:unknown,max:number):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=max;
const rec=(v:unknown)=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:undefined;

export function createPreschoolProgress(engine:Awaited<ReturnType<typeof openCupiLupiGameStore>>,opts:MathOptions){
  const math:GameProgressStore<MathState>=engine.store("math",raw=>{
    const v=rec(raw);
    if(!v||!int(v.plus,opts.roundSize)||!int(v.minus,opts.roundSize)||!int(v.consecutiveRounds,opts.roundsRequired)||
      typeof v.minusUnlocked!=="boolean"||v.minusUnlocked!==(v.consecutiveRounds===opts.roundsRequired)||
      (v.minus>0&&!v.minusUnlocked)||(v.consecutiveRounds>0&&v.plus!==opts.roundSize)||
      (v.facts!==undefined&&!validArithmeticEvidence(v.facts)))throw new Error("Invalid math progress");
    return {plus:v.plus,minus:v.minus,consecutiveRounds:v.consecutiveRounds,minusUnlocked:v.minusUnlocked,
      ...(typeof v.facts==="string"?{facts:v.facts}:{})};
  },value=>value);
  const garden:GameProgressStore<Flower>=engine.store("miniFlowers",raw=>{
    if(raw===null)return {...emptyFlower};
    const v=rec(raw);
    if(!v||!int(v.flower,1)||!int(v.round,2)||!int(v.step,6)||v.planted!==true)throw new Error("Invalid flower progress");
    return {flower:v.flower,round:v.round,step:v.step,planted:true};
  },v=>v.planted?v:null);
  const readMiniFlowerProgress=()=>garden.read();
  const readPreschoolArithmeticEvidence=()=>mergeArithmeticEvidence(math.read().facts,arithmeticFromGarden(garden.read()));
  const maturity=(v:Flower)=>v.round===2&&v.step===6;
  const comparison=(a:Flower,b:Flower)=>a.planted===b.planted&&a.flower===b.flower&&a.round===b.round&&a.step===b.step;
  return {
    math:{
      readPreschoolMathStage():Stage {
        const state=math.read();
        return !state.minusUnlocked?"plus":state.minus===opts.roundSize?"mixed":"minus";
      },
      readPreschoolArithmeticEvidence,
      recordPreschoolMathRound(mode:Stage,count:number,times:readonly number[]){
        if(mode==="mixed"||!int(count,opts.roundSize))return;
        const before=math.read();
        if(mode==="minus"&&!before.minusUnlocked)return;
        const next={...before,[mode]:Math.max(before[mode],count),...(mode==="plus"?opts.qualify({consecutiveRounds:before.consecutiveRounds,minusUnlocked:before.minusUnlocked},count,times):{})};
        if(JSON.stringify(next)!==JSON.stringify(before))math.write(next);
      },
      recordPreschoolArithmeticAnswer(problem:{operation:"plus"|"minus";left:number;right:number}){
        const before=math.read();
        const facts=addArithmeticEquation(before.facts,problem.operation,problem.left,problem.right);
        if(String(before.facts??"0".repeat(33))!==facts)math.write({...before,facts});
      },
    },
    garden:{
      readMiniFlowerProgress,
      plantMiniFlower(){
        const before=garden.read();
        if(before.planted&&(!maturity(before)||before.flower===1))return before;
        const next={...emptyFlower,flower:before.planted?before.flower+1:0,planted:true};
        garden.write(next);return next;
      },
      completeMiniFlowerStep(expected:Flower){
        const before=garden.read();
        if(!before.planted||before.step>=6||!comparison(before,expected))return before;
        const next={...before,step:before.step+1};garden.write(next);return next;
      },
      nextMiniFlowerRound(){
        const before=garden.read();
        if(before.step!==6||before.round>=2)return before;
        const next={...before,round:before.round+1,step:0};garden.write(next);return next;
      },
    },
  };
}
