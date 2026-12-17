// Assemble only the reviewed parent shell, not the private Site or the game
// checkout. This is deliberately a NON-publishable partial fixture.
import {mkdir,readFile,writeFile,copyFile,readdir,lstat} from "node:fs/promises";
import {resolve,relative,sep,dirname} from "node:path";
import {createHash} from "node:crypto";

const [source,bridge,output,cloud]=process.argv.slice(2);
if(!source||!bridge||!output||!cloud)throw new Error("Expected client artifact, bundled bridge, output and isolated Convex host");
const backend=new URL(cloud);
if(backend.protocol!=="https:"||!/^[a-z0-9.-]+\.convex\.cloud$/.test(backend.hostname)||
  backend.port||backend.username||backend.password||backend.pathname!=="/"||backend.search||backend.hash||
  /(?:^|\.)glad-viper-9\./.test(backend.hostname))throw new Error("Expected a separate preview deployment");
const target=resolve(output);
const root=resolve(source);
const isOutside=(path)=>path.split(sep).includes("..");
if(target===root||!isOutside(relative(root,target))||!isOutside(relative(target,root)))
  throw new Error("Keep preview output separate from the source");
try{await lstat(target);throw new Error("Use an empty, new output directory");}catch(e){if(e.code!=="ENOENT")throw e;}
await mkdir(resolve(target,"assets","parent-child-avatars"),{recursive:true});

const names=[
  "birth-date-shared-v66.js","cupi-form-controls-v76.js","preview-B0vc_lzQ.js","preview-Di4n4Lni.css",
  "glass-game-DpBq8pXS.css","MobileFilterDock-0JT1oCej.js","MobileFilterDock-BHBIDU00.css","PrototypeApp-DB2ylMLR.css","family-parent-app-v69.css",
  "selector-standard-intrinsic-v67.css","cupi-form-controls-v76.css","cupilup-DoEDNZ3n.svg",
];
const disallowed=/(?:Lauričk|Amálk|bacikova\.michaela|oai-authenticated-|chatgpt\.site|localWordsDemo|approvedNumberMastery|glad-viper-9\.eu)/iu;
const check=(value,name)=>{if(disallowed.test(value))throw new Error("Private or legacy marker in "+name);};
for(const name of names){
  const content=await readFile(resolve(root,"assets",name),"utf8");
  check(content,name);
  await writeFile(resolve(target,"assets",name),content);
}
for(const name of ["nunito-latin-BzFMHfZw.woff2","nunito-latin-ext-CXYtwYOx.woff2"])
  await copyFile(resolve(root,"assets",name),resolve(target,"assets",name));
const avatarNames=["rocket","saturn","dino","egg","math","abacus","flower","fox","bunny","unicorn","axolotl","rainbow","storm"];
for(const name of avatarNames){
  const content=await readFile(resolve(root,"assets","parent-child-avatars",name+".svg"),"utf8");
  check(content,name);
  await writeFile(resolve(target,"assets","parent-child-avatars",name+".svg"),content);
}
await copyFile(bridge,resolve(target,"assets","cupi-pages-bridge.js"));
// Pin the exact source entry and each patch; changing upstream needs a review.
function one(text,before,after){
  if(text.split(before).length!==2)throw new Error("Parent shell drift: "+before.slice(0,58));
  return text.replace(before,after);
}
let app=await readFile(resolve(root,"assets","family-parent-app-v76.js"),"utf8");
const tail=app.indexOf('const R=document.getElementById("root");var U;');
if(tail<0||!app.includes('then(([{prepareLocalWordsDemo:'))throw new Error("Unrecognized Site entry");
app=app.slice(0,tail)+'const host=document.getElementById("root");if(host)N(host).render(r.jsx(ParentAccess,{parentOnly:true,initialReset:null}));\n';
app=app.replace(/^const __vite__mapDeps=.*\n/m,"");
app=one(app,'import {splitDate','import {familyFetch as fetch} from "./cupi-pages-bridge.js";\nimport {splitDate');
app=one(app,'src:"/assets/parent-child-avatars/"','src:new URL("./parent-child-avatars/",import.meta.url).href');
app=one(app,'PIN bol uložený. Prihlásenie detí zatiaľ nie je zapnuté.','PIN bol uložený.');
app=one(app,'profile.canSetChildPin&&selected!==child.key','profile.canSetChildPin&&!child.pinUsername&&selected!==child.key');
app=one(app,'e?"E-mail rodiča":"E-mail rodiča alebo prihlasovacie meno dieťaťa"','"E-mail rodiča alebo prihlasovacie meno dieťaťa"');
app=one(app,'V=f||e&&!t','V=f');
app=one(app,'!t&&d&&(!P||!!m)&&r.jsx(L,{variant:"quiet",type:"button",disabled:y,onClick:()=>H(f||P?"sign-in":"register")','false&&r.jsx(L,{variant:"quiet",type:"button",disabled:y,onClick:()=>H(f||P?"sign-in":"register")');
// Profile writes and gameplay are not part of this parent shell fixture. Do not
// advertise controls that cannot commit or allow a child into an unscoped demo.
app=one(app,'child.key&&r.jsxs("div",{className:"cupi-child-actions",hidden:adding||!!inline,children:[\n        r.jsx(L,{type:"button",variant:"quiet",onClick:event=>onEdit(child,event.currentTarget),"aria-label":"Upraviť profil – "+name,children:"Upraviť"}),','child.key&&r.jsxs("div",{className:"cupi-child-actions",hidden:adding||!!inline,children:[');
app=one(app,'Si prihlásený do svojho detského účtu.','Prihlásenie dieťaťa je overené. Hry táto skúšobná obrazovka nespúšťa.');
check(app,"parent entry");
await writeFile(resolve(target,"assets","cupi-parent.js"),app);

const html=`<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex,nofollow">
<meta name="cupilupi-convex-preview-url" content="${backend.origin}"><title>CupiLupi – skúšobný rodičovský profil</title>
<link rel="icon" href="./assets/cupilup-DoEDNZ3n.svg">${names.filter(n=>n.endsWith(".css")).map(n=>`<link rel="stylesheet" href="./assets/${n}">`).join("")}
<script type="module" src="./assets/cupi-parent.js"></script></head><body><p role="note">Skúšobná verzia · iba testovacie účty</p><div id="root"></div></body></html>`;
await writeFile(resolve(target,"index.html"),html);
const files=["index.html",...(await readdir(resolve(target,"assets"),{recursive:true,withFileTypes:true}))
  .filter(f=>f.isFile()).map(f=>relative(target,resolve(f.parentPath,f.name)))].sort();
const manifest=await Promise.all(files.map(async name=>[name,createHash("sha256").update(await readFile(resolve(target,name))).digest("hex")]));
const marker=resolve(dirname(target),target.split(sep).at(-1)+".non-publishable.json");
await writeFile(marker,JSON.stringify({kind:"partial-parent-preview",publishable:false,manifest},null,2)+"\n");
console.log("Prepared",files.length,"reviewed assets; not publishable.");
