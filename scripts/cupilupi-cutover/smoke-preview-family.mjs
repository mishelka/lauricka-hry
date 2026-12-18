// CI-only: synthetic accounts in the just-attested isolated deployment.
// No customer input, deploy keys, session tokens or generated PINs are logged.
import assert from "node:assert/strict";
import {createHash,randomBytes,randomInt} from "node:crypto";
import {spawnSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {runPreviewSmoke,verifiedPreviewUrl} from "./smoke-preview.mjs";

const hash=(value)=>createHash("sha256").update(value).digest("hex");
const ordered=(v)=>Array.isArray(v)?v.map(ordered):v&&typeof v==="object"
  ?Object.fromEntries(Object.keys(v).sort().map(key=>[key,ordered(v[key])])):v;
const json=(value)=>JSON.stringify(ordered(value));
const previewRef="preview/cupilupi-cutover";

let check="preview configuration";
async function main(){
  const [file,...rest]=process.argv.slice(2);
  if (!file || rest.length || process.env.GITHUB_ACTIONS!=="true" ||
      process.env.GITHUB_REF!=="refs/heads/codex/cupilupi-pages-cutover" ||
      process.env.GITHUB_REPOSITORY!=="mishelka/lauricka-hry" ||
      !/^preview:[a-z0-9_-]+:[a-z0-9_-]+\|[^\r\n]+$/i.test(process.env.CONVEX_DEPLOY_KEY??""))
    throw new Error("Hosted family check requires the isolated CI preview");
  const log=await readFile(file,"utf8");
  const endpoint=verifiedPreviewUrl(log);
  const target=new URL(endpoint).hostname.split(".")[0];
  const env={...process.env,NO_COLOR:"1",FORCE_COLOR:"0"};
  for(const name of ["CONVEX_DEPLOYMENT","CONVEX_SELF_HOSTED_URL","CONVEX_SELF_HOSTED_ADMIN_KEY","CONVEX_OVERRIDE_ACCESS_TOKEN","CONVEX_AGENT_MODE"])delete env[name];
  const cli=(label,args,input)=>{
    const call=spawnSync("npx",["--no-install","convex",...args,"--deployment",previewRef],{
      env,input,encoding:"utf8",timeout:45_000,maxBuffer:1024*1024,
    });
    if(call.status!==0)throw new Error(label+" failed for the isolated preview");
    return call.stdout.trim();
  };
  const dashboard=new URL(cli("Preview attestation",["dashboard","--no-open"]));
  const parts=dashboard.pathname.split("/").filter(Boolean);
  const targetMatches=(parts[0]==="d"&&parts.length===2&&parts[1]===target)||
    (parts[0]==="t"&&parts.length===4&&parts[3]===target);
  if(dashboard.origin!=="https://dashboard.convex.dev"||dashboard.search||dashboard.hash||!targetMatches)
    throw new Error("Preview CLI target differs from the attested deployment");
  const list=cli("Preview configuration inspection",["env","list"]);
  if(!/\bPORTABLE_PIN_PEPPER\b/.test(list))
    cli("Initialize isolated PIN service",["env","set","PORTABLE_PIN_PEPPER"],randomBytes(32).toString("hex"));

  cli("Enable child creation on the isolated preview",["env","set","CUPILUPI_ADD_CHILD_ENABLED","1"]);
  if(cli("Read child creation switch",["env","get","CUPILUPI_ADD_CHILD_ENABLED"])!=="1")throw new Error("Isolated child creation switch did not read back");
  const nonce=randomBytes(8).toString("hex"),sourceParent="ci-fixture-"+nonce;
  const email=sourceParent+"@example.invalid",ticket=randomBytes(32).toString("hex");
  const password=randomBytes(24).toString("base64url"),pins=new Set();
  while(pins.size<2){const n=String(randomInt(1000,10000));if(!/^(\d)\1{3}$/.test(n)&&!["1234","4321","9876","1212","2580","1010"].includes(n))pins.add(n)}
  const base={letters:{upper:{},lower:{}},math:{consecutiveRounds:0,minus:0,minusUnlocked:false,plus:0},miniFlowers:null,recentGames:[],version:1};
  const children=[
    {sourceKey:"ci-fixture-a",sourceKind:"account-child",revision:2,profile:json({name:"Synthetic A"}),progress:json({...base,games:{player:{yi:{bestStars:5}}}}),settings:null},
    {sourceKey:"ci-fixture-b",sourceKind:"linked-tablet",revision:4,profile:json({name:"Synthetic B"}),progress:json({...base,numbers:{5:3}}),settings:json({theme:"blue"})},
  ];
  const firstChildren=children.map((child,index)=>index?child:{...child,revision:1,progress:json(base)});
  const first={sourceParent,children:firstChildren,fingerprint:hash(JSON.stringify({sourceParent,children:firstChildren}))};
  const oldTicket=randomBytes(32).toString("hex");
  const fingerprint=hash(JSON.stringify({sourceParent,children}));
  const manifest={sourceParent,children,fingerprint};
  const receive=(value,code)=>cli("Stage synthetic family",["run","cupilupiEnrollment:receiveFamilyMigration",JSON.stringify({
    manifest:value,email,ticketHash:hash(code),
  })]);
  receive(first,oldTicket);
  const restaged=JSON.parse(cli("Re-stage after a later fixture save",["run","cupilupiImport:replaceUnpromotedStage",
    JSON.stringify({manifest,previousFingerprint:first.fingerprint})]));
  assert.deepEqual(restaged,{status:"restaged",fingerprint,childCount:2},"Fresh snapshot retries only before promotion");
  receive(manifest,ticket);
  const call=async(type,path,args,token)=>{
    const headers={"Content-Type":"application/json"};
    if(token)headers.Authorization="Bearer "+token;
    const r=await fetch(new URL("/api/"+type,endpoint),{method:"POST",headers,redirect:"error",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(20000),body:JSON.stringify({path,args,format:"json"})});
    if(!r.ok)throw new Error(path+" HTTP "+r.status);
    const data=await r.json();
    if(data?.status!=="success"||!Object.hasOwn(data,"value"))throw new Error(path+" did not return a result");
    return data.value;
  };
  const mutation=(path,args,token)=>call("mutation",path,args,token);
  const query=(path,args,token)=>call("query",path,args,token);
  const getToken=(value)=>{if(value?.status!=="complete"||typeof value?.tokens?.accessToken!=="string")throw new Error("Synthetic login or enrollment did not complete");return value.tokens.accessToken};
  check="stale-receipt rejection";
  const stale=await mutation("auth:enrollCupiLupiParent",{ticket:oldTicket,password});
  assert.equal(stale?.userError?.error,"INVALID_ENROLLMENT","Earlier ticket cannot promote a stale family");
  check="enrollment and receipt readback";
  const enroll=await mutation("auth:enrollCupiLupiParent",{ticket,password});
  getToken(enroll);
  const promoted=JSON.parse(cli("Read back promoted family receipt",["run","cupilupiFamily:verifyPromotedFamily",JSON.stringify({sourceParent,fingerprint})]));
  assert.deepEqual(promoted,{status:"verified",childCount:2},"Promoted family must match both staged child snapshots");

  assert.equal((await mutation("auth:enrollCupiLupiParent",{ticket,password})).status,"error","Enrollment code must be single-use");
  check="parent login and original roster";
  const guardian=getToken(await mutation("auth:signInCupiLupiParent",{email,password}));
  assert.equal((await query("auth:cupilupiSession",{},guardian))?.role,"parent","Parent role");
  const roster=await query("cupilupiFamily:guardianChildren",{},guardian);
  assert.equal(roster.length,2,"Two synthetic profiles");
  const [a,b]=children.map(c=>roster.find(r=>r.profile===c.profile));
  assert.ok(a?.id&&b?.id&&a.id!==b.id,"Distinct synthetic profiles");
  const getProgress=(id,token)=>query("cupilupiFamily:childProgress",{childId:id},token);
  assert.deepEqual(await getProgress(a.id,guardian),{revision:2,progress:children[0].progress});
  assert.deepEqual(await getProgress(b.id,guardian),{revision:4,progress:children[1].progress});
  await runPreviewSmoke(log,{syntheticChildId:a.id});
  check="child PIN login and isolation";
  const sessions=[];
  for(const [i,pin] of Array.from(pins).entries()){
    const id=[a,b][i].id,login="ci-"+nonce+"-"+i;
    assert.equal((await mutation("auth:setCupiLupiChildPin",{childId:id,login,pin,guardianPassword:password},guardian)).status,"saved","Synthetic PIN provisioning");
    const token=getToken(await mutation("auth:signInCupiLupiChild",{login,pin}));
    const role=await query("auth:cupilupiSession",{},token);
    assert.ok(role?.role==="child"&&role.childId===id,"Correct child role and profile");
    assert.deepEqual(await query("cupilupiFamily:guardianChildren",{},token),[]);
    assert.equal(await getProgress([b,a][i].id,token),null,"Sibling progress is private");
    sessions.push({token,login,pin});
  }
  check="progress save and reopen";
  const save=(childId,expectedRevision,progress,token)=>mutation("cupilupiFamily:saveChildProgress",{childId,expectedRevision,progress},token);
  const changed=json({...base,numbers:{4:2}});
  assert.equal((await save(a.id,2,changed,guardian)).status,"forbidden","Parent cannot play as child");
  assert.equal((await save(a.id,2,changed,sessions[1].token)).status,"forbidden","Sibling cannot overwrite progress");
  assert.deepEqual(await save(a.id,2,changed,sessions[0].token),{status:"saved",revision:3});
  assert.equal((await save(a.id,2,changed,sessions[0].token)).status,"stale","No stale writes");
  const secondSession=getToken(await mutation("auth:signInCupiLupiChild",{login:sessions[0].login,pin:sessions[0].pin}));
  const saved=await getProgress(a.id,secondSession);
  assert.equal(saved?.revision,3);
  assert.equal(JSON.parse(saved.progress).numbers["4"],2);
  assert.equal(JSON.parse(saved.progress).games.player.yi.bestStars,5,"Historical school best retained");
  assert.deepEqual(await getProgress(b.id,guardian),{revision:4,progress:children[1].progress});
  check="parent password rotation";
  const updatedPassword=randomBytes(24).toString("base64url");
  assert.deepEqual(await mutation("cupilupiPasswords:changeParentPassword",{currentPassword:password,newPassword:updatedPassword},guardian),
    {status:"changed"},"Hosted password change for the synthetic parent");
  assert.equal(await query("auth:cupilupiSession",{},guardian),null,"Superseded parent session is revoked");
  const updatedGuardian=getToken(await mutation("auth:signInCupiLupiParent",{email,password:updatedPassword}));
  assert.equal((await query("auth:cupilupiSession",{},updatedGuardian))?.role,"parent","New password signs into the parent account");
  assert.deepEqual(await getProgress(b.id,updatedGuardian),{revision:4,progress:children[1].progress});
  assert.equal((await query("auth:cupilupiSession",{},secondSession))?.role,"child","Existing child session remains valid");
  // Independent disposable family: the earlier regression intentionally does
  // several password-backed operations in seconds and exhausts this parent's
  // hosted password verifier quota. Never lift that production rate limit.
  check="enroll independent child-creation fixture";
  const addFamilySource=sourceParent+"-add-child",addEmail=addFamilySource+"@example.invalid";
  const addProof=randomBytes(32).toString("hex"),addPassword=randomBytes(24).toString("base64url");
  const addManifest={sourceParent:addFamilySource,children,
    fingerprint:hash(JSON.stringify({sourceParent:addFamilySource,children}))};
  cli("Stage synthetic family for child creation",["run","cupilupiEnrollment:receiveFamilyMigration",JSON.stringify({
    manifest:addManifest,email:addEmail,ticketHash:hash(addProof),
  })]);
  const secondGuardian=getToken(await mutation("auth:enrollCupiLupiParent",{ticket:addProof,password:addPassword}));
  const secondRoster=await query("cupilupiFamily:guardianChildren",{},secondGuardian);
  const childInput={requestId:randomBytes(16).toString("hex"),displayName:"Synthetic C",
    dateOfBirth:null,grade:"preschool",gender:"unspecified",guardianPassword:addPassword};
  const addChild=(args,token)=>mutation("cupilupiChildren:addChild",args,token);
  check="child creation denies a child session";
  assert.deepEqual(await addChild(childInput,secondSession),{status:"forbidden"});
  check="child creation with current parent password";
  const created=await addChild(childInput,secondGuardian);
  if(created?.status!=="created"){
    const known=["unavailable","forbidden","invalid","password","rate","limit","unchanged"];
    throw new Error("Expected child creation; got "+(known.includes(created?.status)?created.status:"unexpected status"));
  }
  check="child creation retry";
  assert.deepEqual(await addChild(childInput,secondGuardian),{status:"unchanged",childId:created.childId});
  check="new child and untouched sibling readback";
  const afterAdd=await query("cupilupiFamily:guardianChildren",{},secondGuardian);
  assert.equal(afterAdd.length,3);
  assert.equal(afterAdd.find(c=>c.id===created.childId)?.pinUsername,null);
  assert.equal((await getProgress(created.childId,secondGuardian))?.revision,0);
  assert.deepEqual(afterAdd.filter(c=>c.id!==created.childId),secondRoster);
  for(const record of children){
    const fixture=secondRoster.find(c=>c.profile===record.profile);
    assert.deepEqual(await getProgress(fixture.id,secondGuardian),{revision:record.revision,progress:record.progress});
  }
  check="wrong parent password cannot add a child";
  const rejected=await addChild({...childInput,requestId:randomBytes(16).toString("hex"),guardianPassword:password},secondGuardian);
  assert.ok(rejected?.status==="password"||rejected?.status==="rate");
  assert.equal((await query("cupilupiFamily:guardianChildren",{},secondGuardian)).length,3);
  console.log("Hosted synthetic parent + two child accounts, stale receipt recovery, one-use enrollment, isolation, password change, saves and reauthenticated child creation passed.");

}
try{await main()}catch(e){
  // Assertion values can carry responses. Do not log them, even for synthetic tests.
  const reason=e?.code==="ERR_ASSERTION"?"Assertion failed in hosted synthetic family check: "+check:String(e?.message??"unknown error");
  console.error(reason);
  process.exitCode=1;
}
