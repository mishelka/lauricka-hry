// Assemble only the reviewed parent shell, not the private Site or the game
// checkout. This is deliberately a NON-publishable partial fixture.
import {mkdir,readFile,writeFile,copyFile,readdir,lstat} from "node:fs/promises";
import {resolve,relative,sep,dirname} from "node:path";
import {createHash} from "node:crypto";

const args=process.argv.slice(2);
const enrollment=args.includes("--enrollment");
const passwords=args.includes("--password")||args.includes("--password-mail");
const passwordMail=args.includes("--password-mail");
const addChild=args.includes("--add-child");
const signup=args.includes("--signup");
const [source,bridge,output,cloud,childBuild]=args.filter(arg=>!["--enrollment","--password","--password-mail","--add-child","--signup"].includes(arg));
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
// Preserve the established parent editor, but require the current password
// in the same authenticated mutation as the write; no reusable unlock token.
app=one(app,'dateOfBirth,gender:String(values.get("gender")??"unspecified")};',
  'dateOfBirth,gender:String(values.get("gender")??"unspecified"),parentPassword:String(values.get("parentPassword")??"")};'+
  'const confirmation=event.currentTarget.elements.namedItem("parentPassword");if(confirmation)confirmation.value="";');
app=one(app,'response.status===400?"Skontroluj meno, ročník a dátum narodenia.":',
  'response.status===429?"Priveľa pokusov. Počkaj chvíľu a skús znova.":response.status===401?"Heslo sa nepodarilo overiť. Skús to znova.":response.status===400?"Skontroluj meno, ročník a dátum narodenia.":');
app=one(app,'error&&r.jsx("p",{role:"alert",children:error}),\n    r.jsxs("div",{className:"cupi-parent-form-actions",children:[r.jsx(L,{type:"submit",disabled:busy,children:busy?"Ukladám…":"Uložiť zmeny"})',
  'r.jsx(CupiInput,{password:true,name:"parentPassword",label:"Tvoje rodičovské heslo",required:true,maxLength:128,autoComplete:"section-guardian current-password",disabled:busy}),'+
  'error&&r.jsx("p",{role:"alert",children:error}),\n    r.jsxs("div",{className:"cupi-parent-form-actions",children:[r.jsx(L,{type:"submit",disabled:busy,children:busy?"Ukladám…":"Uložiť zmeny"})');
if(signup){
  app=one(app,'function ParentAccess({parentOnly,initialReset})','function ParentAccess({parentOnly,initialReset,onSignup})');
  app=one(app,'r.jsx(re,{parentOnly});','r.jsx(re,{parentOnly,onSignup});');
  app=one(app,'function re({parentOnly:e=!1})','function re({parentOnly:e=!1,onSignup})');
  app=one(app,'if(!j&&location.hash==="#registracia")','if(!onSignup&&!j&&location.hash==="#registracia")');
  app=one(app,'(t==null?void 0:t.role)==="child"&&r.jsx("p",',
    '!t&&d&&!y&&u==="sign-in"&&onSignup&&r.jsx(L,{variant:"quiet",type:"button",onClick:onSignup,children:"Vytvoriť rodičovský účet"}),'+
    '(t==null?void 0:t.role)==="child"&&r.jsx("p",');
  app=one(app,'const host=document.getElementById("root");if(host)N(host).render(r.jsx(ParentAccess,{parentOnly:true,initialReset:null}));','');
  app+="\n"+await readFile(new URL("parent-signup-view.js",import.meta.url),"utf8")+
    '\nconst host=document.getElementById("root");if(host)N(host).render(r.jsx(CupiSignupShell,{}));\n';
}
if(addChild){
  await copyFile(new URL("add-child-profile.css",import.meta.url),resolve(target,"assets","add-child-profile.css"));
  const first=app.indexOf("function AddChildForm("),last=app.indexOf("import {G as ParentGameMenu",first);
  if(first<0||last<=first||!app.slice(first,last).includes('label:"Heslo dieťaťa"'))throw new Error("Unreviewed add-child component");
  app=app.slice(0,first)+await readFile(new URL("add-child-profile-view.js",import.meta.url),"utf8")+"\n"+app.slice(last);
  app=one(app,'children:[...current.children.filter(old=>old.username!==child.username),child]',
    'children:[...current.children.filter(old=>old.key!==child.key),child]');
  app=one(app,'Detský účet je vytvorený. Prihlasovanie do detských hier zatiaľ nie je dostupné.',
    'Profil je vytvorený. Prihlasovacie meno a PIN nastavíš v Správe prístupov.');
}
if(enrollment){
  app=one(app,'if(u==="forgot"&&!t)return','if(u==="enroll-transfer"&&!t)return r.jsx(CupiTransferEnrollment,{onBack:()=>{focusSignIn.current=true;H("sign-in");},onSuccess:account=>{i(account);E(account);}});if(u==="forgot"&&!t)return');
  app=one(app,',t&&r.jsx(L,{variant:"quiet",type:"button",disabled:y,onClick:()=>void Z(),children:"Odhlásiť sa"})',
    ',d&&!y&&!t&&u==="sign-in"&&r.jsx(L,{variant:"quiet",type:"button",onClick:()=>H("enroll-transfer"),children:"Mám kód na prenos"}),t&&r.jsx(L,{variant:"quiet",type:"button",disabled:y,onClick:()=>void Z(),children:"Odhlásiť sa"})');
  app+="\n"+await readFile(new URL("transfer-enrollment-view.js",import.meta.url),"utf8");
}
let childCss="";
if(childBuild){
  const childFolder=resolve(childBuild), entries=(await readdir(childFolder)).sort();
  const styles=entries.filter(n=>/^(?:style|ChildPreview)-[A-Za-z0-9_-]+\.css$/.test(n));
  const assetPattern=/^[a-zA-Z0-9-]+-[a-zA-Z0-9_-]{8}\.(?:png|svg|webp|jpg|jpeg|mp3|woff2)$/;
  if(entries.length>230||!entries.includes("cupi-child-play.js")||styles.length!==1||
    entries.some(n=>n!=="cupi-child-play.js"&&n!==styles[0]&&!assetPattern.test(n)))
    throw new Error("Unreviewed child preview bundle");
  for(const name of entries)await copyFile(resolve(childFolder,name),resolve(target,"assets",name));
  childCss=styles[0];
  app=one(app,'if(e&&t?.role==="parent")return','if(t?.role==="child")return r.jsx(CupiChildPreviewHost,{id:t.id,signOut:()=>void Z()});if(e&&t?.role==="parent")return');
  app+= `\nfunction CupiChildPreviewHost({id,signOut}){const node=v.useRef(null),action=v.useRef(signOut),[error,setError]=v.useState(false);action.current=signOut;v.useEffect(()=>{let clean=null,live=true;import("./cupi-child-play.js").then(mod=>{if(live&&node.current)clean=mod.mountChildPreview(node.current,id,()=>action.current());}).catch(()=>{if(live)setError(true);});return ()=>{live=false;if(clean)clean();};},[id]);return error?r.jsxs("main",{children:[r.jsx("p",{role:"alert",children:"Hru sa nepodarilo načítať."}),r.jsx("button",{type:"button",onClick:signOut,children:"Odhlásiť sa"})]}):r.jsx("div",{ref:node});}\n`;
  const clips="a a-long a-umlaut b c c-caron ch d d-caron dz dz-caron e-sk-elektricka e-long f g h-sk-hroch-v2 i-sk i-long j k l l-long l-caron m n n-caron o o-long o-circumflex p q r r-long s s-caron t t-caron u-sk-ucho-v2 u-long v w x y-sk-ypsilon-v2 y-long z-sk-zet z-caron".split(" ");
  await mkdir(resolve(target,"audio/pismenka-v4"),{recursive:true});
  for(const clip of clips)await copyFile(resolve(root,"audio/pismenka-v4",clip+".mp3"),resolve(target,"audio/pismenka-v4",clip+".mp3"));
}
app=one(app,'Si prihlásený do svojho detského účtu.','Prihlásenie dieťaťa je overené. Hry táto skúšobná obrazovka nespúšťa.');
check(app,"parent entry");
await writeFile(resolve(target,"assets","cupi-parent.js"),app);

const html=`<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta name="cupilupi-convex-preview-url" content="${backend.origin}">${signup?'<meta name="cupi-parent-signup-preview" content="1">':""}${addChild?'<meta name="cupi-add-child-form" content="1">':""}${passwords?'<meta name="cupi-parent-password" content="1">':""}${passwordMail?'<meta name="cupi-parent-reset-mail" content="1">':""}${enrollment?'<meta name="cupilupi-preview-enrollment" content="1">':""}<title>CupiLupi – skúšobný rodičovský profil</title>
<link rel="icon" href="./assets/cupilup-DoEDNZ3n.svg">${[...names,...(childCss?[childCss]:[]),...(addChild?["add-child-profile.css"]:[])].filter(n=>n.endsWith(".css")).map(n=>`<link rel="stylesheet" href="./assets/${n}">`).join("")}
<script type="module" src="./assets/cupi-parent.js"></script></head><body><p role="note">Skúšobná verzia · iba testovacie účty</p><div id="root"></div></body></html>`;
await writeFile(resolve(target,"index.html"),html);
const files=[...(await readdir(target,{recursive:true,withFileTypes:true}))
  .filter(f=>f.isFile()).map(f=>relative(target,resolve(f.parentPath,f.name)))].sort();
const manifest=await Promise.all(files.map(async name=>[name,createHash("sha256").update(await readFile(resolve(target,name))).digest("hex")]));
const marker=resolve(dirname(target),target.split(sep).at(-1)+".non-publishable.json");
await writeFile(marker,JSON.stringify({kind:childBuild?"partial-parent-and-child-preview":"partial-parent-preview",publishable:false,manifest},null,2)+"\n");
console.log("Prepared",files.length,"reviewed assets; not publishable.");
