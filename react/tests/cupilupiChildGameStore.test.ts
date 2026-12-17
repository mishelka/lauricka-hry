import {describe,it,expect,vi} from "vitest";
import {openCupiLupiGameStore} from "../src/features/cupilupi/childGameStore";

import {schoolLevelScore,schoolQuizScore} from "../src/features/cupilupi/childSchoolProgress";

describe("CupiLupi per-child gameplay",()=>{
  it("serializes real game updates and preserves server-owned lanes across reload",async()=>{
    let row={childId:"test-child-a",revision:3,progress:{numbers:{5:1},letters:{upper:{A:1},lower:{}},games:{player:{yi:{bestStars:4}}}}};
    const port={
      load:vi.fn(async()=>row),
      save:vi.fn(async(before,progress)=>{
        expect(before.childId).toBe("test-child-a");
        expect(before.revision).toBe(row.revision);
        row={...row,revision:row.revision+1,progress};
        return row;
      }),
      close:vi.fn(),
    };
    const client=await openCupiLupiGameStore(port,"test-child-a",()=>{});
    const n=client.store("numbers",v=>v as Record<number,number>,v=>v);
    const l=client.store("letters",v=>v as {upper:Record<string,number>;lower:object},v=>v);
    n.write({5:2});
    l.write({upper:{A:3},lower:{}});
    n.write({5:3});
    expect(n.read()).toEqual({5:3});
    expect(await client.flush()).toBe(true);
    expect(row.revision).toBe(6);
    expect(row.progress).toEqual({numbers:{5:3},letters:{upper:{A:3},lower:{}},games:{player:{yi:{bestStars:4}}}});
    const reopened=await openCupiLupiGameStore(port,"test-child-a",()=>{});
    expect(reopened.store("numbers",v=>v as Record<number,number>,v=>v).read()).toEqual({5:3});
  });
  it("keeps the better score and preserves neighbouring school checkpoints",async()=>{
    let row={childId:"child",revision:1,progress:{games:{player:{yi:{bestStars:3,levelPlays:[2]},ratanie:{bestStars:4}},pyramid:{masteredLevels:[1]}}}};
    const port={load:async()=>row,save:vi.fn(async(_,progress)=>{
      row={...row,revision:row.revision+1,progress};return row;
    }),close:vi.fn()};
    const engine=await openCupiLupiGameStore(port,"child",()=>{});
    const yi=schoolQuizScore(engine,"yi"), obojake=schoolQuizScore(engine,"obojake");
    yi.write(1);yi.write(9);yi.write(5);yi.write(5);obojake.write(4);
    expect(await engine.flush()).toBe(true);
    expect(port.save).toHaveBeenCalledTimes(2);
    expect(row.progress.games).toEqual({player:{yi:{bestStars:5,levelPlays:[2]},ratanie:{bestStars:4},obojake:{bestStars:4}},pyramid:{masteredLevels:[1]}});
  });
  it("preserves authored and archived level history while improving a single result",async()=>{
    const saved:Record<string,unknown>[]=[];
    const childId="fixture";
    const engine=await openCupiLupiGameStore({
      load:async()=>({childId,revision:2,progress:{games:{player:{slovaYi:{bestStars:4,levelStars:[2,0,4],levelPlays:[6,2,1]},
        cudzie:{bestStars:3}}}}}),
      save:async(before,progress)=>{saved.push(progress);return {childId,revision:before.revision+1,progress};},
      close:()=>{},
    },childId,()=>{});
    const slova=schoolLevelScore(engine,"slovaYi");
    expect(slova.read(2)).toEqual([2,0]);
    expect(slova.improve(0,1,2)).toEqual([2,0]);
    expect(slova.improve(0,5,2)).toEqual([5,0]);
    expect(await engine.flush()).toBe(true);
    expect(saved).toEqual([{games:{player:{slovaYi:{bestStars:5,levelStars:[5,0,4],levelPlays:[6,2,1]},cudzie:{bestStars:3}}}}]);
  });
  it("keeps the original written-math ranges and reads a legacy best without writing at mount",async()=>{
    const write=vi.fn(async (before,progress)=>({...before,revision:before.revision+1,progress}));
    const childId="same-fixture";
    const engine=await openCupiLupiGameStore({
      load:async()=>({childId,revision:1,progress:{games:{player:{ratanie:{bestStars:4,levelPlays:[5]}}}}}),
      save:write,close:()=>{},
    },childId,()=>{});
    const lower=schoolLevelScore(engine,"ratanie",[0,3]);
    const higher=schoolLevelScore(engine,"ratanie",[3,10]);
    expect(lower.read(10)).toEqual([4,0,0,0,0,0,0,0,0,0]);
    lower.improve(3,5,10);
    higher.improve(0,5,10);
    expect(write).not.toHaveBeenCalled();
    higher.improve(3,5,10);
    expect(await engine.flush()).toBe(true);
    expect(write.mock.calls[0][1].games.player.ratanie)
      .toEqual({bestStars:5,levelStars:[4,0,0,5,0,0,0,0,0,0],levelPlays:[5]});
    expect(lower.read(10)[0]).toBe(4);
  });
  it("never opens a wrong-account result or replays a conflicted save",async()=>{
    const baseline={childId:"test-child-a",revision:2,progress:{numbers:{5:2}}};
    const port={load:async()=>baseline,save:vi.fn(async()=>{throw new Error("stale");}),close:vi.fn()};
    await expect(openCupiLupiGameStore(port,"test-child-b",()=>{})).rejects.toMatchObject({code:"scope_changed"});
    const note=vi.fn();
    const client=await openCupiLupiGameStore(port,"test-child-a",note);
    const numbers=client.store("numbers",v=>v as object,v=>v);
    numbers.write({5:3});
    numbers.write({5:2});
    expect(await client.flush()).toBe(false);
    expect(port.save).toHaveBeenCalledTimes(1);
    expect(note.mock.lastCall?.[0]).toBe("blocked");
    expect(()=>numbers.read()).toThrow();
  });
});
