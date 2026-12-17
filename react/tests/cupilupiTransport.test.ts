import {describe,it,expect,vi} from "vitest";
import {createScopedChildProgress,type CupiSession} from "../src/features/cupilupi/convexTransport";

const child={role:"child" as const,id:"synthetic-user",childId:"synthetic-child",profile:"{}",settings:null};
describe("CupiLupi child browser scope",()=>{
  it("uses canonical saved progress even when the browser omitted older games",async()=>{
    let called=0;
    const port={
      read:vi.fn(async()=>({revision:++called,progress:'{"games":{"player":{"yi":{"bestStars":5}}}}'})),
      save:vi.fn(async()=>({status:"saved" as const,revision:2})),
    };
    const {load,save}=createScopedChildProgress(child,port,()=>child);
    const previous=await load();
    const newer=await save(previous,{letters:{}});
    expect(port.save).toHaveBeenCalledWith(child.childId,1,'{"letters":{}}');
    expect(newer.revision).toBe(2);
    expect(newer.progress).toHaveProperty("games.player.yi.bestStars",5);
  });
  it("cannot return data across an account switch while a request is pending",async()=>{
    let account:CupiSession=child;
    let done:(v:{revision:number;progress:string})=>void=()=>{};
    const port={
      read:()=>new Promise<{revision:number;progress:string}>(resolve=>{done=resolve;}),
      save:vi.fn(async()=>({status:"forbidden" as const})),
    };
    const scoped=createScopedChildProgress(child,port,()=>account);
    const waiting=scoped.load();
    account={...child,childId:"synthetic-other"};
    done({revision:7,progress:"{}"});
    await expect(waiting).rejects.toMatchObject({code:"scope_changed"});
  });
  it("reports a stale revision without retrying an unsafe write",async()=>{
    const save=vi.fn(async()=>({status:"stale" as const}));
    const scoped=createScopedChildProgress(child,{read:async()=>null,save},()=>child);
    await expect(scoped.save({childId:child.childId,revision:1,progress:{}},{})).rejects.toMatchObject({code:"stale"});
    expect(save).toHaveBeenCalledTimes(1);
  });
});
