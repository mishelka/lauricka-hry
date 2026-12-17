import { v } from "convex/values";
import { defineTable } from "convex/server";

const children = v.array(v.object({
  sourceKey: v.string(),
  sourceKind: v.union(v.literal("account-child"), v.literal("linked-tablet")),
  revision: v.number(),
  profile: v.string(),
  progress: v.string(),
  settings: v.union(v.string(), v.null()),
}));
export const importRecord = {
  sourceParent: v.string(),
  fingerprint: v.string(),
  children,
} as const;

// This is a private migration inbox, not the live gameplay database. Do not copy
// credentials or sessions here; ordinary player clients cannot call these functions.
export const cupilupiImportTable = defineTable(importRecord)
  .index("by_source_parent", ["sourceParent"]);
