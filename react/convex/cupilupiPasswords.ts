import {getAuthUserId} from "@convex-dev/auth/server";
import {makeFunctionReference} from "convex/server";
import {v} from "convex/values";
import {components} from "./_generated/api";
import {internalAction,internalMutation,mutation,type MutationCtx} from "./_generated/server";
import type {Doc} from "./_generated/dataModel";
import {emailAddress} from "./cupilupiEnrollment";
import {sendParentResetMail,resetMailConfig} from "./cupilupiResetMail";

declare const process:{env:Record<string,string|undefined>};
const accepted=()=>({status:"accepted" as const});
const validPassword=(value:string)=>value.length>=12&&value.length<=128;
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const hash=async(proof:string)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(proof))));
const accurateProof=/^[0-9a-f]{64}$/;
const ttl=15*60_000,day=24*60*60_000;
const deliverResetRef=makeFunctionReference<"action",{email:string}>("cupilupiPasswords:deliverReset");
const issueResetRef=makeFunctionReference<"mutation",{email:string},string|null>("cupilupiPasswords:issueReset");
const mailbox=()=>emailAddress(process.env.CUPILUPI_RESET_RECIPIENT??"");

// Revoke access to this parent only. Children's own sessions remain valid.
async function replacePassword(ctx:MutationCtx,parent:Doc<"cupilupiParentLogin">,password:string,now:number) {
  const saved=await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword,
    {userId:parent.userId,password,minimumLength:12});
  if(!saved.success)throw new Error("Cannot replace parent password");
  const sessions=await ctx.runQuery(components.auth.public.listSessions,{userId:parent.userId});
  if(sessions.length)await ctx.runMutation(components.auth.public.revokeSessions,{sessionIds:sessions.map(s=>s.sessionId)});
  await ctx.db.patch(parent._id,{failures:0,windowStart:now});
  const latest=await ctx.db.query("cupilupiParentReset").withIndex("by_user",q=>q.eq("userId",parent.userId)).unique();
  if(latest&&latest.usedAt===undefined)await ctx.db.patch(latest._id,{usedAt:now});
}

export const changeParentPassword=mutation({
  args:{currentPassword:v.string(),newPassword:v.string()},
  handler:async(ctx,{currentPassword,newPassword})=>{
    if(!validPassword(newPassword)||newPassword===currentPassword)return {status:"invalid" as const};
    const userId=await getAuthUserId(ctx,components.auth);
    if(!userId||!validPassword(currentPassword))return {status:"forbidden" as const};
    const parent=await ctx.db.query("cupilupiParentLogin").withIndex("by_user",q=>q.eq("userId",userId)).unique();
    if(!parent)return {status:"forbidden" as const};
    const now=Date.now(),reset=parent.windowStart+ttl<=now,attempts=reset?0:parent.failures;
    if(attempts>=8)return {status:"rate" as const};
    const verified=await ctx.runMutation(components.authPassword.public.verifyPassword,{userId,password:currentPassword});
    if(!verified.success){
      if(verified.userError.error==="RATE_LIMITED")return {status:"rate" as const};
      await ctx.db.patch(parent._id,{failures:attempts+1,windowStart:reset?now:parent.windowStart});
      return {status:"password" as const};
    }
    await replacePassword(ctx,parent,newPassword,now);
    return {status:"changed" as const};
  },
});

export const requestParentReset=mutation({
  args:{email:v.string()},
  handler:async(ctx,{email:raw})=>{
    const normalized=emailAddress(raw);
    // Initial migration is intentionally limited to the configured existing
    // verified mailbox. Never tell the browser whether an account exists.
    if(!normalized||normalized!==mailbox()||!resetMailConfig(process.env))return accepted();
    const parent=await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",normalized)).unique();
    if(!parent)return accepted();
    const now=Date.now();
    const quota=await ctx.db.query("cupilupiParentReset").withIndex("by_user",q=>q.eq("userId",parent.userId)).unique();
    if(quota&&((quota.expiresAt>now&&quota.usedAt===undefined)||(quota.windowStart+day>now&&quota.requestCount>=3)))
      return accepted();
    const lock=await ctx.db.query("cupilupiParentResetQueue").withIndex("by_user",q=>q.eq("userId",parent.userId)).unique();
    if(lock&&lock.lastEnqueuedAt+60_000>now)return accepted();
    if(lock)await ctx.db.patch(lock._id,{lastEnqueuedAt:now});
    else await ctx.db.insert("cupilupiParentResetQueue",{userId:parent.userId,lastEnqueuedAt:now});
    await ctx.scheduler.runAfter(0,deliverResetRef,{email:normalized});
    return accepted();
  },
});

export const issueReset=internalMutation({
  args:{email:v.string()},
  handler:async(ctx,{email})=>{
    if(process.env.CUPILUPI_PARENT_RESET_ENABLED!=="1"||email!==mailbox())return null;
    const parent=await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",email)).unique();
    if(!parent)return null;
    const now=Date.now();
    const before=await ctx.db.query("cupilupiParentReset").withIndex("by_user",q=>q.eq("userId",parent.userId)).unique();
    const sameDay=!!before&&before.windowStart+day>now;
    if((before&&before.expiresAt>now&&before.usedAt===undefined)||(sameDay&&before.requestCount>=3))return null;
    const proof=hex(crypto.getRandomValues(new Uint8Array(32)));
    const fields={digest:await hash(proof),expiresAt:now+ttl,windowStart:sameDay?before.windowStart:now,
      requestCount:sameDay?before.requestCount+1:1,usedAt:undefined};
    if(before)await ctx.db.patch(before._id,fields);
    else await ctx.db.insert("cupilupiParentReset",{...fields,userId:parent.userId});
    return proof;
  },
});

export const deliverReset=internalAction({
  args:{email:v.string()},
  handler:async(ctx,{email})=>{
    const config=resetMailConfig(process.env);
    if(!config||email!==mailbox())return;
    const proof=await ctx.runMutation(issueResetRef,{email});
    if(!proof)return;
    try{await sendParentResetMail(config,{email,proof},fetch);}
    catch{/* No automatic retry or user-facing account enumeration. */}
  },
});

export const resetParentPassword=mutation({
  args:{proof:v.string(),newPassword:v.string()},
  handler:async(ctx,{proof,newPassword})=>{
    if(process.env.CUPILUPI_PARENT_RESET_ENABLED!=="1"||!accurateProof.test(proof)||!validPassword(newPassword))
      return {status:"invalid_reset" as const};
    const digest=await hash(proof);
    const grant=await ctx.db.query("cupilupiParentReset").withIndex("by_digest",q=>q.eq("digest",digest)).unique();
    const now=Date.now();
    if(!grant||grant.usedAt!==undefined||now>=grant.expiresAt)return {status:"invalid_reset" as const};
    const parent=await ctx.db.query("cupilupiParentLogin").withIndex("by_user",q=>q.eq("userId",grant.userId)).unique();
    if(!parent||parent.email!==mailbox())return {status:"invalid_reset" as const};
    await replacePassword(ctx,parent,newPassword,now);
    return {status:"changed" as const};
  },
});
