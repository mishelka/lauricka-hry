import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { carrySchoolGames, validateFamilyBackupProgress } from "./cupilupiRules/familyBackupProgress.mjs";
import { canUpdateProgress, mergedArithmeticMath, numberProgressFields } from "./cupilupiRules/preschoolProgress.mjs";

export async function promoteFamilyRows(ctx:MutationCtx,{guardianId,sourceParent,fingerprint}:{
  guardianId:Id<"users">,sourceParent:string,fingerprint:string,
}) {
    // Operations only: the caller must have independently verified the source
    // parent's identity against this target account. Neither email nor a child
    // profile ID supplied by the browser can establish account ownership.
    if (!await ctx.db.get(guardianId)) throw new Error("Missing verified target guardian");
    const stage = await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent", q => q.eq("sourceParent", sourceParent)).unique();
    if (!stage || stage.fingerprint !== fingerprint) throw new Error("Invalid migration receipt");

    const bound = await ctx.db.query("cupilupiFamilies").withIndex("by_source_parent",
      q => q.eq("sourceParent", sourceParent)).unique();
    if (bound) {
      if (bound.guardianId !== guardianId || bound.importFingerprint !== fingerprint)
        throw new Error("Source family already bound");
      return { status:"unchanged" as const, familyId:bound._id };
    }
    const existing = await ctx.db.query("cupilupiFamilies").withIndex("by_guardian",
      q => q.eq("guardianId", guardianId)).unique();
    if (existing) throw new Error("Target guardian already has a family");

    const familyId = await ctx.db.insert("cupilupiFamilies", {guardianId,sourceParent,importFingerprint:fingerprint});
    for (const child of stage.children) {
      const childId = await ctx.db.insert("cupilupiChildren",{ familyId,sourceKey:child.sourceKey,
        sourceKind:child.sourceKind,profile:child.profile,settings:child.settings });
      await ctx.db.insert("cupilupiChildProgress",{childId,revision:child.revision,progress:child.progress});
    }
    return { status:"promoted" as const, familyId };
}
export const promoteFamily=internalMutation({
  args:{guardianId:v.id("users"),sourceParent:v.string(),fingerprint:v.string()},
  handler:promoteFamilyRows,
});

// Compare the staged fingerprint against what was actually promoted. This
// is an operator-only pre-cutover check: after legitimate real play, any
// newer state is reported as changed, never repaired or overwritten.
export const verifyPromotedFamily = internalQuery({
  args: { sourceParent: v.string(), fingerprint: v.string() },
  handler: async (ctx,{sourceParent,fingerprint}) => {
    const different={status:"different" as const};
    const staged=await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent",q=>q.eq("sourceParent",sourceParent)).unique();
    if(!staged||staged.fingerprint!==fingerprint)return different;
    const family=await ctx.db.query("cupilupiFamilies")
      .withIndex("by_source_parent",q=>q.eq("sourceParent",sourceParent)).unique();
    if(!family)return {status:"not-promoted" as const};
    if(family.importFingerprint!==fingerprint||!(await ctx.db.get(family.guardianId)))return different;
    const children=await ctx.db.query("cupilupiChildren")
      .withIndex("by_family",q=>q.eq("familyId",family._id)).take(13);
    if(children.length!==staged.children.length)return different;
    const expected=new Map(staged.children.map(value=>[value.sourceKey,value]));
    for(const child of children){
      const source=expected.get(child.sourceKey);
      if(!source||source.sourceKind!==child.sourceKind||source.profile!==child.profile||source.settings!==child.settings)return different;
      expected.delete(child.sourceKey);
      const scores=await ctx.db.query("cupilupiChildProgress")
        .withIndex("by_child",q=>q.eq("childId",child._id)).take(2);
      if(scores.length!==1||source.revision!==scores[0].revision||source.progress!==scores[0].progress)return different;
    }
    return expected.size?different:{status:"verified" as const,childCount:children.length};
  },
});

async function visibleChild(ctx: QueryCtx, child: Doc<"cupilupiChildren">) {
  const who = await getAuthUserId(ctx);
  if (!who) return false;
  if (child.childUserId === who && child.childConsentAt !== undefined) return true;
  return (await ctx.db.get(child.familyId))?.guardianId === who;
}

export const guardianChildren = query({
  args: {},
  handler: async ctx => {
    const who = await getAuthUserId(ctx);
    if (!who) return [];
    const family = await ctx.db.query("cupilupiFamilies")
      .withIndex("by_guardian",q=>q.eq("guardianId",who)).unique();
    if (!family) return [];
    const children = await ctx.db.query("cupilupiChildren")
      .withIndex("by_family",q=>q.eq("familyId",family._id)).take(12);
    return Promise.all(children.map(async ({_id,profile,settings,sourceKind})=>{
      const credential=await ctx.db.query("cupilupiChildLogin").withIndex("by_child",q=>q.eq("childId",_id)).unique();
      return {id:_id,profile,settings,sourceKind,pinUsername:credential?.login??null};
    }));
  }
});

export const childProgress = query({
  args: { childId: v.id("cupilupiChildren") },
  handler: async (ctx,{childId}) => {
    const child = await ctx.db.get(childId);
    if (!child || !await visibleChild(ctx,child)) return null;
    const value = await ctx.db.query("cupilupiChildProgress")
      .withIndex("by_child",q=>q.eq("childId",childId)).unique();
    return value && {revision:value.revision,progress:value.progress};
  }
});

// Auth provisioning calls this only after confirming guardian consent and verifying
// the newly created child credential. An existing alias is never silently reassigned.
export const bindConsentedChild = internalMutation({
  args: { childId: v.id("cupilupiChildren"), guardianId: v.id("users"), childUserId: v.id("users") },
  handler: async (ctx, { childId, guardianId, childUserId }) => {
    const child = await ctx.db.get(childId);
    if (!child || (await ctx.db.get(child.familyId))?.guardianId !== guardianId
      || guardianId === childUserId || !await ctx.db.get(childUserId)) throw new Error("Unverified child binding");
    const ownFamily = await ctx.db.query("cupilupiFamilies")
      .withIndex("by_guardian", q => q.eq("guardianId", childUserId)).unique();
    if (ownFamily) throw new Error("A guardian credential cannot be linked as a child");
    const owned = await ctx.db.query("cupilupiChildren")
      .withIndex("by_child_user", q => q.eq("childUserId", childUserId)).unique();
    if ((owned && owned._id !== childId) || (child.childUserId && child.childUserId !== childUserId))
      throw new Error("Child credential already bound");
    if (child.childConsentAt === undefined) await ctx.db.patch(childId,{childUserId,childConsentAt:Date.now()});
  },
});

const maxProgressBytes = 64 * 1024;
const parseProgress = (text: string) => {
  if (new TextEncoder().encode(text).length > maxProgressBytes) return null;
  try { return validateFamilyBackupProgress(JSON.parse(text)); } catch { return null; }
};

export const saveChildProgress = mutation({
  args: {childId:v.id("cupilupiChildren"),expectedRevision:v.number(),progress:v.string()},
  handler: async (ctx,{childId,expectedRevision,progress}) => {
    const who = await getAuthUserId(ctx);
    const child = who && await ctx.db.get(childId);
    if (!child || child.childUserId !== who || child.childConsentAt === undefined) return {status:"forbidden" as const};
    const current = await ctx.db.query("cupilupiChildProgress")
      .withIndex("by_child",q=>q.eq("childId",childId)).unique();
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER)
      return {status:"invalid" as const};
    if (!current || current.revision !== expectedRevision) return {status:"stale" as const};
    const before = parseProgress(current.progress), next = parseProgress(progress);
    if (!before || !next || canUpdateProgress(before,next)) return {status:"invalid" as const};
    const merged = validateFamilyBackupProgress({
      ...next,
      math:{...next.math,...mergedArithmeticMath(before.math.facts,next.math.facts)},
      ...numberProgressFields(before.numbers,next.numbers),
      ...carrySchoolGames(before.games,next.games),
    });
    if (!merged) return {status:"invalid" as const};
    const serialized = JSON.stringify(merged);
    if (new TextEncoder().encode(serialized).length > maxProgressBytes) return {status:"invalid" as const};
    await ctx.db.patch(current._id,{revision:expectedRevision+1,progress:serialized});
    return {status:"saved" as const,revision:expectedRevision+1};
  },
});
