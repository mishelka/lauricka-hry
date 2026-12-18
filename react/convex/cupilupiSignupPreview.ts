import {v} from "convex/values";
import {makeFunctionReference} from "convex/server";
import {internalAction,internalMutation,type MutationCtx} from "./_generated/server";
import {emailAddress} from "./cupilupiEnrollment";

declare const process:{env:Record<string,string|undefined>};
const permittedEmail=/^cupilupi-signup-[a-z0-9-]{1,48}@example\.invalid$/;
export const signupPreviewOn=()=>process.env.CUPILUPI_SIGNUP_TEST_ENABLED==="1"&&
  /^(?:https:\/\/)?[a-z][a-z0-9-]+\.convex\.cloud\/?$/.test(process.env.CONVEX_CLOUD_URL??"")&&
  !/glad-viper-9|nautical-buzzard-42/.test(process.env.CONVEX_CLOUD_URL??"");
export const syntheticSignupEmail=(value:string)=>{
  const address=emailAddress(value);
  return address&&permittedEmail.test(address)?address:null;
};
export const digestSignupProof=async (purpose:"browser"|"mail",proof:string)=>Array.from(
  new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("cupilupi-signup/"+purpose+"/"+proof))),
  x=>x.toString(16).padStart(2,"0")).join("");
export const hexProof=/^[0-9a-f]{64}$/;
export const newMailProof=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
export const simulateSignupRef=makeFunctionReference<"action",{email:string;proof:string}>("cupilupiSignupPreview:simulateDelivery");
export const hour=60*60_000,signupTtl=24*hour;

export async function takeSignupSlot(ctx:MutationCtx,email:string,now:number) {
  const keys=[{key:"fixture-global",period:hour,limit:30,delay:0},
    {key:"fixture-email:"+email,period:24*hour,limit:3,delay:60_000}];
  const rows=await Promise.all(keys.map(k=>ctx.db.query("cupilupiSignupThrottle").withIndex("by_key",q=>q.eq("key",k.key)).unique()));
  const counts=keys.map((k,i)=>{
    const row=rows[i],active=!!row&&row.windowStart+k.period>now;
    return {windowStart:active?row.windowStart:now,attempts:active?row.attempts:0};
  });
  if(keys.some((k,i)=>counts[i].attempts>=k.limit||(rows[i]?.lastAt??0)+k.delay>now))return false;
  for(const [i,k] of keys.entries()){
    const data={...counts[i],attempts:counts[i].attempts+1,lastAt:now};
    const row=rows[i];
    if(row)await ctx.db.patch(row._id,data);
    else await ctx.db.insert("cupilupiSignupThrottle",{key:k.key,...data});
  }
  return true;
}

export function buildSignupPreviewMail(email:string,proof:string){
  if(!syntheticSignupEmail(email)||!hexProof.test(proof))return null;
  const url=new URL("https://cupilupi-fixture.invalid/lauricka-hry/");
  url.hash="aktivacia="+proof;
  return {to:email,subject:"Potvrď e-mail pre CupiLupi",
    text:"Potvrď svoj e-mail do 24 hodín: "+url.href+"\nAk si sa neregistrovala ani neregistroval, správu môžeš ignorovať.",
    html:'<html lang="sk"><body><main><h1>CupiLupi</h1><p>Potvrď e-mail rodičovského účtu do 24 hodín.</p>'+
      '<p><a href="'+url.href+'">Potvrdiť e-mail</a></p><p>Ak si si účet nezakladala ani nezakladal, správu môžeš ignorovať.</p></main></body></html>'};
}

export const simulateDelivery=internalAction({
  args:{email:v.string(),proof:v.string()},
  handler:async(_,args)=>{
    if(!signupPreviewOn()||!buildSignupPreviewMail(args.email,args.proof))
      return {status:"disabled" as const};
    // No network I/O; no real recipient and no proof in the result or logs.
    // The test can observe the scheduled call in its private synthetic database.
    return {status:"simulated" as const};
  },
});

// Six calendar months in UTC, clamping the day to the destination month.
export function registrationRemovalAt(now:number){
  const day=new Date(now),m=day.getUTCMonth()+6,y=day.getUTCFullYear();
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  day.setUTCDate(1);day.setUTCMonth(m);day.setUTCDate(Math.min(last,new Date(now).getUTCDate()));
  return day.getTime();
}

export const pruneSignupDrafts=internalMutation({
  args:{},
  handler:async ctx=>{
    if(!signupPreviewOn())return {status:"disabled" as const,removed:0};
    const now=Date.now();
    const drafts=await ctx.db.query("cupilupiSignupDrafts").withIndex("by_removal",q=>q.lte("removeAt",now)).take(100);
    const throttles=await ctx.db.query("cupilupiSignupThrottle").withIndex("by_last",q=>q.lte("lastAt",now-24*hour)).take(100);
    for(const row of drafts)await ctx.db.delete(row._id);
    for(const row of throttles)await ctx.db.delete(row._id);
    // This job has no reference to profiles, sessions, users, or credentials.
    return {status:"complete" as const,removed:drafts.length};
  },
});
