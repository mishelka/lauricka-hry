import {expect,it,vi} from "vitest";
import {openCupiLupiGameStore} from "../src/features/cupilupi/childGameStore";
import {createPreschoolProgress} from "../src/features/cupilupi/childPreschoolProgress";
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
