import { v, type ObjectType } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, internalQuery } from "./_generated/server";

import { importRecord } from "./cupilupiImportFields";

function normalizeObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeObject);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([k, entry]) => [k, normalizeObject(entry)]));
}

function normalizeJson(input: string): string {
  const value = JSON.parse(input);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Missing migration record");
  return JSON.stringify(normalizeObject(value));
}

const fingerprintOf = async (value: string) => {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

export async function stageFamilyRows(ctx:MutationCtx,{sourceParent,fingerprint,children}:ObjectType<typeof importRecord>,replaces?:string) {
    if(replaces!==undefined&&!/^[a-f0-9]{64}$/.test(replaces))throw new Error("Invalid previous receipt");
    if (!/^[\w-]{1,160}$/.test(sourceParent) || !/^[a-f0-9]{64}$/.test(fingerprint)
      || children.length < 1 || children.length > 12) throw new Error("Invalid migration manifest");
    const keys = new Set<string>();
    const sorted = children.map((child) => {
      if (!/^[\w-]{1,160}$/.test(child.sourceKey) || keys.has(child.sourceKey)
        || !Number.isSafeInteger(child.revision) || child.revision < 1) throw new Error("Invalid child record");
      keys.add(child.sourceKey);
      return {
        sourceKey: child.sourceKey, sourceKind: child.sourceKind, revision: child.revision,
        profile: normalizeJson(child.profile), progress: normalizeJson(child.progress),
        settings: child.settings === null ? null : normalizeJson(child.settings)
      };
    }).sort((a,b) => a.sourceKey < b.sourceKey ? -1 : 1);
    const encoded = JSON.stringify({sourceParent,children:sorted});
    if (new TextEncoder().encode(encoded).byteLength > 600_000) throw new Error("Migration manifest exceeds limit");
    if (await fingerprintOf(encoded) !== fingerprint) throw new Error("Migration manifest mismatch");
    const existing = await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent", (q) => q.eq("sourceParent", sourceParent)).unique();
    if(replaces!==undefined){
      // An operator may update only an unpromoted staging row, with the
      // exact previous receipt and the same original sources. Never touch
      // the live family, existing child accounts or the source store.
      const promoted=await ctx.db.query("cupilupiFamilies")
        .withIndex("by_source_parent",q=>q.eq("sourceParent",sourceParent)).unique();
      if(promoted)throw new Error("Migration is already promoted");
      if(!existing)throw new Error("Previous staged receipt does not match");
      if(existing.fingerprint===fingerprint)return {status:"unchanged" as const,fingerprint,childCount:sorted.length};
      if(existing.fingerprint!==replaces)throw new Error("Previous staged receipt does not match");
      const prior=new Map(existing.children.map(child=>[child.sourceKey,child]));
      if(prior.size!==sorted.length||sorted.some(child=>{
        const current=prior.get(child.sourceKey);
        return !current||child.sourceKind!==current.sourceKind||child.revision<current.revision||
          child.revision===current.revision&&child.progress!==current.progress;
      }))throw new Error("Refusing to replace staged child identities or regress progress");
      await ctx.db.patch(existing._id,{fingerprint,children:sorted});
      return {status:"restaged" as const,fingerprint,childCount:sorted.length};
    }
    if (existing) {
      if (existing.fingerprint !== fingerprint) throw new Error("Migration already staged");
      return { status: "unchanged" as const, fingerprint, childCount: sorted.length };
    }
    await ctx.db.insert("cupilupiImportInbox", {sourceParent,fingerprint,children:sorted});
    return { status: "staged" as const, fingerprint, childCount: sorted.length };
}
export const stageFamily=internalMutation({args:importRecord,handler:stageFamilyRows});
export const replaceUnpromotedStage=internalMutation({
  args:{manifest:v.object(importRecord),previousFingerprint:v.string()},
  handler:(ctx,{manifest,previousFingerprint})=>stageFamilyRows(ctx,manifest,previousFingerprint),
});


export const stagedReceipt = internalQuery({
  args: {sourceParent: v.string()},
  handler: async (ctx,{sourceParent}) => {
    const row = await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent", (q) => q.eq("sourceParent",sourceParent)).unique();
    return row && { fingerprint:row.fingerprint, childCount:row.children.length };
  }
});
