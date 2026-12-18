import { defineTable } from "convex/server";
import { v } from "convex/values";

export const cupilupiFamilyTables = {
  cupilupiParentEnrollment: defineTable({
    ticketHash:v.string(), sourceParent:v.string(), fingerprint:v.string(), email:v.string(),
    expiresAt:v.number(), usedAt:v.optional(v.number())
  }).index("by_ticket",["ticketHash"]).index("by_email",["email"]),
  // Legacy fixture table. New previews do not write provisional users.
  cupilupiSignupPending: defineTable({
    userId:v.id("users"),email:v.string(),browserHash:v.string(),emailProofHash:v.string(),
    expiresAt:v.number(),failures:v.number(),usedAt:v.optional(v.number())
  }).index("by_browser",["browserHash"]).index("by_email_proof",["emailProofHash"]),
  cupilupiSignupDrafts: defineTable({
    email:v.string(),browserHash:v.string(),emailProofHash:v.string(),passwordHash:v.string(),
    expiresAt:v.number(),removeAt:v.number(),confirmedAt:v.optional(v.number()),failures:v.number(),
    loginWindow:v.optional(v.number()),loginFailures:v.optional(v.number()),
  }).index("by_browser",["browserHash"]).index("by_email_proof",["emailProofHash"])
    .index("by_email_and_confirmation",["email","confirmedAt"]).index("by_removal",["removeAt"]),
  cupilupiSignupThrottle: defineTable({
    key:v.string(),windowStart:v.number(),lastAt:v.number(),attempts:v.number(),
  }).index("by_key",["key"]).index("by_last",["lastAt"]),
  cupilupiParentResetQueue: defineTable({
    userId:v.id("users"), lastEnqueuedAt:v.number(),
  }).index("by_user",["userId"]),
  cupilupiParentReset: defineTable({
    userId:v.id("users"), digest:v.string(), expiresAt:v.number(),
    windowStart:v.number(), requestCount:v.number(), usedAt:v.optional(v.number())
  }).index("by_user",["userId"]).index("by_digest",["digest"]),
  cupilupiChildLogin: defineTable({
    login:v.string(), childId:v.id("cupilupiChildren"), userId:v.id("users"),
    failures:v.number(), windowStart:v.number(),
  }).index("by_login",["login"]).index("by_child",["childId"]),
  cupilupiParentLogin: defineTable({
    email:v.string(), userId:v.id("users"), failures:v.number(), windowStart:v.number(),
  }).index("by_email",["email"]).index("by_user",["userId"]),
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
