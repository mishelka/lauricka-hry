import {getAuthUserId} from "@convex-dev/auth/server";
import {v} from "convex/values";
import {components} from "./_generated/api";
import {mutation} from "./_generated/server";
import {validateFamilyBackupProgress} from "./cupilupiRules/familyBackupProgress.mjs";

declare const process:{env:Record<string,string|undefined>};
const maxChildren=12;
const reauthWindow=15*60_000;
const empty=validateFamilyBackupProgress({
  version:1,letters:{lower:{},upper:{}},
  math:{consecutiveRounds:0,minus:0,minusUnlocked:false,plus:0},
  miniFlowers:null,recentGames:[],
});
if(!empty)throw new Error("Invalid initial CupiLupi progress");
const initialProgress=JSON.stringify(empty);

// Only the active parent may create the profile. PIN setup remains a separate
// explicitly consented operation. There is no import, overwrite or legacy write.
export const addChild=mutation({
  args:{
    requestId:v.string(),guardianPassword:v.string(),displayName:v.string(),
    dateOfBirth:v.union(v.string(),v.null()),
    grade:v.union(v.literal("preschool"),v.literal("1"),v.literal("2"),v.literal("3")),
    gender:v.union(v.literal("unspecified"),v.literal("girl"),v.literal("boy")),
  },
  handler:async(ctx,{requestId,guardianPassword,displayName:raw,dateOfBirth,grade,gender})=>{
    if(process.env.CUPILUPI_ADD_CHILD_ENABLED!=="1")return {status:"unavailable" as const};
    const guardianId=await getAuthUserId(ctx,components.auth);
    if(!guardianId)return {status:"forbidden" as const};
    const guardian=await ctx.db.query("cupilupiParentLogin").withIndex("by_user",q=>q.eq("userId",guardianId)).unique();
    const family=await ctx.db.query("cupilupiFamilies").withIndex("by_guardian",q=>q.eq("guardianId",guardianId)).unique();
    if(!guardian||!family)return {status:"forbidden" as const};
    const displayName=raw.normalize("NFC").trim();
    if(!/^[a-f0-9]{32}$/.test(requestId)||raw.length>100||!displayName||
       [...displayName].length>24||/[\p{Cc}\p{Cf}<>@]/u.test(raw))return {status:"invalid" as const};
    if(dateOfBirth!==null){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)||dateOfBirth<"1900-01-01"||
         dateOfBirth>new Date().toISOString().slice(0,10))return {status:"invalid" as const};
      const day=new Date(dateOfBirth+"T00:00:00Z");
      if(!Number.isFinite(+day)||day.toISOString().slice(0,10)!==dateOfBirth)return {status:"invalid" as const};
    }
    const now=Date.now(),reset=guardian.windowStart+reauthWindow<=now,attempts=reset?0:guardian.failures;
    if(guardianPassword.length<12||guardianPassword.length>128)return {status:"password" as const};
    if(attempts>=8)return {status:"rate" as const};
    const checked=await ctx.runMutation(components.authPassword.public.verifyPassword,{userId:guardianId,password:guardianPassword});
    if(!checked.success){
      if(checked.userError.error==="RATE_LIMITED")return {status:"rate" as const};
      await ctx.db.patch(guardian._id,{failures:attempts+1,windowStart:reset?now:guardian.windowStart});
      return {status:"password" as const};
    }
    await ctx.db.patch(guardian._id,{failures:0,windowStart:now});
    const sourceKey="new-profile:"+requestId;
    const children=await ctx.db.query("cupilupiChildren").withIndex("by_family",q=>q.eq("familyId",family._id)).take(maxChildren);
    // Convex's serializable transaction prevents concurrent inserts with the same
    // request ID from producing a duplicate. The caller should reuse it on retry.
    const prior=children.find(item=>item.sourceKey===sourceKey);
    if(prior)return {status:"unchanged" as const,childId:prior._id};
    if(children.length>=maxChildren)return {status:"limit" as const};
    const childId=await ctx.db.insert("cupilupiChildren",{
      familyId:family._id,sourceKey,sourceKind:"account-child",
      profile:JSON.stringify({displayName,dateOfBirth,grade,gender}),settings:null,
    });
    await ctx.db.insert("cupilupiChildProgress",{childId,revision:0,progress:initialProgress});
    return {status:"created" as const,childId};
  },
});
