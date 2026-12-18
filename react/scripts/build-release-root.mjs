// Create the native root and digest manifest without talking to Convex or Pages.
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {lstat,readFile,readdir,rename,writeFile} from "node:fs/promises";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {releaseConvex} from "../../scripts/cupilupi-cutover/package-release-pages.mjs";

const reactDir=fileURLToPath(new URL("../",import.meta.url));
const git=(...args)=>execFileSync("git",["-C",reactDir,...args],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
const missing=async path=>{
  try{await lstat(path);return false;}catch(error){if(error.code==="ENOENT")return true;throw error;}
};
export function checkBuildInputs({revision,head,dirty,env,rehearsal=false}){
  if(!/^[a-f0-9]{40}$/.test(revision??"")||head!==revision||dirty)
    throw new Error("Exact clean CupiLupi revision required");
  if(!rehearsal&&(env.GITHUB_ACTIONS!=="true"||env.GITHUB_REPOSITORY!=="mishelka/lauricka-hry"||
    env.GITHUB_REF!=="refs/heads/main"||env.GITHUB_SHA!==revision||env.CUPILUPI_APPROVED_RELEASE_REVISION!==revision))
    throw new Error("The release builder requires an explicitly approved GitHub Pages revision");
}

export async function buildReleaseRoot(revision,rehearsalDir=null){
  checkBuildInputs({revision,head:git("rev-parse","HEAD"),dirty:git("status","--short","--untracked-files=no")||git("status","--short","--untracked-files=all","--","src","scripts","cupilupi-root.html","vite.cupilupi-root.config.mjs"),
    env:process.env,rehearsal:Boolean(rehearsalDir)});
  const base=rehearsalDir?resolve(rehearsalDir):reactDir;
  const output=resolve(base,"dist-cupilupi"),manifestFile=resolve(base,"cupilupi-release-manifest.json");
  if(!await missing(output)||!await missing(manifestFile))throw new Error("Use a new CupiLupi candidate directory");
  if(rehearsalDir)await mkdir(base,{recursive:true});
  const vite=await import("vite");
  const {nativeRootConfig}=await import("../vite.cupilupi-root.config.mjs");
  const config=nativeRootConfig({release:true,outDir:output});
  await vite.build({...config,configFile:false,root:reactDir});
  await rename(resolve(output,"cupilupi-root.html"),resolve(output,"index.html"));
  const files=Object.create(null);
  async function visit(prefix){
    for(const entry of (await readdir(resolve(output,prefix),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
      const p=prefix+entry.name;
      if(entry.isDirectory())await visit(p+"/");
      else if(entry.isFile())files[p]=createHash("sha256").update(await readFile(resolve(output,p))).digest("hex");
      else throw new Error("Only regular static files may enter CupiLupi Pages");
    }
  }
  await visit("");
  const manifest={kind:"cupilupi-pages-release-v1",publishable:true,revision,convex:releaseConvex,
    routes:["prihlasenie"],files};
  await writeFile(manifestFile,JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
  console.log("Prepared",Object.keys(files).length,"pinned CupiLupi root files; not uploaded.");
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [revision,mode,path,...rest]=process.argv.slice(2);
  if(rest.length||(mode!==undefined&&(mode!=="--rehearsal"||!path)))throw new Error("Use an exact revision, optionally with --rehearsal <folder>");
  await buildReleaseRoot(revision,mode?path:null);
}
