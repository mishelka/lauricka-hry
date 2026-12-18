// Only use output from this job's successful preview-key CLI deployment.
// The public smoke requests never send the deploy key or a user token.
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export function verifiedPreviewUrl(log){
  const lines=log.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"").split(/[\r\n]/);
  const successes=lines.flatMap(line=>{
    const match=line.trim().match(/^(?:✔\s+)?Deployed Convex functions to (https:\/\/([a-z0-9]+-[a-z0-9]+-[0-9]+)\.convex\.cloud)\/?$/);
    return match?[match]:[];
  });
  if(successes.length!==1||successes[0][2]==="glad-viper-9")
    throw new Error("Expected exactly one successful isolated preview deployment in this job");
  const origin=successes[0][1];
  const matches=lines.filter((line,index)=>
    /^▌ \[Preview\] [a-z0-9_-]+:[a-z0-9_-]+:preview\/cupilupi-cutover(?: \(dashboard: https:\/\/dashboard\.convex\.dev\/[^\s)]+\))?$/.test(line.trim())&&
    lines[index-1]?.trim()==="▌ Deploying code to deployment:"&&
    [`▌ └─ ${origin}`,`▌ └─ ${origin}/`].includes(lines[index+1]?.trim()));
  if(matches.length!==1)throw new Error("Preview name and deployment host did not match");
  return origin;
}

export async function runPreviewSmoke(log,{request=fetch,syntheticChildId}={}){
  const base=verifiedPreviewUrl(log);
  if(syntheticChildId!==undefined&&!/^[a-z0-9]{32}$/.test(syntheticChildId))
    throw new Error("Expected the ID of a synthetic child in this preview");
  const call=async(type,path,args)=>{
    const response=await request(new URL("/api/"+type,base),{
      method:"POST",redirect:"error",cache:"no-store",credentials:"omit",
      signal:AbortSignal.timeout(15_000),
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({path,args,format:"json"}),
    });
    if(!response.ok)throw new Error("Preview check failed for "+path);
    const outcome=await response.json();
    if(outcome?.status!=="success"||!Object.hasOwn(outcome,"value"))
      throw new Error("Unexpected preview result for "+path);
    return outcome.value;
  };
  if(await call("query","auth:cupilupiSession",{})!==null)throw new Error("Guest received a session");
  const children=await call("query","cupilupiFamily:guardianChildren",{});
  if(!Array.isArray(children)||children.length!==0)throw new Error("Guest received profiles");
  if(syntheticChildId!==undefined){
    if(await call("query","cupilupiFamily:childProgress",{childId:syntheticChildId})!==null)
      throw new Error("Guest received child progress");
    // Intentionally non-writable data. The application must check authentication
    // before validating payload/revision and return its explicit forbidden result.
    const result=await call("mutation","cupilupiFamily:saveChildProgress",{
      childId:syntheticChildId,expectedRevision:0,progress:"{}",
    });
    if(result?.status!=="forbidden")throw new Error("Guest save was not denied at the authorization boundary");
  }
  return {syntheticChildChecked:syntheticChildId!==undefined};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [logFile,fixtureFlag,...extra]=process.argv.slice(2);
  if(!logFile||extra.length||(fixtureFlag!==undefined&&fixtureFlag!=="--synthetic-child"))
    throw new Error("Usage: smoke-preview.mjs <successful preview deploy log> [--synthetic-child]");
  const syntheticChildId=fixtureFlag&&process.env.CUPILUPI_PREVIEW_SYNTHETIC_CHILD_ID;
  if(fixtureFlag&&!syntheticChildId)throw new Error("Configure the ID of a known synthetic preview child first");
  const result=await runPreviewSmoke(await readFile(logFile,"utf8"),{syntheticChildId});
  console.log(result.syntheticChildChecked?"Guest session, profiles and synthetic child read/write checks passed.":"Guest session and profile checks passed. Authenticated family and save checks have not run.");
}
