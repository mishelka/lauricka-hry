import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

export const promoteFamily = internalMutation({
  args: { guardianId: v.id("users"), sourceParent: v.string(), fingerprint: v.string() },
  handler: async (ctx, { guardianId, sourceParent, fingerprint }) => {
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
});

async function visibleChild(ctx: QueryCtx, child: Doc<"cupilupiChildren">) {
  const who = await getAuthUserId(ctx);
  if (!who) return false;
  if (child.childUserId === who) return true;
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
    return children.map(({_id,profile,settings})=>({id:_id,profile,settings}));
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
