import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtemp,mkdir,readFile,rm,writeFile,symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve} from "node:path";
import {runInNewContext} from "node:vm";
import {packageRelease,releaseRoute,releaseConvex} from "./package-release-pages.mjs";

const revision="15".repeat(20),root="/lauricka-hry/";
const index=base=>'<html><head><script type="module" src="'+base+'assets/index.js"></script></head><body></body></html>';
const shelf='const direct="/lauricka-hry/"; const label="Prejsť do nového CupiLupi";';
const digest=content=>createHash("sha256").update(content).digest("hex");
async function inputs(t){
  const box=await mkdtemp(resolve(tmpdir(),"cupi-pages-contract-"));
  t.after(()=>rm(box,{recursive:true,force:true}));
  const p={newDir:resolve(box,"new"),reactDir:resolve(box,"react"),oldDir:resolve(box,"old"),
    manifestFile:resolve(box,"manifest.json"),output:resolve(box,"public"),revision};
  const contract='<meta name="cupilupi-release" content="cupilupi-pages-release-v1"><meta name="cupilupi-convex-url" content="'+releaseConvex+'"><meta name="referrer" content="no-referrer">';
  const newIndex=index(root).replace("<head>","<head>"+contract);
  const bytes="/* test-only bytes for the packager contract, not an actual app */";
  for(const [d,html,js] of [[p.newDir,newIndex,bytes],[p.reactDir,index(root+"react/"),shelf],[p.oldDir,index(root+"old/"),"/* old archive */"]]){
    await mkdir(resolve(d,"assets"),{recursive:true});
    await writeFile(resolve(d,"index.html"),html);
    await writeFile(resolve(d,"assets/index.js"),js);
  }
  const m={kind:"cupilupi-pages-release-v1",publishable:true,revision,convex:releaseConvex,
    routes:["prihlasenie","profil"],files:{"index.html":digest(newIndex),"assets/index.js":digest(bytes)}};
  await writeFile(p.manifestFile,JSON.stringify(m));
  return {p,m,newIndex};
}
test("copies the checked bytes into distinct root, React and archive routes",async t=>{
  const {p,newIndex}=await inputs(t);
  const result=await packageRelease(p);
  assert.equal(result.files,12);
  assert.equal(await readFile(resolve(p.output,"index.html"),"utf8"),newIndex);
  assert.equal(await readFile(resolve(p.output,"react/assets/index.js"),"utf8"),shelf);
  assert.equal(await readFile(resolve(p.output,"old/index.html"),"utf8"),index(root+"old/"));
  assert.match(await readFile(resolve(p.output,"sound-recorder/index.html"),"utf8"),/https:\/\/cupilupi-nahravky\.cabledflea\.chatgpt\.site\/lauricka-hry\/sound-recorder/);
  assert.match(await readFile(resolve(p.output,"yi.html"),"utf8"),/url=\/lauricka-hry\/react\/yi/);
  const html=await readFile(resolve(p.output,"404.html"),"utf8");
  const code=html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  assert.ok(code);
  const hit=[];
  runInNewContext(code,{URLSearchParams,location:{origin:"https://mishelka.github.io",
    pathname:root+"react/doplnovacky/dtnl",search:"?page=2",hash:"",replace:x=>hit.push(x)}});
  assert.deepEqual(hit,[root+"react/?p=%2Flauricka-hry%2Freact%2Fdoplnovacky%2Fdtnl&q=page%3D2"]);
  runInNewContext(code,{URLSearchParams,location:{origin:"https://example.invalid",pathname:root+"old/yi",
    search:"",hash:"",replace:x=>hit.push(x)}});
  assert.equal(hit.length,1);
});
test("rejects the historical redirect as a release root even if its hash is supplied",async t=>{
  const {p,m}=await inputs(t);
  const legacy='<html><meta http-equiv="refresh" content="0; url=react/"></html>';
  await writeFile(resolve(p.newDir,"index.html"),legacy);
  m.files["index.html"]=digest(legacy);
  await writeFile(p.manifestFile,JSON.stringify(m));
  await assert.rejects(packageRelease(p),/NOT_AN_APP_ENTRY/);
  await assert.rejects(readFile(resolve(p.output,"index.html")), {code:"ENOENT"});
});
test("rejects changed source bytes, non-publishable fixtures, and links outside the package",async t=>{
  const {p}=await inputs(t);
  await writeFile(resolve(p.newDir,"assets/index.js"),"changed");
  await assert.rejects(packageRelease(p),/RELEASE_INPUT_CHECKSUM_MISMATCH/);
  await writeFile(p.newDir+".non-publishable.json","{}");
  await assert.rejects(packageRelease(p),/NON_PUBLISHABLE_FIXTURE/);
  await rm(p.newDir+".non-publishable.json");
  if(process.platform==="win32")await symlink(p.reactDir,resolve(p.newDir,"assets/escape"),"junction");
  else await symlink(resolve(p.reactDir,"index.html"),resolve(p.newDir,"assets/escape.js"));
  await assert.rejects(packageRelease(p),/UNSAFE_RELEASE_PATH/);
});
test("rejects stand-in app scripts and missing visible legacy opt-in bundle",async t=>{
  const {p,m}=await inputs(t);
  const bytes='const storage="CupiLupiPagesPreviewV1:test"';
  await writeFile(resolve(p.newDir,"assets/index.js"),bytes);
  await assert.rejects(packageRelease(p),/PRIVATE_OR_TEST_CONTENT/);
  const updated="/* clean source bytes */";
  await writeFile(resolve(p.newDir,"assets/index.js"),updated);
  m.files["assets/index.js"]=digest(updated);
  await writeFile(p.manifestFile,JSON.stringify(m));
  await writeFile(resolve(p.reactDir,"assets/index.js"),"/* missing opt-in */");
  await assert.rejects(packageRelease(p),/LEGACY_OPT_IN_LINK_MISSING/);
});
test("preserves old bookmarks and keeps activation material out of legacy query strings",()=>{
  const token="bc".repeat(32);
  assert.equal(releaseRoute(root+"old/slova","","#zalozka"),root+"old/?p=%2Flauricka-hry%2Fold%2Fslova&h=zalozka");
  assert.equal(releaseRoute(root+"yi"),root+"react/?p=%2Flauricka-hry%2Freact%2Fyi");
  assert.equal(releaseRoute(root+"profil","","",["profil"]),root+"?view=profil");
  assert.equal(releaseRoute(root+"react/yi","?old=yes","#aktivacia="+token),root+"#aktivacia="+token);
  assert.equal(releaseRoute(root+"react/yi","","#reset=garbage"),root);
  assert.equal(releaseRoute(root+"not-a-game"),null);
  assert.equal(releaseRoute("/outside/yi"),null);
});

test("the release builder requires the exact clean and explicitly approved main revision",async()=>{
  const {checkBuildInputs}=await import("../../react/scripts/build-release-root.mjs");
  const revision="e".repeat(40);
  const env={GITHUB_ACTIONS:"true",GITHUB_REPOSITORY:"mishelka/lauricka-hry",GITHUB_REF:"refs/heads/main",
    GITHUB_SHA:revision,CUPILUPI_APPROVED_RELEASE_REVISION:revision};
  const base={revision,head:revision,dirty:"",env};
  assert.doesNotThrow(()=>checkBuildInputs(base));
  for(const key of Object.keys(env)){
    assert.throws(()=>checkBuildInputs({...base,env:{...env,[key]:"wrong"}}),/explicitly approved/);
  }
  assert.throws(()=>checkBuildInputs({...base,head:"0".repeat(40)}),/Exact clean/);
  assert.throws(()=>checkBuildInputs({...base,dirty:" M react/"}),/Exact clean/);
  assert.doesNotThrow(()=>checkBuildInputs({...base,env:{},rehearsal:true}));
});
