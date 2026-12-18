import {expect,it,vi} from "vitest";
import {openCupiLupiGameStore} from "../src/features/cupilupi/childGameStore";
import {createPreschoolProgress} from "../src/features/cupilupi/childPreschoolProgress";
import {canUpdateProgress,countActiveLetterMastery,emptyProgress,preschoolCatalogTotals,validateProgress} from "../convex/cupilupiRules/preschoolProgress.mjs";
import {hasArithmeticEquation} from "../convex/cupilupiRules/preschoolArithmeticEvidence.mjs";

it("keeps equations, unlock history and plant stage in the authenticated child state",async()=>{
  let progress:Record<string,unknown>={
    math:{plus:0,minus:0,consecutiveRounds:0,minusUnlocked:false},miniFlowers:null,numbers:{2:3},
  };
  let revision=3;
  const port={
    load:async()=>({childId:"fixture",revision,progress}),
    save:vi.fn(async(before,next)=>{
      expect(before.revision).toBe(revision);
      progress=next;
      return {childId:"fixture",revision:++revision,progress};
    }),
    close:()=>{},
  };
  const engine=await openCupiLupiGameStore(port,"fixture",()=>{});
  const stores=createPreschoolProgress(engine,{roundSize:10,roundsRequired:3,
    qualify:(before,count)=>({consecutiveRounds:count===10?before.consecutiveRounds+1:0,minusUnlocked:before.consecutiveRounds===2&&count===10})});
  expect(stores.math.readPreschoolMathStage()).toBe("plus");
  stores.math.recordPreschoolArithmeticAnswer({operation:"plus",left:6,right:4});
  stores.math.recordPreschoolMathRound("plus",10,[]);
  const planted=stores.garden.plantMiniFlower();
  const step=stores.garden.completeMiniFlowerStep(planted);
  expect(stores.garden.completeMiniFlowerStep(planted)).toEqual(step);
  expect(stores.garden.completeMiniFlowerStep(step).step).toBe(2);
  expect(hasArithmeticEquation(stores.math.readPreschoolArithmeticEvidence(),"plus",6,4)).toBe(true);
  expect(hasArithmeticEquation(stores.math.readPreschoolArithmeticEvidence(),"plus",3,1)).toBe(true);
  expect(await engine.flush()).toBe(true);
  expect(progress).toMatchObject({math:{plus:10,consecutiveRounds:1,minusUnlocked:false},miniFlowers:{step:2},numbers:{2:3}});
  expect(port.save).toHaveBeenCalledTimes(5);
});

it("uses the current letter set for the lowercase gate without discarding earlier accent scores",()=>{
  const eligible="A S I M O V E J U P Y H L K B C T Z N D R F G DZ CH Ô Ä X Q W".split(" ");
  expect(eligible).toHaveLength(preschoolCatalogTotals.upper);
  const upper={...Object.fromEntries(eligible.map(letter=>[letter,3])),W:2,Á:3};
  const progress=(last:number,mark?:number)=>validateProgress({...emptyProgress(),letters:{
    upper:{...upper,W:last},lower:mark===undefined?{Č:2}:{Č:2,A:mark},
  }})!;
  const before=progress(2), unlocked=progress(3);
  expect(countActiveLetterMastery(before.letters.upper)).toBe(eligible.length-1);
  expect(canUpdateProgress(before,progress(2,1))).toBe("lowercase_locked");
  expect(canUpdateProgress(before,unlocked)).toBeNull();
  expect(canUpdateProgress(unlocked,progress(3,1))).toBeNull();
  expect(unlocked.letters.upper.Á).toBe(3);
  expect(unlocked.letters.lower.Č).toBe(2);
});
