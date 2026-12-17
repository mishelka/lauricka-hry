import {describe,it,expect,vi} from "vitest";
import {openCupiLupiGameStore} from "../src/features/cupilupi/childGameStore";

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
