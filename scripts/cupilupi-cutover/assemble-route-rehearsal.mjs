// A standalone, explicitly non-publishable Pages routing rehearsal.
import {readFile,writeFile,cp,lstat,mkdir,readdir} from "node:fs/promises";
import {resolve,basename,dirname,relative} from "node:path";
import {createHash} from "node:crypto";
import {browser404Script,plannedRedirect,shortcuts} from "./staged-route-plan.mjs";

const input=process.argv.slice(2);
if(input.length!==4)throw new Error("Expected the synthetic parent/child fixture, clean /react and /old builds, and new output directory");
const [fixture,legacy,archive,target]=input.map(file=>resolve(file));
for(const other of [fixture,legacy,archive]){
  const rel=relative(other,target);
  if(!rel||!rel.startsWith("../")||!relative(target,other).startsWith("../"))throw new Error("Keep all rehearsal folders separate");
}
const marked=JSON.parse(await readFile(fixture+".non-publishable.json","utf8"));
if(marked.publishable!==false||!Array.isArray(marked.manifest))throw new Error("Expected a sealed, non-publishable input");
const fixtureHTML=await readFile(resolve(fixture,"index.html"),"utf8");
if(!fixtureHTML.includes('content="https://synthetic-fixture.convex.cloud"')||
   !fixtureHTML.includes('content="noindex,nofollow"'))throw new Error("Synthetic fixture only");
const sourceFiles=async base=>{
  const entries=await readdir(base,{recursive:true,withFileTypes:true});
  if(entries.some(e=>!e.isDirectory()&&!e.isFile()))throw new Error("Unsafe fixture tree entry");
  return entries.filter(e=>e.isFile()).map(e=>relative(base,resolve(e.parentPath,e.name))).sort();
};
const files=await sourceFiles(fixture);
if(files.some(name=>!(/^(assets|audio)\//.test(name)||name==="index.html")))throw new Error("Unexpected synthetic fixture artifact");
const same=await Promise.all(files.map(async(name,i)=>{
  const [path,hash]=marked.manifest[i]??[];
  return path===name&&hash===createHash("sha256").update(await readFile(resolve(fixture,name))).digest("hex");
}));
if(files.length!==marked.manifest.length||same.some(valid=>!valid))throw new Error("Fixture content does not match its manifest");
for(const [dir,base] of [[legacy,"react"],[archive,"old"]]){
  if(!(await lstat(dir)).isDirectory())throw new Error("Missing legacy static build");
  const oldHTML=await readFile(resolve(dir,"index.html"),"utf8");
  const scripts=(await sourceFiles(dir)).filter(name=>name.startsWith("assets/")&&name.endsWith(".js"));
  if(!oldHTML.includes('src="/lauricka-hry/'+base+'/assets/')||oldHTML.includes("synthetic-fixture.convex.cloud")||!scripts.length)
    throw new Error("Wrong legacy app base");
  for(const path of scripts){
    const body=await readFile(resolve(dir,path),"utf8");
    if(/glad-viper-9\.|convex\.site|cabledflea\.chatgpt\.site/.test(body))throw new Error("Live services are not permitted in this rehearsal");
  }
}
const workflow=await readFile(new URL("../../.github/workflows/pages.yml",import.meta.url),"utf8");
const recorder=workflow.match(/cat > public\/sound-recorder\/index\.html <<'EOF'\n([\s\S]*?)\n\s+EOF/);
if(!recorder)throw new Error("Public recorder pointer not found in the current unchanged workflow");

await cp(fixture,target,{recursive:true,errorOnExist:true,force:false});
await cp(archive,resolve(target,"old"),{recursive:true,errorOnExist:true,force:false});
await cp(legacy,resolve(target,"react"),{recursive:true,errorOnExist:true,force:false});
await mkdir(resolve(target,"sound-recorder"));
await writeFile(resolve(target,"sound-recorder","index.html"),recorder[1].replace(/^          /gm,"")+"\n");
const header='<meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">';
const jump=async(path,destination)=>{
  if(!destination?.startsWith("/lauricka-hry/")||!/^[a-z0-9/-]+$/.test(destination))throw new Error("Unsafe redirect target");
  await writeFile(resolve(target,path),
    `<!doctype html><html lang="sk"><head>${header}<title>CupiLupi</title><script>if(location.origin==="https://cupilupi-fixture.invalid")location.replace(${JSON.stringify(destination)});</script></head><body><p><a href="${destination}">Pokračovať do CupiLupi</a></p></body></html>\n`);
};
for(const shortcut of Object.keys(shortcuts))await jump(shortcut,plannedRedirect("/lauricka-hry/"+shortcut));
await writeFile(resolve(target,"404.html"),
  `<!doctype html><html lang="sk"><head>${header}<title>Stránka sa nenašla · CupiLupi</title><script>${browser404Script()}</script></head><body><h1>Stránka sa nenašla</h1><p><a href="/lauricka-hry/">Nové CupiLupi</a> · <a href="/lauricka-hry/react/">Pôvodná hra</a></p></body></html>\n`);
const marker=JSON.stringify({kind:"synthetic-pages-route-rehearsal",publishable:false,host:"cupilupi-fixture.invalid"})+"\n";
await writeFile(resolve(target,".non-publishable.json"),marker);
await writeFile(resolve(dirname(target),basename(target)+".non-publishable.json"),marker);
console.log("Offline Pages route rehearsal assembled; not publishable.");
