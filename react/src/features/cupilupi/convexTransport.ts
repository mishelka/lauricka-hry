import { makeFunctionReference } from "convex/server";
import type { TokenBundle } from "@convex-dev/auth/react";

export type CupiSession = (
  | {role:"parent";id:string;email:string}
  | {role:"child";id:string;childId:string;profile:string;settings:string|null}
) | null;
export type CupiChild = {id:string;profile:string;settings:string|null;sourceKind:"account-child"|"linked-tablet";pinUsername:string|null};
export type ChildSnapshot = {childId:string;revision:number;progress:Record<string,unknown>};
export type ChildProfileEdit = {
  displayName:string;dateOfBirth:string|null;grade:"preschool"|"1"|"2"|"3";gender:"unspecified"|"girl"|"boy";
};
export type LoginReply = {status:"complete";tokens:TokenBundle} | {status:"error";userError:{error:string}};
export type SaveReply = {status:"saved";revision:number}|{status:"stale"|"forbidden"|"invalid"};

export const cupilupiApi = {
  viewer:makeFunctionReference<"query",Record<string,never>,CupiSession>("auth:cupilupiSession"),
  signInParent:makeFunctionReference<"mutation",{email:string;password:string},LoginReply>("auth:signInCupiLupiParent"),
  signInChild:makeFunctionReference<"mutation",{login:string;pin:string},LoginReply>("auth:signInCupiLupiChild"),
  beginParentSignup:makeFunctionReference<"mutation",{email:string;password:string;browserSecret:string},
    {status:"accepted"}>("auth:beginCupiLupiParentSignup"),
  activateParentSignup:makeFunctionReference<"mutation",{proof:string;browserSecret?:string;password?:string},
    {status:"activated"|"invalid"}>("auth:activateCupiLupiParentSignup"),
  enrollParent:makeFunctionReference<"mutation",{ticket:string;password:string},LoginReply>("auth:enrollCupiLupiParent"),
  setChildPin:makeFunctionReference<"mutation",{childId:string;login:string;pin:string;guardianPassword:string},
    {status:"saved"}|{status:"error";userError:{error:string}}>("auth:setCupiLupiChildPin"),
  editChild:makeFunctionReference<"mutation",ChildProfileEdit&{childId:string;guardianPassword:string},
    {status:"saved";child:CupiChild}|{status:"forbidden"|"invalid"|"password"|"rate"}>("auth:updateCupiLupiChildProfile"),
  addChild:makeFunctionReference<"mutation",ChildProfileEdit&{requestId:string;guardianPassword:string},
    {status:"created"|"unchanged";childId:string}|{status:"invalid"|"forbidden"|"password"|"rate"|"limit"|"unavailable"}>("cupilupiChildren:addChild"),
  changeParentPassword:makeFunctionReference<"mutation",{currentPassword:string;newPassword:string},
    {status:"changed"|"invalid"|"forbidden"|"password"|"rate"}>("cupilupiPasswords:changeParentPassword"),
  requestParentReset:makeFunctionReference<"mutation",{email:string},{status:"accepted"}>("cupilupiPasswords:requestParentReset"),
  resetParentPassword:makeFunctionReference<"mutation",{proof:string;newPassword:string},
    {status:"changed"|"invalid_reset"}>("cupilupiPasswords:resetParentPassword"),
  children:makeFunctionReference<"query",Record<string,never>,CupiChild[]>("cupilupiFamily:guardianChildren"),
  progress:makeFunctionReference<"query",{childId:string},{revision:number;progress:string}|null>("cupilupiFamily:childProgress"),
  saveProgress:makeFunctionReference<"mutation",{childId:string;expectedRevision:number;progress:string},SaveReply>("cupilupiFamily:saveChildProgress"),
};

export class CupiProgressError extends Error {
  constructor(public readonly code:"scope_changed"|"stale"|"unavailable"|"invalid") {super(code);}
}

type ScopedPort = {
  read(childId:string):Promise<{revision:number;progress:string}|null>;
  save(childId:string,expectedRevision:number,progress:string):Promise<SaveReply>;
};
const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const revision=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const maxBytes=64*1024;

export function createScopedChildProgress(
  account:Extract<NonNullable<CupiSession>,{role:"child"}>, port:ScopedPort,
  currentAccount:()=>CupiSession,
) {
  let open=true;
  const assertScope=()=>{
    const session=currentAccount();
    if(!open||session?.role!=="child"||session.id!==account.id||session.childId!==account.childId)
      throw new CupiProgressError("scope_changed");
  };
  async function load():Promise<ChildSnapshot> {
      assertScope();
      const out=await port.read(account.childId).catch(()=>{assertScope();throw new CupiProgressError("unavailable");});
      assertScope();
      if(!out)throw new CupiProgressError("scope_changed");
      if(!revision(out.revision)||typeof out.progress!=="string"||new TextEncoder().encode(out.progress).length>maxBytes)
        throw new CupiProgressError("invalid");
      let progress:unknown;
      try{progress=JSON.parse(out.progress);}catch{throw new CupiProgressError("invalid");}
      if(!record(progress))throw new CupiProgressError("invalid");
      return {childId:account.childId,progress,revision:out.revision};
  }
  return {
    load,
    async save(snapshot:ChildSnapshot,progress:Record<string,unknown>):Promise<ChildSnapshot> {
      assertScope();
      if(snapshot.childId!==account.childId)throw new CupiProgressError("scope_changed");
      if(!revision(snapshot.revision)||!record(progress))throw new CupiProgressError("invalid");
      let encoded:string;
      try {encoded=JSON.stringify(progress);}catch{throw new CupiProgressError("invalid");}
      if(new TextEncoder().encode(encoded).length>maxBytes)throw new CupiProgressError("invalid");
      const out=await port.save(account.childId,snapshot.revision,encoded).catch(()=>{assertScope();throw new CupiProgressError("unavailable");});
      assertScope();
      if(out.status==="forbidden")throw new CupiProgressError("scope_changed");
      if(out.status==="stale")throw new CupiProgressError("stale");
      if(out.status!=="saved"||out.revision!==snapshot.revision+1)throw new CupiProgressError("invalid");
      // Read the canonical merged value, not just the input: the server can
      // retain prior games and number mastery that another cache did not send.
      return load();
    },
    close(){open=false;},
  };
}
