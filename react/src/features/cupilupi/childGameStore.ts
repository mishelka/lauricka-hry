import { CupiProgressError, type ChildSnapshot } from "./convexTransport";

export type Port = {
  load():Promise<ChildSnapshot>;
  save(snapshot:ChildSnapshot,progress:Record<string,unknown>):Promise<ChildSnapshot>;
  close():void;
};
type Phase = "ready"|"saving"|"blocked"|"closed";
type Slot = "letters"|"numbers"|"math"|"miniFlowers"|"recentGames"|"games";
type Notice = (phase:Phase,error?:unknown)=>void;
export type GameProgressStore<T> = {read():T;write(next:T):void};
const clone = <T,>(value:T):T => JSON.parse(JSON.stringify(value)) as T;

// Each game session has exactly one verified child and baseline. Queue full,
// revision-checked snapshots from that baseline, never from browser storage.
export async function openCupiLupiGameStore(port:Port, expectedChild:string, notice:Notice) {
  let current:ChildSnapshot;
  try {
    current=await port.load();
    if(current.childId!==expectedChild) throw new CupiProgressError("scope_changed");
  }catch(error){
    port.close();notice("blocked",error);throw error;
  }
  type Patch={slot:Slot;value:unknown;order:number};
  let committed=current;
  let state:Phase="ready";
  let queued:Patch[]=[];
  let number=0;
  let runner:Promise<void>|null=null;
  const visible=()=>queued.reduce((all,{slot,value})=>({...all,[slot]:value}),committed.progress);
  const step=(phase:Phase,error?:unknown)=>{state=phase;notice(phase,error);};
  function fail(error:unknown){
    if(state==="closed")return;
    queued=[];port.close();step("blocked",error);
  }
  async function work() {
    while(queued.length&&(state==="ready"||state==="saving")){
      const patch=queued[0];
      const old=committed;
      try{
        const stored=await port.save(old,{...old.progress,[patch.slot]:patch.value});
        if((state as Phase)==="closed")return;
        if(stored.childId!==expectedChild||stored.revision<=old.revision)
          throw new CupiProgressError("scope_changed");
        committed=stored;
        queued=queued.filter(item=>item.order!==patch.order);
      }catch(error){fail(error);return;}
    }
    if(state==="saving")step("ready");
  }
  function run() {
    if(runner)return;
    step("saving");
    runner=work().finally(()=>{
      runner=null;
      // A game can enqueue a result while observers process the last save.
      if(queued.length&&(state==="ready"||state==="saving"))run();
    });
  }
  function store<T>(slot:Slot,decode:(value:unknown)=>T,encode:(value:T)=>unknown):GameProgressStore<T>{
    return {
      read(){
        if(state==="closed"||state==="blocked")throw new CupiProgressError("scope_changed");
        const value=visible()[slot];
        return decode(value===undefined?undefined:clone(value));
      },
      write(value){
        if(state==="closed"||state==="blocked")return;
        let copied:unknown;
        try{copied=clone(encode(value));}catch(error){fail(error);return;}
        queued.push({slot,value:copied,order:++number});run();
      },
    };
  }
  return {
    store,
    get phase(){return state;},
    async flush(){while(runner)await runner;return state==="ready";},
    close(){if(state==="closed")return;queued=[];port.close();step("closed");},
  };
}
