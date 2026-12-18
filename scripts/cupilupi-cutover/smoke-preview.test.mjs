import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {modulePath,sealSchoolSources} from "./sealed-game-overlays.mjs";
import {runPreviewSmoke,verifiedPreviewUrl} from "./smoke-preview.mjs";

const origin="https://sample-preview-123.convex.cloud";
const log="▌ Deploying code to deployment:\n▌ [Preview] sample-team:sample-project:preview/cupilupi-cutover (dashboard: https://dashboard.convex.dev/t/sample-team/sample-project/sample-preview-123)\n▌ └─ "+origin+"\n- Deploying…\r\x1b[32m✔\x1b[39m Deployed Convex functions to "+origin+"\n";
const id="s".repeat(32);
const json=value=>new Response(JSON.stringify({status:"success",value}),{status:200});
test("only accepts one completed claim from the preview workflow and refuses the known live target",async()=>{
  assert.equal(verifiedPreviewUrl(log),origin);
  for(const text of [
    "",log+log,"- Deploying to "+origin+"...",
    log.replace(origin,"https://glad-viper-9.convex.cloud"),
    log.replace(origin,origin+".wrong.test"),
    log.replace(origin,origin.replace("https:","http:")),
    log.replace(origin,origin+"/profile"),log.replace(origin,origin+"?x=1"),
    log.replace("[Preview]","[Production]"),log.replace("preview/cupilupi-cutover","preview/another-branch"),
  ])await assert.rejects(runPreviewSmoke(text,{request:()=>assert.fail("untrusted target was contacted")}));
});
test("guest checks run against the attested host without cookies, auth or redirects",async()=>{
  const calls=[];
  const result=await runPreviewSmoke(log,{request:async (url,options)=>{
    const {path,args,format}=JSON.parse(options.body);
    assert.equal(url.href,origin+"/api/query");
    assert.equal(options.credentials,"omit");
    assert.equal(options.redirect,"error");
    assert.equal(options.headers.Authorization,undefined);
    assert.equal(format,"json");
    assert.deepEqual(args,{});
    calls.push(path);
    return json(path==="auth:cupilupiSession"?null:[]);
  }});
  assert.deepEqual(calls,["auth:cupilupiSession","cupilupiFamily:guardianChildren"]);
  assert.deepEqual(result,{syntheticChildChecked:false});
});
test("optional known synthetic child must receive both the read and save denials",async()=>{
  const steps=[null,[],null,{status:"forbidden"}];
  const paths=["auth:cupilupiSession","cupilupiFamily:guardianChildren","cupilupiFamily:childProgress","cupilupiFamily:saveChildProgress"];
  const request=async (url,options)=>{
    const {path,args}=JSON.parse(options.body);
    assert.equal(path,paths.shift());
    if(paths.length===1)assert.deepEqual(args,{childId:id});
    if(!paths.length){
      assert.equal(url.pathname,"/api/mutation");
      assert.deepEqual(args,{childId:id,expectedRevision:0,progress:"{}"});
    }
    return json(steps.shift());
  };
  assert.deepEqual(await runPreviewSmoke(log,{request,syntheticChildId:id}),{syntheticChildChecked:true});
  assert.equal(paths.length,0);
});
test("fails closed on malformed replies, missing functions or accidental access",async()=>{
  await assert.rejects(runPreviewSmoke(log,{request:()=>json({role:"parent"})}),/received a session/);
  await assert.rejects(runPreviewSmoke(log,{request:()=>new Response("missing",{status:404})}),/failed/);
  await assert.rejects(runPreviewSmoke(log,{request:()=>Response.json({status:"error"})}),/Unexpected/);
  const values=[null,[],null,{status:"saved",revision:1}];
  await assert.rejects(runPreviewSmoke(log,{request:()=>json(values.shift()),syntheticChildId:id}),/not denied/);
  await assert.rejects(runPreviewSmoke(log,{request:()=>assert.fail(),syntheticChildId:"not-a-fixture"}));
});

test("Vite IDs and CRLF checkouts cannot bypass the scoped school game adapter",()=>{
  assert.equal(modulePath("C:\\workspace\\game.jsx?import"),"C:/workspace/game.jsx");
  const sourceRoot=fileURLToPath(new URL("../../",import.meta.url));
  for(const [name,game] of [["YiGame","yi"],["ObojakeGame","obojake"]]){
    const path=resolve(sourceRoot,"react/src/games/slovencina",name+".jsx");
    const recognized=readFileSync(path,"utf8")
      .replace(/\r?\n/g,"\r\n")
      .replace("updateBestStars('"+game+"', stars, { completed: true })","updateBestStars('"+game+"', stars)");
    const adapted=sealSchoolSources(sourceRoot,recognized,modulePath(path)+"?import");
    assert.match(adapted,/progressStore\.read\(\)/);
    assert.match(adapted,/progressStore\.write\(stars\)/);
    assert.doesNotMatch(adapted,/utils\/player|updateBestStars/);
  }
});
