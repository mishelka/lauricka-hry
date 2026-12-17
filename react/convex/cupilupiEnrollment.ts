import { v, type ObjectType } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { importRecord } from "./cupilupiImportFields";
import { stageFamilyRows } from "./cupilupiImport";

export const emailAddress = (email: string) => {
  const clean=email.trim().normalize("NFC").toLowerCase();
  return clean.length<=254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean) ? clean : null;
};
const hash64=/^[a-f0-9]{64}$/;

// Only the already authenticated, owner-verified migration flow can issue this
// grant. Clients cannot supply a parent role, email or destination user ID.
const fields={ticketHash:v.string(),sourceParent:v.string(),fingerprint:v.string(),email:v.string()};
export async function issueParentEnrollmentRows(ctx:MutationCtx,{ticketHash,sourceParent,fingerprint,email:raw}:ObjectType<typeof fields>) {
    const email=emailAddress(raw);
    if (!email || !hash64.test(ticketHash) || !hash64.test(fingerprint)) throw new Error("Invalid enrollment");
    const stage=await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent",q=>q.eq("sourceParent",sourceParent)).unique();
    if (!stage || stage.fingerprint!==fingerprint) throw new Error("Missing verified source");
    const existing=await ctx.db.query("cupilupiParentEnrollment")
      .withIndex("by_ticket",q=>q.eq("ticketHash",ticketHash)).unique();
    if(existing) {
      if(existing.email===email&&existing.sourceParent===sourceParent&&existing.fingerprint===fingerprint)return;
      throw new Error("Enrollment already issued");
    }
    await ctx.db.insert("cupilupiParentEnrollment",{ticketHash,sourceParent,fingerprint,email,expiresAt:Date.now()+10*60_000});
}
export const issueParentEnrollment=internalMutation({args:fields,handler:issueParentEnrollmentRows});

export const receiveFamilyMigration=internalMutation({
  args:{manifest:v.object(importRecord),email:v.string(),ticketHash:v.string()},
  handler:async(ctx,{manifest,email,ticketHash})=>{
    const receipt=await stageFamilyRows(ctx,manifest);
    await issueParentEnrollmentRows(ctx,{ticketHash,email,sourceParent:manifest.sourceParent,fingerprint:manifest.fingerprint});
    return receipt;
  },
});
