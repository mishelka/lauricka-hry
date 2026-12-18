import { AuthClient, InMemoryStorage } from "@convex-dev/auth/browser";
import type { SpaAuthApi } from "@convex-dev/auth/browser";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { countActiveLetterMastery, preschoolCatalogTotals } from "../../../convex/cupilupiRules/preschoolProgress.mjs";
import { cupilupiApi, createScopedChildProgress, type CupiSession, type CupiChild, type LoginReply } from "./convexTransport";

const refresh=makeFunctionReference<"mutation",{refreshToken:string},Awaited<ReturnType<SpaAuthApi["refreshSession"]>>>("auth:refreshSession");
const signOut=makeFunctionReference<"mutation",{refreshToken:string},null>("auth:signOut");
const childPath=/^\/api\/family\/parent-child\/([a-z0-9]{20,40})(?:\/(summary|pin))?$/;
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const reject=(status:number,error="unavailable")=>json({error},status);
const initialized=new InMemoryStorage();
// Preview deliberately keeps credentials out of shared-origin browser storage.
// Do not turn this into persistent storage without reviewing the /old/ boundary.
function setup() {
  const configured=document.querySelector<HTMLMetaElement>('meta[name="cupilupi-convex-preview-url"]')?.content;
  if(!configured)return null;
  let url:URL;
  try{url=new URL(configured);}catch{return null;}
  if(url.protocol!=="https:"||!/^[-a-z0-9.]+\.convex\.cloud$/.test(url.hostname)||url.port||
    url.username||url.password||url.pathname!=="/"||url.search||url.hash||
    /(?:^|\.)glad-viper-9\./.test(url.hostname))return null;
  const cloud=()=>new ConvexHttpClient(url.origin,{logger:false});
  const unauth=cloud();
  const auth=new AuthClient({mode:"spa",storage:initialized,storageNamespace:"CupiLupiPagesPreviewV1:"+url.origin,
    authApi:{
      refreshSession:refreshToken=>unauth.mutation(refresh,{refreshToken}),
      signOut:async refreshToken=>{await unauth.mutation(signOut,{refreshToken});},
    }});
  return {auth,unauth,cloud,whenReady:auth.init()};
}
let layer:ReturnType<typeof setup>|undefined;
let lastSession:CupiSession=null;
let sessionEpoch=0;
const readSetup=()=>layer===undefined?(layer=setup()):layer;
async function context(){
  const ready=readSetup();
  if(!ready)throw new Error("Missing preview backend");
  await ready.whenReady;
  const initial=ready.auth.getSnapshot().token;
  const expiresSoon=(token:string)=>{
    try{
      const payload=JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
      return typeof payload.exp==="number"&&payload.exp*1000-Date.now()<45_000;
    }catch{return false;}
  };
  const token=await ready.auth.fetchAccessToken({forceRefreshToken:!!initial&&expiresSoon(initial)});
  const client=ready.cloud();
  if(token)client.setAuth(token);
  return {...ready,client,token,epoch:sessionEpoch};
}
function outOfScope(signal:AbortSignal|null|undefined,epoch:number){return signal?.aborted||epoch!==sessionEpoch;}
const addChildForm=()=>document.querySelector('meta[name="cupi-add-child-form"]')?.getAttribute("content")==="1";
function profile(child:CupiChild){
  const data=JSON.parse(child.profile),settings=child.settings?JSON.parse(child.settings):{};
  return {displayName:data.displayName??data.name??"Detský profil",grade:data.grade,dateOfBirth:data.dateOfBirth??null,
    gender:data.gender??"unspecified",avatarId:settings.avatarId,
    key:child.id,username:child.pinUsername??(child.sourceKind==="linked-tablet"?"linked-tablet":""),pinUsername:child.pinUsername??undefined};
}
function detail(revision:number,progress:Record<string,any>,summaryOnly:boolean){
  const count=(value:unknown)=>value&&typeof value==="object"?Object.values(value).filter(n=>n===3).length:0;
  const flower=progress.miniFlowers;
  const summary={numbers:count(progress.numbers),upper:countActiveLetterMastery(progress.letters?.upper),
    lower:countActiveLetterMastery(progress.letters?.lower),flowers:flower?flower.flower+Number(flower.round===2&&flower.step===6):0};
  const school:Record<string,{count:number;total:number}>={};
  const metric=(id:string,start:number,end:number)=>{
    const points=progress.games?.player?.[id]?.levelStars;
    if(Array.isArray(points))school[id+start]={count:points.slice(start,end).filter(x=>x===5).length,total:end-start};
  };
  metric("ratanie",0,3);metric("ratanie",3,10);metric("nasobenie5",0,8);metric("delenie5",0,8);
  if(Array.isArray(progress.games?.pyramid?.masteredLevels))school.pyramid={count:progress.games.pyramid.masteredLevels.length,total:30};
  return {revision,summary,totals:preschoolCatalogTotals,school,...(summaryOnly?{}:{progress})};
}
let authenticating=false;
async function establishSession(
  start:()=>Promise<LoginReply>,ctx:Awaited<ReturnType<typeof context>>,expectedRole:"parent"|"child",
  signal?:AbortSignal|null,
){
  if(authenticating||ctx.token||outOfScope(signal,ctx.epoch))return reject(409,"scope_changed");
  authenticating=true;
  try{
    const reply=await start();
    if(reply.status!=="complete")return reject(403,"invalid_credentials");
    const discard=async()=>ctx.unauth.mutation(signOut,{refreshToken:reply.tokens.refreshToken}).catch(()=>null);
    if(outOfScope(signal,ctx.epoch)){await discard();return reject(409,"scope_changed");}
    const client=ctx.cloud();client.setAuth(reply.tokens.accessToken);
    let account:CupiSession;
    try{account=await client.query(cupilupiApi.viewer,{});}catch(error){await discard();throw error;}
    if(outOfScope(signal,ctx.epoch)){await discard();return reject(409,"scope_changed");}
    if(account?.role!==expectedRole||account.id!==reply.tokens.userId){await discard();return reject(403);}
    await ctx.auth.setSession(reply.tokens);
    if(outOfScope(signal,ctx.epoch)){
      await ctx.auth.signOut().catch(()=>{});
      await discard();
      return reject(409,"scope_changed");
    }
    lastSession=account;
    return json({account});
  }finally{authenticating=false;}
}

// Module-scoped replacement for the existing parent screen only. Does not
// intercept general window.fetch or fall back to a D1 endpoint.
export async function familyFetch(path:string,init:RequestInit={}):Promise<Response>{
  if(typeof path!=="string"||!path.startsWith("/api/family/")||path.includes("?")||init.signal?.aborted)return reject(400);
  const method=(init.method??"GET").toUpperCase();
  if(path==="/api/family/sign-out"&&method==="POST"){sessionEpoch++;lastSession=null;}
  try{
    const ctx=await context();
    if(outOfScope(init.signal,ctx.epoch))return reject(409,"scope_changed");
    const end=(response:Response)=>outOfScope(init.signal,ctx.epoch)?reject(409,"scope_changed"):response;
    const input=()=>(typeof init.body==="string"?JSON.parse(init.body):{});
    if(path==="/api/family/sign-out"&&method==="POST"){await ctx.auth.signOut();return end(json({}));}
    if(path==="/api/family/session"&&method==="GET"){
      const account=ctx.token?await ctx.client.query(cupilupiApi.viewer,{}):null;
      if(outOfScope(init.signal,ctx.epoch))return reject(409,"scope_changed");
      lastSession=account;
      return json({account});
    }
    if(path==="/api/family/sign-in"&&method==="POST"){
      const {identifier,password}=input();
      if(typeof identifier!=="string"||typeof password!=="string")return reject(400);
      const parent=identifier.includes("@");
      return await establishSession(()=>parent?ctx.unauth.mutation(cupilupiApi.signInParent,{email:identifier,password}):
        ctx.unauth.mutation(cupilupiApi.signInChild,{login:identifier,pin:password}),ctx,parent?"parent":"child",init.signal);
    }
    if((path==="/api/family/begin-parent-signup"||path==="/api/family/activate-parent-signup")&&method==="POST"){
      if(document.querySelector('meta[name="cupi-parent-signup-preview"]')?.getAttribute("content")!=="1")return reject(404);
      if(ctx.token)return reject(403,"forbidden");
      const data=input(),hex=(value:unknown):value is string=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
      const password=(value:unknown):value is string=>typeof value==="string"&&value.length>=12&&value.length<=128;
      if(path.endsWith("begin-parent-signup")){
        if(typeof data.email!=="string"||!/^cupilupi-signup-[a-z0-9-]{1,48}@example\.invalid$/.test(data.email)||
           !password(data.password)||!hex(data.browserSecret))return reject(400,"invalid_signup");
        const result=await ctx.unauth.mutation(cupilupiApi.beginParentSignup,
          {email:data.email,password:data.password,browserSecret:data.browserSecret});
        return end(json(result));
      }
      if(!hex(data.proof)||(!hex(data.browserSecret)&&!password(data.password)))return reject(400,"invalid_activation");
      const result=await ctx.unauth.mutation(cupilupiApi.activateParentSignup,{
        proof:data.proof,...(hex(data.browserSecret)?{browserSecret:data.browserSecret}:{}),
        ...(password(data.password)?{password:data.password}:{})
      });
      return end(json(result,result.status==="activated"?200:409));
    }
    if(path==="/api/family/enroll-transfer"&&method==="POST"){
      if(document.querySelector('meta[name="cupilupi-preview-enrollment"]')?.getAttribute("content")!=="1")return reject(404);
      const {ticket,password}=input();
      if(typeof ticket!=="string"||!/^[a-f0-9]{64}$/.test(ticket)||
        typeof password!=="string"||password.length<12||password.length>128)return reject(400);
      return await establishSession(()=>ctx.unauth.mutation(cupilupiApi.enrollParent,{ticket,password}),ctx,"parent",init.signal);
    }
    if(path==="/api/family/request-parent-password-reset"&&method==="POST"){
      if(document.querySelector('meta[name="cupi-parent-reset-mail"]')?.getAttribute("content")!=="1")return reject(404);
      const {email}=input();
      if(typeof email!=="string"||email.trim().length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))return reject(400,"invalid_request");
      await ctx.unauth.mutation(cupilupiApi.requestParentReset,{email});
      return end(json({accepted:true},202));
    }
    const change=path==="/api/family/change-parent-password";
    const reset=path==="/api/family/reset-parent-password";
    if((change||reset)&&method==="POST"){
      if(document.querySelector('meta[name="cupi-parent-password"]')?.getAttribute("content")!=="1")return reject(404);
      const {currentPassword,newPassword,confirmPassword,proof}=input();
      if(typeof newPassword!=="string"||newPassword.length<12||newPassword.length>128||newPassword!==confirmPassword)
        return reject(400,"invalid_new_password");
      if(change&&!ctx.token)return reject(403,"forbidden");
      if(change&&(typeof currentPassword!=="string"||currentPassword.length>128))return reject(403,"incorrect_current_password");
      if(change&&currentPassword===newPassword)return reject(400,"different_password_required");
      if(reset&&(typeof proof!=="string"||!/^[a-f0-9]{64}$/.test(proof)))return reject(400,"invalid_reset");
      const result=change?await ctx.client.mutation(cupilupiApi.changeParentPassword,{currentPassword,newPassword}):
        await ctx.unauth.mutation(cupilupiApi.resetParentPassword,{proof,newPassword});
      if(result.status!=="changed"){
        const messages={invalid:[400,"invalid_new_password"],invalid_reset:[400,"invalid_reset"],
          forbidden:[403,"forbidden"],password:[403,"incorrect_current_password"],rate:[429,"rate_limited"]} as const;
        const [status,reason]=messages[result.status];
        return end(reject(status,reason));
      }
      if(!outOfScope(init.signal,ctx.epoch)){
        sessionEpoch++;lastSession=null;
        await ctx.auth.signOut();
      }
      return json({changed:true});
    }
    if(!ctx.token)return reject(403);
    if(path==="/api/family/parent-profile"&&method==="GET"){
      const who=await ctx.client.query(cupilupiApi.viewer,{});
      if(who?.role!=="parent")return reject(403);
      const children=(await ctx.client.query(cupilupiApi.children,{})).map(profile);
      return end(json({accountId:who.id,email:who.email,children,canAddChild:addChildForm(),canSetChildPin:true}));
    }
    if(path==="/api/family/parent-profile"&&method==="POST"){
      if(!addChildForm())return reject(404,"feature_unavailable");
      if(lastSession?.role!=="parent")return reject(403,"forbidden");
      const {displayName,dateOfBirth,grade,gender,parentPassword,requestId}=input();
      if(typeof displayName!=="string"||(dateOfBirth!==null&&typeof dateOfBirth!=="string")||
        (grade!=="preschool"&&grade!=="1"&&grade!=="2"&&grade!=="3")||
        (gender!=="unspecified"&&gender!=="girl"&&gender!=="boy")||typeof parentPassword!=="string"||
        typeof requestId!=="string")return reject(400,"invalid_child_details");
      const result=await ctx.client.mutation(cupilupiApi.addChild,
        {requestId,guardianPassword:parentPassword,displayName,dateOfBirth,grade,gender});
      if("childId" in result){
        if(outOfScope(init.signal,ctx.epoch))return reject(409,"scope_changed");
        const saved=(await ctx.client.query(cupilupiApi.children,{})).find(c=>c.id===result.childId);
        return end(saved?json({child:profile(saved)},result.status==="created"?201:200):reject(503));
      }
      const errors={invalid:[400,"invalid_child_details"],forbidden:[403,"forbidden"],
        password:[401,"incorrect_parent_password"],rate:[429,"rate_limited"],limit:[409,"child_limit"],
        unavailable:[503,"feature_unavailable"]} as const;
      const [status,reason]=errors[result.status];
      return end(reject(status,reason));
    }
    const child=childPath.exec(path);
    if(child&&method==="GET"&&child[2]!=="pin"){
      const result=await ctx.client.query(cupilupiApi.progress,{childId:child[1]});
      if(!result)return end(reject(404));
      return end(json(detail(result.revision,JSON.parse(result.progress),child[2]==="summary")));
    }
    if(child&&!child[2]&&method==="PATCH"){
      const {displayName,dateOfBirth,grade,gender,parentPassword}=input();
      if(typeof displayName!=="string"||(dateOfBirth!==null&&typeof dateOfBirth!=="string")||
        (grade!=="preschool"&&grade!=="1"&&grade!=="2"&&grade!=="3")||
        (gender!=="unspecified"&&gender!=="girl"&&gender!=="boy")||typeof parentPassword!=="string")return reject(400);
      const result=await ctx.client.mutation(cupilupiApi.editChild,
        {childId:child[1],guardianPassword:parentPassword,displayName,dateOfBirth,grade,gender});
      if(result.status!=="saved")return end(reject(result.status==="invalid"?400:result.status==="password"?401:result.status==="rate"?429:403));
      return end(json({child:profile(result.child)}));
    }
    if(child&&child[2]==="pin"&&method==="POST"){
      const {username,pin,confirmPin,parentPassword}=input();
      if(typeof username!=="string"||typeof pin!=="string"||pin!==confirmPin||typeof parentPassword!=="string")return reject(400);
      const result=await ctx.client.mutation(cupilupiApi.setChildPin,{childId:child[1],login:username,pin,guardianPassword:parentPassword});
      if(result.status!=="saved")return end(reject(result.userError.error==="CHILD_LOGIN_ALREADY_BOUND"?409:403));
      const saved=(await ctx.client.query(cupilupiApi.children,{})).find(c=>c.id===child[1]);
      return end(saved?json({child:profile(saved)}):reject(404));
    }
    return reject(404);
  }catch{return reject(503);}
}

export function currentCupiSession(){return lastSession;}
export function childProgressFor(account:Extract<NonNullable<CupiSession>,{role:"child"}>){
  return createScopedChildProgress(account,{
    async read(childId){ const ctx=await context();return ctx.client.query(cupilupiApi.progress,{childId}); },
    async save(childId,expectedRevision,progress){
      const ctx=await context();
      if(lastSession?.role!=="child"||lastSession.childId!==childId)return {status:"forbidden"};
      return ctx.client.mutation(cupilupiApi.saveProgress,{childId,expectedRevision,progress});
    },
  },currentCupiSession);
}
