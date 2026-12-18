// Candidate mode only. No site publish, no local server, no user data.
// The legacy deployment path is maintained separately until a real release.
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,readdir,writeFile} from "node:fs/promises";
import {resolve,relative} from "node:path";
import {pathToFileURL} from "node:url";
import {shortcuts,archivedFallback} from "./staged-route-plan.mjs";

const root="/lauricka-hry/";
const oldRouter=root+"react",archive=root+"old";
const publicOrigin="https://mishelka.github.io";
export const releaseConvex="https://nautical-buzzard-42.convex.cloud";
const recorder="https://cupilupi-nahravky.cabledflea.chatgpt.site/lauricka-hry/sound-recorder";
const marker="cupilupi-pages-release-v1";
const revisionRule=/^[a-f0-9]{40}$/;
const shaRule=/^[0-9a-f]{64}$/;
const fixturePattern=/(?:cupilupi-fixture\.invalid|synthetic-fixture\.convex\.cloud|CupiLupiPagesPreviewV1|cupi-parent\.js|cupi-child-play\.js|Skúšobná verzia · iba testovacie účty|non-publishable|oai-authenticated-)/iu;
const privatePattern=/(?:\.chatgpt\.site|chatgpt\.site\/|vercel-bypass|CUPILUPI_(?:SIGNUP_TEST|GMAIL_REFRESH_TOKEN|GMAIL_CLIENT_SECRET)|glad-viper-9|localhost:\d|127\.0\.0\.1:\d)/iu;
const dangerousPath=/(?:\.(?:map|pem|key|sqlite|db|env|bak|zip|tgz)$|(?:^|\/)[._]?(?:fixtures?|testdata|private|sound-recorder)(?:\/|\.|$))/i;
const staticFile=/^(?:(?:assets|audio|icons)\/(?:[A-Za-z0-9][A-Za-z0-9_.-]*\/)*[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:js|css|svg|png|jpe?g|gif|webp|ico|woff2?|mp3|wav|ogg|m4a|json|wasm)|index\.html|favicon\.(?:ico|png|svg)|manifest\.webmanifest|robots\.txt|\.nojekyll)$/;
const hash=buffer=>createHash("sha256").update(buffer).digest("hex");
const own=(record,k)=>Object.hasOwn(record,k);
const fail=(code)=>{throw Error(code);};

async function missing(path,code){
  try{await lstat(path);fail(code);}catch(e){if(e.code!=="ENOENT")throw e;}
}
async function scan(dir,type){
  if(!(await lstat(dir)).isDirectory())fail("RELEASE_DIRECTORY_REQUIRED");
  const entries=new Map();
  async function visit(prefix){
    for(const ent of (await readdir(resolve(dir,prefix),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
      const p=prefix+ent.name;
      if(ent.isSymbolicLink()||/[\\\u0000-\u0020]/u.test(p))fail("UNSAFE_RELEASE_PATH");
      if(ent.isDirectory()){await visit(p+"/");continue;}
      if(!ent.isFile()||dangerousPath.test(p)||(type==="new"&&!staticFile.test(p)))fail("UNAPPROVED_RELEASE_FILE");
      const contents=await readFile(resolve(dir,p));
      if(/\.(?:html|css|js|json|svg|webmanifest)$/i.test(p)){
        const content=contents.toString("utf8");
        if(fixturePattern.test(content)||(type==="new"&&privatePattern.test(content)))fail("PRIVATE_OR_TEST_CONTENT");
      }
      entries.set(p,{contents,digest:hash(contents)});
    }
  }
  await visit("");
  return entries;
}
const text=(entries,p)=>entries.get(p)?.contents.toString("utf8")??"";
const exactMarker=(html,name,value)=>html.includes(`<meta name="${name}" content="${value}">`);
const referenced=(html,base)=>[...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)]
  .map(a=>a[1]).filter(x=>x.startsWith(base+"assets/")).map(x=>x.slice(base.length));
function validEntry(entries,base){
  const html=text(entries,"index.html");
  if(!html||/<meta\s[^>]*http-equiv\s*=\s*["']?refresh/i.test(html)||/location\s*\.\s*(?:replace|assign)\s*\(/i.test(html))fail("NOT_AN_APP_ENTRY");
  const refs=referenced(html,base);
  if(!refs.some(x=>x.endsWith(".js"))||refs.some(x=>!entries.has(x)))fail("ASSET_BASE_OR_MISSING_ENTRY");
  return html;
}

function productionManifest(value,revision,files){
  if(!value||value.kind!==marker||value.publishable!==true||value.revision!==revision||!revisionRule.test(revision)||
     value.convex!==releaseConvex||typeof value.files!=="object"||!value.files||Array.isArray(value.files)||
     Object.keys(value.files).length!==files.size)fail("RELEASE_MANIFEST_MISMATCH");
  for(const [p,f] of files)
    if(!own(value.files,p)||!shaRule.test(value.files[p])||f.digest!==value.files[p])fail("RELEASE_INPUT_CHECKSUM_MISMATCH");
  const routes=value.routes;
  if(!Array.isArray(routes)||routes.length>80||new Set(routes).size!==routes.length||
      routes.some(route=>typeof route!=="string"||! /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)?$/.test(route)||
        /^(?:react|old|assets|audio|icons|sound-recorder)(?:\/|$)/.test(route))||
      !routes.includes("prihlasenie"))fail("UNREVIEWED_NEW_ROUTES");
  return routes;
}
const knownArchived=["ucet","zvuky","yi","obojake","slova","doplnovacky","doplnovacky/dtnl","doplnovacky/b",
  "cudzie","vybrane-opakovanie","vybrane-b","vybrane-m","vybrane-p","vybrane-r","vybrane-s","vybrane-v","vybrane-z",
  "ratanie","nasobenie-5","delenie-5","adaptivne-opakovanie","kvietkova-pyramida","nasobenie-3","delenie-3","block-out"];
export function releaseRoute(path,search="",fragment="",routes=[]){
  if(path===root.slice(0,-1))return root+search+fragment;
  if(path===oldRouter||path===archive)return path+"/"+search+fragment;
  if(!path.startsWith(root)||path.length>300||search.length>1500||fragment.length>400)return null;
  const local=path.slice(root.length).replace(/\/$/,"");
  const hashParams=new URLSearchParams(fragment.replace(/^#/,""));
  // A reset or activation proof must never be copied into a legacy query.
  if(hashParams.has("aktivacia")||hashParams.has("reset")){
    const key=hashParams.has("aktivacia")?"aktivacia":"reset",values=hashParams.getAll(key);
    return hashParams.size===1&&values.length===1&&/^[a-f0-9]{64}$/.test(values[0])?root+"#"+key+"="+values[0]:root;
  }
  if(Object.hasOwn(shortcuts,local))return oldRouter+"/"+shortcuts[local]+search+fragment;
  if(routes.includes(local))return root+"?view="+encodeURIComponent(local)+fragment;
  const scoped=archivedFallback(path);
  const old=scoped??(knownArchived.includes(local)?oldRouter+"/?p="+encodeURIComponent(oldRouter+"/"+local):null);
  if(!old)return null;
  const q=search.replace(/^\?/,""),h=fragment.replace(/^#/,"");
  return old+(q?"&q="+encodeURIComponent(q):"")+(h?"&h="+encodeURIComponent(h):"");
}
export function releaseFallbackHtml(routes){
  const knownOld=knownArchived.map(n=>[oldRouter+"/"+n,archive+"/"+n]).flat();
  return `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><title>CupiLupi · Stránka sa nenašla</title>
<script>(()=>{const {root,archive,oldRouter,shortcuts,knownArchived,routes,knownOld,publicOrigin}=${JSON.stringify({root,archive,oldRouter,shortcuts,knownArchived,routes,knownOld,publicOrigin})};
function archivedFallback(path){const clear=path.replace(/\\/$/,"");if(!knownOld.includes(clear))return null;const p=clear.startsWith(archive+"/")?archive:oldRouter;return p+"/?p="+encodeURIComponent(clear);}
${releaseRoute.toString()}
if(location.origin===publicOrigin){const target=releaseRoute(location.pathname,location.search,location.hash,routes);if(target)location.replace(target);}
})();</script></head><body><main><h1>Stránka sa nenašla</h1><a href="${root}">Otvoriť CupiLupi</a></main></body></html>\n`;
}
const recorderPointer=()=>`<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="refresh" content="0;url=${recorder}"><title>CupiLupi · Nahrávacie štúdio</title></head><body><a rel="noreferrer" href="${recorder}">Otvoriť súkromné nahrávacie štúdio CupiLupi</a></body></html>\n`;
const shortcut=(route)=>`<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${oldRouter}/${route}"><title>CupiLupi · Staršia hra</title></head><body><a href="${oldRouter}/${route}">Otvoriť hru</a></body></html>\n`;

export async function packageRelease({newDir,reactDir,oldDir,manifestFile,output,revision}){
  if(!revisionRule.test(revision??"")||[newDir,reactDir,oldDir,manifestFile,output].some(x=>typeof x!=="string"||!x))fail("RELEASE_INPUT_REQUIRED");
  const target=resolve(output);
  for(const source of [newDir,reactDir,oldDir]){
    const p=resolve(source);
    if(!relative(p,target).startsWith(".."+(process.platform==="win32"?"\\":"/"))||
       !relative(target,p).startsWith(".."+(process.platform==="win32"?"\\":"/")))fail("SEPARATE_OUTPUT_REQUIRED");
    await missing(p+".non-publishable.json","NON_PUBLISHABLE_FIXTURE");
  }
  await missing(target,"RELEASE_OUTPUT_ALREADY_EXISTS");
  const candidate=await scan(newDir,"new"),react=await scan(reactDir,"legacy"),old=await scan(oldDir,"legacy");
  const routes=productionManifest(JSON.parse(await readFile(manifestFile,"utf8")),revision,candidate);
  const entry=validEntry(candidate,root);
  if(!exactMarker(entry,"cupilupi-release",marker)||!exactMarker(entry,"cupilupi-convex-url",releaseConvex)||
     !exactMarker(entry,"referrer","no-referrer"))fail("NEW_ROOT_CONTRACT_MISSING");
  validEntry(react,oldRouter+"/");
  validEntry(old,archive+"/");
  if(![...react].some(([file,{contents}])=>file.endsWith(".js")&&
      contents.includes("Prejsť do nového CupiLupi")&&contents.includes("/lauricka-hry/")))fail("LEGACY_OPT_IN_LINK_MISSING");
  if([...old].some(([file,{contents}])=>file.endsWith(".js")&&contents.includes("Prejsť do nového CupiLupi")))
    fail("ARCHIVE_NOT_INDEPENDENT");
  await mkdir(target,{recursive:false});
  // Write exactly the validated bytes; do not re-read mutable source builds.
  for(const [sub,entries] of [["",candidate],["react/",react],["old/",old]]){
    for(const [path,{contents}] of entries){
      const filename=resolve(target,sub+path);
      await mkdir(resolve(filename,".."),{recursive:true});
      await writeFile(filename,contents,{flag:"wx"});
    }
  }
  await mkdir(resolve(target,"sound-recorder"));
  await writeFile(resolve(target,"sound-recorder/index.html"),recorderPointer(),{flag:"wx"});
  await writeFile(resolve(target,"404.html"),releaseFallbackHtml(routes),{flag:"wx"});
  for(const [name,route] of Object.entries(shortcuts))await writeFile(resolve(target,name),shortcut(route),{flag:"wx"});
  return {target,revision,files:candidate.size+react.size+old.size+6};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [newDir,reactDir,oldDir,manifestFile,output,revision,...extra]=process.argv.slice(2);
  if(extra.length)fail("UNEXPECTED_RELEASE_ARGUMENT");
  const result=await packageRelease({newDir,reactDir,oldDir,manifestFile,output,revision});
  console.log("Prepared exact CupiLupi Pages candidate:",result.files,"files; not deployed.");
}
