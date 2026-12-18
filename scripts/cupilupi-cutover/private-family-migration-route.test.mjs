import test from "node:test";
import assert from "node:assert/strict";
import {createPrivateFamilyMigration,privateMigrationPath} from "./private-family-migration-route.mjs";

const sourceSite="https://owner-private.example.invalid",targetSite="https://verified-test.convex.site";
const token="12".repeat(32),ticket="45".repeat(32),secret="67".repeat(32);
const owner={id:"synthetic-owner",email:"owner@example.invalid"};
const db={prepare(){throw new Error("Stubbed migration");}};
const approved={CUPILUPI_CONVEX_MIGRATION_ENABLED:"1",CUPILUPI_MIGRATION_KEY:secret,
  CUPILUPI_MIGRATION_TARGET:targetSite,FAMILY_OWNER_EMAIL:owner.email,FAMILY_OWNER_ID:owner.id,
  CUPILUPI_CANONICAL_RECIPIENT_EMAIL:"registered-parent@example.invalid",TABLET_DB:db};
const request=(changes={},path=privateMigrationPath)=>new Request(sourceSite+path,{method:"POST",headers:{Origin:sourceSite},...changes});
function setup(changes={}){
  const calls=[];
  const h=createPrivateFamilyMigration({sourceSite,targetSite,resolveTrustedIdentity:()=>owner,
    readParentSession:()=>token,migrate:(...args)=>{calls.push(args);return {ticket,childCount:2};},...changes});
  return {h,calls};
}
test("a verified owner and parent session may stage the pinned destination; only private ticket is returned",async()=>{
  const {h,calls}=setup();
  const result=await h(request(),approved);
  assert.equal(result.status,200);
  assert.equal(result.headers.get("Cache-Control"),"private, no-store");
  assert.equal(result.headers.get("Referrer-Policy"),"no-referrer");
  assert.equal(result.headers.get("Access-Control-Allow-Origin"),null);
  assert.deepEqual(await result.json(),{ticket,childCount:2});
  assert.deepEqual(calls,[[db,{parentSession:token,trustedOwner:owner.id,verifiedParentEmail:"registered-parent@example.invalid",
    convexSite:targetSite,secret}]]);
});
test("fails closed when disabled or targeting an unintended host",async()=>{
  const {h,calls}=setup();
  for(const [env,status] of [[{},404],[{...approved,CUPILUPI_MIGRATION_TARGET:"https://other.convex.site"},503],
    [{...approved,CUPILUPI_MIGRATION_KEY:"wrong"},503]])assert.equal((await h(request(),env)).status,status);
  assert.equal((await h(request({method:"GET"}),approved)).status,405);
  assert.equal(await h(request({},"/index.html"),approved),null);
  assert.equal(calls.length,0);
});
test("does not accept cross-origin requests, destination overrides or an invalid owner or session",async()=>{
  const {h,calls}=setup();
  const attempts=[request({headers:{Origin:"https://evil.example.invalid"}}),
    request({body:'{"destination":"https://other.convex.site"}'}),request({},privateMigrationPath+"?target=bad")];
  const statuses=await Promise.all(attempts.map(r=>h(r,approved)));
  assert.deepEqual(statuses.map(r=>r.status),[403,403,404]);
  for(const changes of [{resolveTrustedIdentity:()=>({...owner,id:"other"})},
    {resolveTrustedIdentity:()=>({...owner,email:"different@example.invalid"})},{readParentSession:()=>"bad"}]){
    const f=setup(changes);assert.equal((await f.h(request(),approved)).status,403);assert.equal(f.calls.length,0);
  }
  assert.equal(calls.length,0);
});
test("unverified source session and upstream infrastructure errors don't disclose data",async()=>{
  const n=setup({migrate:()=>null});
  assert.deepEqual(await (await n.h(request(),approved)).json(),{error:"forbidden"});
  const f=setup({migrate:()=>{throw new Error("private diagnostic detail");}});
  const r=await f.h(request(),approved);
  assert.equal(r.status,503);
  assert.deepEqual(await r.json(),{error:"unavailable"});
});
