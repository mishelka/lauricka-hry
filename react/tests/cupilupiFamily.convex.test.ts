import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { registerCore, sessionIdentity } from "@convex-dev/auth/test";
import { registerPassword } from "@convex-dev/auth/components/password/test";
import { registerUsername } from "@convex-dev/auth/components/username/test";
import { createHash, createHmac } from "node:crypto";
import schema from "../convex/schema";
import {buildSignupPreviewMail,registrationRemovalAt} from "../convex/cupilupiSignupPreview";
import type { Id } from "../convex/_generated/dataModel";

const modules = import.meta.glob("../convex/**/*.ts");
const baseProgress = {letters:{lower:{},upper:{}},math:{consecutiveRounds:0,minus:0,minusUnlocked:false,plus:0},
  miniFlowers:null,recentGames:[],version:1};
const snapshot = {
  sourceParent:"fixture-source-guardian",
  children:[
    {sourceKey:"fixture-a",sourceKind:"account-child",revision:2,
      profile:'{"name":"Fixture A"}',progress:JSON.stringify({games:{player:{yi:{bestStars:5},cudzie:{bestStars:5,levelStars:[5,3,2],levelPlays:[4,2]},adaptivneOpakovanie:{adaptive:{'multiply-4-7':{correct:4,wrong:2,streak:4,masteryTarget:3}}}}},...baseProgress}),settings:null},
    {sourceKey:"fixture-b",sourceKind:"linked-tablet",revision:4,
      profile:'{"name":"Fixture B"}',progress:JSON.stringify({...baseProgress,numbers:{5:3}}),settings:'{"theme":"blue"}'},
  ],
};
const canonical = (x: unknown): unknown => {
  if (Array.isArray(x)) return x.map(canonical);
  if (!x || typeof x !== "object") return x;
  return Object.fromEntries(Object.keys(x).sort().map(key=>[key,canonical((x as Record<string,unknown>)[key])]));
};
for(const child of snapshot.children) child.progress=JSON.stringify(canonical(JSON.parse(child.progress)));
const fingerprint=createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
beforeEach(() => {
  vi.stubEnv("PORTABLE_PIN_PEPPER", "ae".repeat(32));
  vi.stubEnv("CONVEX_CLOUD_URL", "https://family-fixture.convex.cloud");
});
afterEach(() => vi.unstubAllEnvs());

describe("Convex family progress boundaries", () => {
  it("preserves both revisions, only exposes them to the bound guardian, and refuses rebinding", async () => {
    const t=convexTest(schema,modules);
    registerCore(t);
    registerPassword(t);
    registerPassword(t,"portablePinPassword");
    registerUsername(t);
    const owner=await t.mutation(anyApi.auth.createPortablePinAccount,{username:"fixture guardian",password:"7352"});
    const other=await t.mutation(anyApi.auth.createPortablePinAccount,{username:"fixture unrelated",password:"3749"});
    if (owner.status!=="complete" || other.status!=="complete") throw new Error("Missing fixture identity");
    const guardian=t.withIdentity(sessionIdentity(owner.tokens));
    const stranger=t.withIdentity(sessionIdentity(other.tokens));
    const guardianId=owner.tokens.userId;
    const sourceParent=snapshot.sourceParent;
    await t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,fingerprint});
    const verifyPromotion=()=>t.query(anyApi.cupilupiFamily.verifyPromotedFamily,{sourceParent,fingerprint});
    expect(await verifyPromotion()).toEqual({status:"not-promoted"});
    expect(await t.query(anyApi.cupilupiFamily.verifyPromotedFamily,{sourceParent,fingerprint:"0".repeat(64)})).toEqual({status:"different"});
    await expect(t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint:"0".repeat(64)}))
      .rejects.toThrow("Invalid migration receipt");
    expect(await guardian.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
    const promoted=await t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint});
    expect(promoted.status).toBe("promoted");
    expect(await verifyPromotion()).toEqual({status:"verified",childCount:2});
    const children=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
    expect(children).toHaveLength(2);
    for(const child of children){
      const recorded=snapshot.children.find(f=>f.profile===child.profile)!;
      expect(child.settings).toBe(recorded.settings);
      const arg={childId:child.id};
      expect(await guardian.query(anyApi.cupilupiFamily.childProgress,arg)).toEqual({revision:recorded.revision,progress:recorded.progress});
      expect(await stranger.query(anyApi.cupilupiFamily.childProgress,arg)).toBeNull();
      expect(await t.query(anyApi.cupilupiFamily.childProgress,arg)).toBeNull();
    }
    expect(await stranger.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
    const profileA=children.find((child:any)=>child.profile===snapshot.children[0].profile);
    const profileB=children.find((child:any)=>child.profile===snapshot.children[1].profile);
    const bindArgs={childId:profileA.id,guardianId,childUserId:other.tokens.userId};
    const saveArgs={childId:profileA.id,expectedRevision:2,progress:JSON.stringify(baseProgress)};
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,saveArgs)).toEqual({status:"forbidden"});
    expect(await guardian.mutation(anyApi.cupilupiFamily.saveChildProgress,saveArgs)).toEqual({status:"forbidden"});
    await t.mutation(anyApi.cupilupiFamily.bindConsentedChild,bindArgs);
    expect(await stranger.query(anyApi.cupilupiFamily.childProgress,{childId:profileB.id})).toBeNull();
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,{...saveArgs,childId:profileB.id})).toEqual({status:"forbidden"});
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,{...saveArgs,expectedRevision:1})).toEqual({status:"stale"});
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,saveArgs)).toEqual({status:"saved",revision:3});
    expect(await verifyPromotion()).toEqual({status:"different"});
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,saveArgs)).toEqual({status:"stale"});
    const after=await guardian.query(anyApi.cupilupiFamily.childProgress,{childId:profileA.id});
    expect(after.revision).toBe(3);
    expect(JSON.parse(after.progress).games.player.yi.bestStars).toBe(5);
    const regressed={...baseProgress,games:{player:{yi:{bestStars:1},cudzie:{bestStars:1,levelStars:[1,4],levelPlays:[1]},
      adaptivneOpakovanie:{adaptive:{
        "multiply-4-7":{correct:0,wrong:3,streak:0},"divide-10-5":{correct:1,wrong:0,streak:1,masteryTarget:3},
      }}}}};
    expect(await stranger.mutation(anyApi.cupilupiFamily.saveChildProgress,{...saveArgs,expectedRevision:3,progress:JSON.stringify(regressed)}))
      .toEqual({status:"saved",revision:4});
    const retained=await guardian.query(anyApi.cupilupiFamily.childProgress,{childId:profileA.id});
    expect(JSON.parse(retained.progress).games.player).toEqual({yi:{bestStars:5},cudzie:{bestStars:5,levelStars:[5,4,2],levelPlays:[4,2]},
      adaptivneOpakovanie:{adaptive:{
        "multiply-4-7":{correct:4,wrong:3,streak:4,masteryTarget:3},
        "divide-10-5":{correct:1,wrong:0,streak:1,masteryTarget:3},
      }},
    });

    expect(await t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint}))
      .toEqual({status:"unchanged",familyId:promoted.familyId});
    await expect(t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId:other.tokens.userId,sourceParent,fingerprint}))
      .rejects.toThrow("Source family already bound");
  });
});

it("enrolls only through an attested single-use ticket, then issues a real owner session",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerPassword(t,"portablePinPassword");
  registerUsername(t);
  const email="parent-fixture@example.invalid";
  const password="A fixture password 886";
  const ticket="73".repeat(32);
  const ticketHash=createHash("sha256").update(ticket).digest("hex");
  const sourceParent=snapshot.sourceParent;
  await expect(t.mutation(anyApi.cupilupiEnrollment.issueParentEnrollment,{ticketHash,sourceParent,fingerprint,email}))
    .rejects.toThrow("Missing verified source");
  await t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,fingerprint});
  await t.mutation(anyApi.cupilupiEnrollment.issueParentEnrollment,{ticketHash,sourceParent,fingerprint,email});
  expect(await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket:"40".repeat(32),password}))
    .toMatchObject({status:"error",userError:{error:"INVALID_ENROLLMENT"}});
  const result=await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  if(result.status!=="complete")throw new Error("Enrollment failed");
  const authenticated=t.withIdentity(sessionIdentity(result.tokens));
  expect(await authenticated.query(anyApi.cupilupiFamily.guardianChildren,{})).toHaveLength(2);
  expect(await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password}))
    .toMatchObject({status:"error",userError:{error:"INVALID_ENROLLMENT"}});
  expect(await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password:"nonmatching fixture password"}))
    .toMatchObject({status:"error",userError:{error:"INVALID_CREDENTIALS"}});
  const login=await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password});
  expect(login.status).toBe("complete");
  expect(login.tokens.userId).toBe(result.tokens.userId);
  const family=await authenticated.query(anyApi.cupilupiFamily.guardianChildren,{});
  const pinArgs={childId:family[0].id,login:"fixture-child",pin:"5834",guardianPassword:password};
  expect(await t.mutation(anyApi.auth.setCupiLupiChildPin,pinArgs)).toMatchObject({status:"error"});
  expect(await authenticated.mutation(anyApi.auth.setCupiLupiChildPin,{...pinArgs,guardianPassword:"wrong fixture password"}))
    .toMatchObject({status:"error"});
  expect(await authenticated.mutation(anyApi.auth.setCupiLupiChildPin,pinArgs)).toEqual({status:"saved"});
  expect(await t.mutation(anyApi.auth.signInWithPortablePin,{username:pinArgs.login,password:pinArgs.pin}))
    .toMatchObject({status:"error"});
  expect(await t.mutation(anyApi.auth.signInCupiLupiChild,{login:pinArgs.login,pin:"2424"}))
    .toMatchObject({status:"error"});
  const child=await t.mutation(anyApi.auth.signInCupiLupiChild,{login:pinArgs.login,pin:pinArgs.pin});
  if(child.status!=="complete")throw new Error("Missing child session");
  const childSession=t.withIdentity(sessionIdentity(child.tokens));
  expect(await childSession.query(anyApi.auth.cupilupiSession,{})).toMatchObject({role:"child",childId:pinArgs.childId});
  expect(await childSession.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
  expect(await childSession.query(anyApi.cupilupiFamily.childProgress,{childId:family[1].id})).toBeNull();
  expect(await childSession.query(anyApi.cupilupiFamily.childProgress,{childId:family[0].id})).not.toBeNull();
  const target=family[0].id as Id<"cupilupiChildren">;
  const nonTarget=family[1].id as Id<"cupilupiChildren">;
  const before=await t.run(async ctx=>({
    child:await ctx.db.get(target),other:await ctx.db.get(nonTarget),
  }));
  if(!before.child)throw new Error("Missing fixture profile");
  const progress=await authenticated.query(anyApi.cupilupiFamily.childProgress,{childId:target});
  const edit={childId:target,guardianPassword:password,displayName:"  Skúšobná prezývka  ",
    dateOfBirth:"2016-02-29",grade:"3",gender:"girl"};
  const apply=(caller:Pick<typeof t,"mutation">,args=edit)=>caller.mutation(anyApi.auth.updateCupiLupiChildProfile,args);
  const second=await t.mutation(anyApi.auth.createPortablePinAccount,{username:"fixture other parent",password:"5386"});
  if(second.status!=="complete")throw new Error("Missing unrelated account");
  await t.run(async ctx=>{
    await ctx.db.insert("cupilupiFamilies",{guardianId:second.tokens.userId as Id<"users">,sourceParent:"other-source",importFingerprint:"e".repeat(64)});
    await ctx.db.insert("cupilupiParentLogin",{email:"other-fixture@example.invalid",userId:second.tokens.userId as Id<"users">,failures:0,windowStart:Date.now()});
  });
  expect(await apply(t)).toEqual({status:"forbidden"});
  expect(await apply(childSession)).toEqual({status:"forbidden"});
  expect(await apply(t.withIdentity(sessionIdentity(second.tokens)))).toEqual({status:"forbidden"});
  expect(await apply(authenticated,{...edit,dateOfBirth:"2017-02-29"})).toEqual({status:"invalid"});
  expect(await apply(authenticated,{...edit,guardianPassword:"incorrect test password"})).toEqual({status:"password"});
  expect(await t.run(ctx=>ctx.db.get(target))).toEqual(before.child);
  expect(await apply(authenticated)).toEqual({status:"rate"});
  // The password component permits five immediate verifications across sign-in,
  // PIN setup and edits, then replenishes at one per minute.
  const time=vi.spyOn(Date,"now").mockReturnValue(Date.now()+61_000);
  let edited;
  try{edited=await apply(authenticated);}finally{time.mockRestore();}
  expect(edited).toMatchObject({status:"saved",child:{id:target,pinUsername:pinArgs.login,settings:before.child.settings}});
  expect(JSON.parse(edited.child.profile)).toEqual({...JSON.parse(before.child.profile),displayName:"Skúšobná prezývka",
    dateOfBirth:"2016-02-29",grade:"3",gender:"girl"});
  expect(await t.run(ctx=>ctx.db.get(target))).toEqual({...before.child,profile:edited.child.profile});
  expect(await t.run(ctx=>ctx.db.get(nonTarget))).toEqual(before.other);
  expect(await authenticated.query(anyApi.cupilupiFamily.childProgress,{childId:target})).toEqual(progress);
  expect(await childSession.query(anyApi.auth.cupilupiSession,{})).toMatchObject({profile:edited.child.profile});

});


it("rejects a tampered transfer and stages both profiles and the grant only after signed delivery",async()=>{
  const t=convexTest(schema,modules);
  const key="73".repeat(32);
  vi.stubEnv("CUPILUPI_MIGRATION_KEY",key);
  const path="/internal/cupilupi/migration";
  const ticketHash="21".repeat(32);
  const email="parent-fixture@example.invalid";
  const stamp=String(Date.now());
  const manifest={...snapshot,fingerprint};
  const body=JSON.stringify({manifest,email,ticketHash});
  const tag=createHmac("sha256",Buffer.from(key,"hex")).update(stamp+"\n"+path+"\n"+body).digest("hex");
  const headers={"Content-Type":"application/json","X-Cupilupi-Sent-At":stamp,"X-Cupilupi-Signature":tag};
  const malformed=await t.fetch(path,{method:"POST",headers,body:body.replace(email,"other@example.invalid")});
  expect(malformed.status).toBe(403);
  expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:snapshot.sourceParent})).toBeNull();
  const result=await t.fetch(path,{method:"POST",headers,body});
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({status:"staged",fingerprint,childCount:2});
  const repeated=await t.fetch(path,{method:"POST",headers,body});
  expect(repeated.status).toBe(200);
  expect(await repeated.json()).toMatchObject({status:"unchanged",fingerprint,childCount:2});
});

it("re-stages only an unpromoted receipt and invalidates the old enrollment after new play",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerPassword(t,"portablePinPassword");
  registerUsername(t);
  const oldTicket="09".repeat(32),freshTicket="37".repeat(32),email="late-save@example.invalid";
  const ticketHash=(ticket:string)=>createHash("sha256").update(ticket).digest("hex");
  const password="A fixture password 886";
  const prepare=(manifest: typeof snapshot & {fingerprint:string},ticket:string)=>t.mutation(
    anyApi.cupilupiEnrollment.receiveFamilyMigration,{manifest,email,ticketHash:ticketHash(ticket)});
  const enroll=(ticket:string)=>t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  const stage=(manifest: typeof snapshot & {fingerprint:string},previousFingerprint=fingerprint)=>t.mutation(
    anyApi.cupilupiImport.replaceUnpromotedStage,{manifest,previousFingerprint});
  const fresh={...snapshot,children:snapshot.children.map((row,index)=>index?row:{...row,revision:row.revision+1,
    progress:JSON.stringify(canonical({...JSON.parse(row.progress),numbers:{4:2}}))})};
  const attachFingerprint=(value:typeof snapshot)=>({...value,fingerprint:createHash("sha256").update(JSON.stringify(value)).digest("hex")});
  const latest=attachFingerprint(fresh);
  await prepare({...snapshot,fingerprint},oldTicket);
  await expect(prepare(latest,freshTicket)).rejects.toThrow("Migration already staged");
  await expect(stage(latest,"a".repeat(64))).rejects.toThrow("Previous staged receipt does not match");
  await expect(stage(attachFingerprint({...fresh,children:[fresh.children[0]]}))).rejects.toThrow("staged child identities");
  await expect(stage(attachFingerprint({...fresh,children:[{...fresh.children[0],revision:snapshot.children[0].revision},fresh.children[1]]})))
    .rejects.toThrow("regress progress");
  expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:snapshot.sourceParent}))
    .toEqual({fingerprint,childCount:2});
  expect(await stage(latest)).toEqual({status:"restaged",fingerprint:latest.fingerprint,childCount:2});
  expect(await stage(latest)).toEqual({status:"unchanged",fingerprint:latest.fingerprint,childCount:2});
  expect(await enroll(oldTicket)).toMatchObject({status:"error",userError:{error:"INVALID_ENROLLMENT"}});
  expect(await t.run(ctx=>ctx.db.query("cupilupiFamilies").take(2))).toEqual([]);
  await prepare(latest,freshTicket);
  const result=await enroll(freshTicket);
  if(result.status!=="complete")throw new Error("Missing fresh enrollment");
  const guardian=t.withIdentity(sessionIdentity(result.tokens));
  const roster=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
  expect(roster).toHaveLength(2);
  for(const person of roster){
    const original=latest.children.find(child=>child.profile===person.profile)!;
    expect(await guardian.query(anyApi.cupilupiFamily.childProgress,{childId:person.id}))
      .toEqual({revision:original.revision,progress:original.progress});
  }
  await expect(stage({...snapshot,fingerprint},latest.fingerprint)).rejects.toThrow("already promoted");
  expect(await t.query(anyApi.cupilupiFamily.verifyPromotedFamily,{sourceParent:snapshot.sourceParent,fingerprint:latest.fingerprint}))
    .toEqual({status:"verified",childCount:2});
});

it("changes just the verified parent's password and revokes older parent sessions",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerPassword(t,"portablePinPassword");
  registerUsername(t);
  const email="parent-change@example.invalid",password="Original parent password 347",ticket="52".repeat(32);
  await t.mutation(anyApi.cupilupiEnrollment.receiveFamilyMigration,
    {manifest:{...snapshot,fingerprint},email,ticketHash:createHash("sha256").update(ticket).digest("hex")});
  const first=await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  const second=await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password});
  if(first.status!=="complete"||second.status!=="complete")throw new Error("Missing test sessions");
  const guardian=t.withIdentity(sessionIdentity(first.tokens));
  const otherSession=t.withIdentity(sessionIdentity(second.tokens));
  const kids=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
  const id=kids[0].id;
  expect(await guardian.mutation(anyApi.auth.setCupiLupiChildPin,
    {childId:id,login:"child-change",pin:"5834",guardianPassword:password})).toEqual({status:"saved"});
  const child=await t.mutation(anyApi.auth.signInCupiLupiChild,{login:"child-change",pin:"5834"});
  if(child.status!=="complete")throw new Error("Missing child session");
  const childScope=t.withIdentity(sessionIdentity(child.tokens));
  const args={currentPassword:password,newPassword:"Different parent password 935"};
  expect(await t.mutation(anyApi.cupilupiPasswords.changeParentPassword,args)).toEqual({status:"forbidden"});
  expect(await childScope.mutation(anyApi.cupilupiPasswords.changeParentPassword,args)).toEqual({status:"forbidden"});
  expect(await guardian.mutation(anyApi.cupilupiPasswords.changeParentPassword,{...args,currentPassword:"Wrong parent password 789"}))
    .toEqual({status:"password"});
  expect(await guardian.mutation(anyApi.cupilupiPasswords.changeParentPassword,args)).toEqual({status:"changed"});
  for(const scope of [guardian,otherSession]){
    expect(await scope.query(anyApi.auth.cupilupiSession,{})).toBeNull();
    expect(await scope.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
  }
  expect(await childScope.query(anyApi.auth.cupilupiSession,{})).toMatchObject({role:"child",childId:id});
  const fresh=await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password:args.newPassword});
  if(fresh.status!=="complete")throw new Error("Updated password did not establish a session");
  const allowAnotherAttempt=vi.spyOn(Date,"now").mockReturnValue(Date.now()+61_000);
  try{
    expect(await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password})).toMatchObject({status:"error"});
  }finally{allowAnotherAttempt.mockRestore();}
  expect(await t.withIdentity(sessionIdentity(fresh.tokens)).query(anyApi.cupilupiFamily.guardianChildren,{})).toHaveLength(2);
});

it("limits recovery to the verified mailbox and consumes the proof once",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerUsername(t);
  const email="parent-reset@example.invalid",password="Original parent password 789",ticket="48".repeat(32);
  vi.stubEnv("CUPILUPI_RESET_RECIPIENT",email);
  vi.stubEnv("CUPILUPI_PARENT_RESET_ENABLED","1");
  // No Gmail credentials; the public request must not schedule actual delivery.
  expect(await t.mutation(anyApi.cupilupiPasswords.requestParentReset,{email})).toEqual({status:"accepted"});
  expect(await t.mutation(anyApi.cupilupiPasswords.requestParentReset,{email:"unrelated@example.invalid"})).toEqual({status:"accepted"});
  await t.mutation(anyApi.cupilupiEnrollment.receiveFamilyMigration,
    {manifest:{...snapshot,fingerprint},email,ticketHash:createHash("sha256").update(ticket).digest("hex")});
  const prior=await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  if(prior.status!=="complete")throw new Error("Missing parent session");
  const existing=t.withIdentity(sessionIdentity(prior.tokens));
  expect(await t.mutation(anyApi.cupilupiPasswords.issueReset,{email:"unrelated@example.invalid"})).toBeNull();
  const proof=await t.mutation(anyApi.cupilupiPasswords.issueReset,{email});
  expect(proof).toMatch(/^[a-f0-9]{64}$/);
  expect(await t.mutation(anyApi.cupilupiPasswords.issueReset,{email})).toBeNull();
  const rows=await t.run(ctx=>ctx.db.query("cupilupiParentReset").collect());
  expect(rows).toHaveLength(1);
  expect(rows[0].digest).toBe(createHash("sha256").update(proof).digest("hex"));
  expect(JSON.stringify(rows)).not.toContain(proof);
  const newPassword="Replacement after recovery 897";
  expect(await t.mutation(anyApi.cupilupiPasswords.resetParentPassword,{proof:"34".repeat(32),newPassword})).toEqual({status:"invalid_reset"});
  expect(await t.mutation(anyApi.cupilupiPasswords.resetParentPassword,{proof,newPassword})).toEqual({status:"changed"});
  expect(await t.mutation(anyApi.cupilupiPasswords.resetParentPassword,{proof,newPassword})).toEqual({status:"invalid_reset"});
  expect(await existing.query(anyApi.auth.cupilupiSession,{})).toBeNull();
  const fresh=await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password:newPassword});
  if(fresh.status!=="complete")throw new Error("Recovered password did not establish a session");
  const bound=t.withIdentity(sessionIdentity(fresh.tokens));
  expect(await bound.query(anyApi.cupilupiFamily.guardianChildren,{})).toHaveLength(2);
  const expiring=await t.mutation(anyApi.cupilupiPasswords.issueReset,{email});
  const undo=vi.spyOn(Date,"now").mockReturnValue(Date.now()+15*60_000+100);
  try{
    expect(await t.mutation(anyApi.cupilupiPasswords.resetParentPassword,{proof:expiring,newPassword})).toEqual({status:"invalid_reset"});
  }finally{undo.mockRestore();}
});

it("creates only a new child after current parent password, reuses retries and preserves every existing save",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerPassword(t,"portablePinPassword");
  registerUsername(t);
  const email="parent-add-child@example.invalid",password="Current fixture guardian password",ticket="61".repeat(32);
  await t.mutation(anyApi.cupilupiEnrollment.receiveFamilyMigration,
    {manifest:{...snapshot,fingerprint},email,ticketHash:createHash("sha256").update(ticket).digest("hex")});
  const result=await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  if(result.status!=="complete")throw new Error("Missing parent session");
  const guardian=t.withIdentity(sessionIdentity(result.tokens));
  const before=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
  const read=(childId:Id<"cupilupiChildren">)=>guardian.query(anyApi.cupilupiFamily.childProgress,{childId});
  const old=await Promise.all(before.map((child:any)=>read(child.id)));
  const input={requestId:"62".repeat(16),displayName:"  Nový hráč  ",gender:"unspecified",
    grade:"preschool",dateOfBirth:"2019-02-28",guardianPassword:password};
  const add=anyApi.cupilupiChildren.addChild;
  expect(await guardian.mutation(add,input)).toEqual({status:"unavailable"});
  vi.stubEnv("CUPILUPI_ADD_CHILD_ENABLED","1");
  expect(await t.mutation(add,input)).toEqual({status:"forbidden"});
  expect(await guardian.mutation(add,{...input,dateOfBirth:"2019-02-29"})).toEqual({status:"invalid"});
  expect(await guardian.mutation(add,{...input,guardianPassword:"Wrong fixture guardian password"})).toEqual({status:"password"});
  expect(await guardian.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual(before);
  const results=await Promise.all([guardian.mutation(add,input),guardian.mutation(add,input)]);
  const [made]=results.filter(r=>r.status==="created");
  expect(made?.childId).toBeTruthy();
  expect(results.filter(r=>r.status==="unchanged")).toEqual([{status:"unchanged",childId:made.childId}]);
  const roster=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
  expect(roster).toHaveLength(3);
  const created=roster.find((r:any)=>r.id===made.childId);
  expect(created).toMatchObject({pinUsername:null,settings:null});
  expect(JSON.parse(created.profile)).toEqual({displayName:"Nový hráč",grade:"preschool",dateOfBirth:"2019-02-28",gender:"unspecified"});
  const score=await read(made.childId);
  expect(score.revision).toBe(0);
  expect(JSON.parse(score.progress)).toMatchObject(baseProgress);
  expect(roster.filter((r:any)=>r.id!==made.childId)).toEqual(before);
  expect(await Promise.all(before.map((child:any)=>read(child.id)))).toEqual(old);
  expect(await guardian.mutation(anyApi.auth.setCupiLupiChildPin,
    {childId:made.childId,login:"fixture-new-player",pin:"5834",guardianPassword:password})).toEqual({status:"saved"});
  const child=await t.mutation(anyApi.auth.signInCupiLupiChild,{login:"fixture-new-player",pin:"5834"});
  if(child.status!=="complete")throw new Error("Missing child session");
  const childScope=t.withIdentity(sessionIdentity(child.tokens));
  expect(await childScope.mutation(add,{...input,requestId:"63".repeat(16)})).toEqual({status:"forbidden"});
  expect(await childScope.query(anyApi.cupilupiFamily.childProgress,{childId:before[0].id})).toBeNull();
  expect(await childScope.query(anyApi.cupilupiFamily.childProgress,{childId:made.childId})).toEqual(score);
});

it("simulates parent signup, denies activation from the email link alone, and activates only once",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerUsername(t);
  const email="cupilupi-signup-parent@example.invalid",password="Synthetic registration password 17",browserSecret="42".repeat(32);
  const begin=anyApi.auth.beginCupiLupiParentSignup,activate=anyApi.auth.activateCupiLupiParentSignup;
  const signup={email,password,browserSecret};
  const getJobs=()=>t.run(async ctx=>(await ctx.db.system.query("_scheduled_functions").collect())
    .filter(x=>x.name==="cupilupiSignupPreview:simulateDelivery"));
  expect(await t.mutation(begin,signup)).toEqual({status:"accepted"});
  expect(await getJobs()).toHaveLength(0);
  vi.stubEnv("CUPILUPI_SIGNUP_TEST_ENABLED","1");
  expect(await t.mutation(begin,{...signup,email:"a-nonsynthetic-parent@example.com"})).toEqual({status:"accepted"});
  expect(await getJobs()).toHaveLength(0);
  expect(await t.mutation(begin,signup)).toEqual({status:"accepted"});
  const jobs=await getJobs();
  expect(jobs).toHaveLength(1);
  const proof=jobs[0].args[0].proof;
  expect(jobs[0].args[0].email).toBe(email);
  const mail=buildSignupPreviewMail(email,proof);
  expect(mail).toMatchObject({to:email,subject:"Potvrď e-mail rodičovského účtu CupiLupi"});
  const link=mail?.html.match(/href="([^"]+)"/)?.[1];
  expect(link).toBe("https://cupilupi-fixture.invalid/lauricka-hry/#aktivacia="+proof);
  expect(mail?.html).not.toContain(password);
  expect(mail?.html).not.toContain(browserSecret);
  expect(buildSignupPreviewMail("anyone@example.com",proof)).toBeNull();
  expect(await t.action(anyApi.cupilupiSignupPreview.simulateDelivery,{email,proof})).toEqual({status:"simulated"});
  expect(await t.mutation(begin,signup)).toEqual({status:"accepted"});
  expect(await getJobs()).toHaveLength(1);
  const before=await t.run(ctx=>ctx.db.query("cupilupiSignupDrafts").unique());
  if(!before)throw new Error("Missing synthetic pending signup");
  expect(before.browserHash).not.toBe(browserSecret);
  expect(before.emailProofHash).not.toBe(proof);
  expect(Object.hasOwn(before,"password")).toBe(false);
  expect(before.passwordHash.startsWith("$argon2id$")).toBe(true);
  expect(Object.hasOwn(before,"userId")).toBe(false);
  const countUsers=()=>t.run(ctx=>ctx.db.query("users").collect()).then(items=>items.length);
  expect(await countUsers()).toBe(0);
  expect(await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password})).toMatchObject({status:"error"});
  expect(await t.mutation(activate,{proof})).toEqual({status:"invalid"});
  expect(await t.mutation(activate,{proof,browserSecret:"43".repeat(32)})).toEqual({status:"invalid"});
  expect(await t.mutation(activate,{proof,browserSecret})).toEqual({status:"activated"});
  expect(await countUsers()).toBe(0);
  expect(await t.mutation(activate,{proof,browserSecret})).toEqual({status:"invalid"});
  expect(await t.mutation(begin,{...signup,browserSecret:"44".repeat(32)})).toEqual({status:"accepted"});
  expect(await getJobs()).toHaveLength(1);
  const signed=await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password});
  if(signed.status!=="complete")throw new Error("Activation did not enable parent login");
  const scope=t.withIdentity(sessionIdentity(signed.tokens));
  expect(await scope.query(anyApi.auth.cupilupiSession,{})).toMatchObject({role:"parent"});
  expect(await scope.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
  expect(await t.run(ctx=>ctx.db.query("cupilupiFamilies").unique())).toMatchObject({importFingerprint:"new-family"});
  expect(await t.run(ctx=>ctx.db.query("cupilupiSignupDrafts").collect())).toEqual([]);
  expect(await countUsers()).toBe(1);
});

it("requires the chosen password on another browser and prevents staging over an invited family",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerUsername(t);
  vi.stubEnv("CUPILUPI_SIGNUP_TEST_ENABLED","1");
  const email="cupilupi-signup-other-browser@example.invalid",password="Synthetic registration password 28",browserSecret="53".repeat(32);
  const begin=anyApi.auth.beginCupiLupiParentSignup,activate=anyApi.auth.activateCupiLupiParentSignup;
  const getJobs=()=>t.run(async ctx=>(await ctx.db.system.query("_scheduled_functions").collect())
    .filter(x=>x.name==="cupilupiSignupPreview:simulateDelivery"));
  const reserved="cupilupi-signup-invited@example.invalid",ticket="21".repeat(32);
  await t.mutation(anyApi.cupilupiEnrollment.receiveFamilyMigration,
    {manifest:{...snapshot,fingerprint},email:reserved,ticketHash:createHash("sha256").update(ticket).digest("hex")});
  expect(await t.mutation(begin,{email:reserved,password,browserSecret})).toEqual({status:"accepted"});
  expect(await getJobs()).toHaveLength(0);
  await t.mutation(begin,{email,password,browserSecret});
  const proof=(await getJobs())[0].args[0].proof;
  expect(await t.mutation(activate,{proof,password:"An incorrect fixture password"})).toEqual({status:"invalid"});
  expect(await t.mutation(activate,{proof,password})).toEqual({status:"activated"});
  expect(await t.mutation(activate,{proof,password})).toEqual({status:"invalid"});
  expect(await t.query(anyApi.cupilupiFamily.verifyPromotedFamily,{sourceParent:snapshot.sourceParent,fingerprint}))
    .toEqual({status:"not-promoted"});
});

it("replaces a previous signup link only after cooldown and rejects an expired one",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerUsername(t);
  vi.stubEnv("CUPILUPI_SIGNUP_TEST_ENABLED","1");
  const email="cupilupi-signup-resend@example.invalid",password="Synthetic registration password 53",browserSecret="35".repeat(32);
  const input={email,password,browserSecret},begin=anyApi.auth.beginCupiLupiParentSignup;
  const getJobs=()=>t.run(async ctx=>(await ctx.db.system.query("_scheduled_functions").collect())
    .filter(x=>x.name==="cupilupiSignupPreview:simulateDelivery"));
  await t.mutation(begin,input);
  const first=(await getJobs())[0].args[0].proof;
  await t.mutation(begin,input);
  expect(await getJobs()).toHaveLength(1);
  await t.run(async ctx=>{
    for(const row of await ctx.db.query("cupilupiSignupThrottle").collect())
      await ctx.db.patch(row._id,{lastAt:Date.now()-65_000});
  });
  await t.mutation(begin,input);
  const addresses=(await getJobs()).map(j=>j.args[0].proof);
  expect(addresses).toHaveLength(2);
  const fresh=addresses.find(p=>p!==first);
  expect(fresh).toBeTruthy();
  const activate=anyApi.auth.activateCupiLupiParentSignup;
  expect(await t.mutation(activate,{proof:first,browserSecret})).toEqual({status:"invalid"});
  await t.run(async ctx=>{
    const row=await ctx.db.query("cupilupiSignupDrafts").unique();
    if(row)await ctx.db.patch(row._id,{expiresAt:Date.now()-1});
  });
  expect(await t.mutation(activate,{proof:fresh,browserSecret})).toEqual({status:"invalid"});
  expect(await t.mutation(anyApi.auth.signInCupiLupiParent,{email,password})).toMatchObject({status:"error"});
});

it("purges only dormant signup rows at six calendar months, keeping the newly active and imported families intact",async()=>{
  const t=convexTest(schema,modules);
  registerCore(t);
  registerPassword(t);
  registerUsername(t);
  vi.stubEnv("CUPILUPI_SIGNUP_TEST_ENABLED","1");
  const password="Synthetic calendar cleanup password 51",ticket="2a".repeat(32);
  await t.mutation(anyApi.cupilupiEnrollment.receiveFamilyMigration,
    {manifest:{...snapshot,fingerprint},email:"fixture-migrated@example.invalid",ticketHash:createHash("sha256").update(ticket).digest("hex")});
  const imported=await t.mutation(anyApi.auth.enrollCupiLupiParent,{ticket,password});
  if(imported.status!=="complete")throw new Error("Missing imported synthetic account");
  const owner=t.withIdentity(sessionIdentity(imported.tokens));
  const verifyFamily=()=>t.query(anyApi.cupilupiFamily.verifyPromotedFamily,{sourceParent:snapshot.sourceParent,fingerprint});
  const before=await owner.query(anyApi.cupilupiFamily.guardianChildren,{});
  expect(before).toHaveLength(2);
  expect(await verifyFamily()).toEqual({status:"verified",childCount:2});
  const begin=anyApi.auth.beginCupiLupiParentSignup,activate=anyApi.auth.activateCupiLupiParentSignup;
  const start=(key:string,hash:string)=>t.mutation(begin,{email:"cupilupi-signup-"+key+"@example.invalid",password,browserSecret:hash.repeat(32)});
  await start("older","6a");
  await start("younger","6b");
  await start("active","6c");
  const jobs=await t.run(ctx=>ctx.db.system.query("_scheduled_functions").collect());
  const proof=jobs.find(j=>j.args[0]?.email==="cupilupi-signup-active@example.invalid")?.args[0].proof;
  expect(await t.mutation(activate,{proof,browserSecret:"6c".repeat(32)})).toEqual({status:"activated"});
  const active=await t.mutation(anyApi.auth.signInCupiLupiParent,{email:"cupilupi-signup-active@example.invalid",password});
  if(active.status!=="complete")throw new Error("Missing activated session");
  const activeScope=t.withIdentity(sessionIdentity(active.tokens));
  const now=Date.now();
  await t.run(async ctx=>{
    const drafts=await ctx.db.query("cupilupiSignupDrafts").collect();
    expect(drafts).toHaveLength(2);
    for(const row of drafts)await ctx.db.patch(row._id,{removeAt:row.email.includes("older")?now-1:now+60_000});
  });
  const prune=anyApi.cupilupiSignupPreview.pruneSignupDrafts;
  expect(await t.mutation(prune,{})).toEqual({status:"complete",removed:1});
  expect(await t.mutation(prune,{})).toEqual({status:"complete",removed:0});
  const left=await t.run(ctx=>ctx.db.query("cupilupiSignupDrafts").collect());
  expect(left.map(d=>d.email)).toEqual(["cupilupi-signup-younger@example.invalid"]);
  expect(await activeScope.query(anyApi.auth.cupilupiSession,{})).toMatchObject({role:"parent"});
  expect(await owner.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual(before);
  expect(await verifyFamily()).toEqual({status:"verified",childCount:2});
  expect(new Date(registrationRemovalAt(Date.UTC(2026,7,31,9))).toISOString()).toBe("2027-02-28T09:00:00.000Z");
  expect(new Date(registrationRemovalAt(Date.UTC(2026,11,18,17))).toISOString()).toBe("2027-06-18T17:00:00.000Z");
});
