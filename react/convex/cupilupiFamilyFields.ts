import { defineTable } from "convex/server";
import { v } from "convex/values";

export const cupilupiFamilyTables = {
  cupilupiFamilies: defineTable({
    guardianId: v.id("users"), sourceParent: v.string(), importFingerprint: v.string(),
  }).index("by_guardian", ["guardianId"]).index("by_source_parent", ["sourceParent"]),
  cupilupiChildren: defineTable({
    familyId: v.id("cupilupiFamilies"), sourceKey: v.string(),
    sourceKind: v.union(v.literal("account-child"), v.literal("linked-tablet")),
    profile: v.string(), settings: v.union(v.string(), v.null()),
    childUserId: v.optional(v.id("users")),
    childConsentAt: v.optional(v.number()),
  }).index("by_family", ["familyId"]).index("by_child_user", ["childUserId"]),
  cupilupiChildProgress: defineTable({
    childId: v.id("cupilupiChildren"), revision: v.number(), progress: v.string(),
  }).index("by_child", ["childId"]),
};
