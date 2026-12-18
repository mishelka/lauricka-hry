// Build the reviewed preschool and school games from the reviewed Glass source checkout,
// with an injectable, Convex-only progress store. No Vite server is started.
import {resolve} from "node:path";
import {sealLearningSounds,sealPreschoolSources,sealSchoolSources} from "./sealed-game-overlays.mjs";
import {pathToFileURL,fileURLToPath} from "node:url";
import {lstat} from "node:fs/promises";

const expected="ec592cdf726bae180d49ef6323ea185a8e9f1a1c";
const [source,out]=process.argv.slice(2);
if(!source||!out)throw new Error("Expected the Glass checkout and a new output directory");
const sourceRoot=resolve(source), output=resolve(out);
if(output===sourceRoot||output.startsWith(sourceRoot+"/"))throw new Error("Do not write over Glass source");
try{await lstat(output);throw new Error("Expected a new, empty output");}catch(e){if(e.code!=="ENOENT")throw e;}
const {execFileSync}=await import("node:child_process");
if(execFileSync("git",["-C",sourceRoot,"rev-parse","HEAD"],{encoding:"utf8"}).trim()!==expected||
  execFileSync("git",["-C",sourceRoot,"status","--porcelain","--","src/games","src/components","src/features/prototype/catalog.ts","src/features/prototype/gradeGames.ts","react/src"],{encoding:"utf8"}).trim())
  throw new Error("Review Glass source drift before packaging");
const reactFolder=fileURLToPath(new URL("../../react/",import.meta.url));
const sealedProgress={
  name:"require-convex-child-store",
  enforce:"pre",
  transform(code,id){
    const sourcePath=id.split("?")[0];
    for(const forbidden of ["react/src/main.jsx","react/src/App.jsx","react/src/utils/player.js","react/src/utils/gameStorage.js","react/src/utils/familyProgressScope.js","react/src/utils/useDevUnlock.js"]){
      if(sourcePath===resolve(sourceRoot,forbidden))throw new Error("Unscoped legacy module in child fixture: "+forbidden);
    }
    const overlay=sealPreschoolSources(sourceRoot,code,id)??sealSchoolSources(sourceRoot,code,id)??sealLearningSounds(sourceRoot,code,id);
    if(overlay!==undefined)return overlay;
    for(const game of ["number","letter"]){
      if(id.split("?")[0]!==resolve(sourceRoot,"src/games",game+"Progress.ts"))continue;
      const name=game[0].toUpperCase()+game.slice(1);
      const start=code.indexOf("export function read"+name+"Progress(");
      const end=code.indexOf("export function score"+name+"(",start);
      if(start<0||end<=start)throw new Error("Unrecognized game progress source");
      const before=code.slice(0,start).replace(/^import .*familyProgressScope\.js.*;\s*$/m,"")
        .replace(/^export const \w+_STORAGE_KEY = .*;\s*$/m,"")
        .replace(/^let memory:.*;\s*$/m,"");
      if(before.includes("familyProgressKey")||before.includes("localStorage"))throw new Error("Game storage is not isolated");
      return before+
        "export function read"+name+"Progress(){throw new Error('Verified child store required');}\n"+
        "export function save"+name+"Progress(){throw new Error('Verified child store required');}\n"+
        code.slice(end);
    }
  },
};
const vite=await import(pathToFileURL(resolve(reactFolder,"node_modules/vite/dist/node/index.js")).href);
await vite.build({
  configFile:false,root:reactFolder,base:"./",publicDir:false,define:{"process.env.NODE_ENV":JSON.stringify("production")},esbuild:{jsx:"automatic"},plugins:[sealedProgress],
  resolve:{dedupe:["react","react-dom"],
    alias:[{find:/^cupi-games\//,replacement:sourceRoot+"/src/games/"},
      {find:/^cupi-school\//,replacement:sourceRoot+"/react/src/games/slovencina/"},
      {find:/^cupi-school-math\//,replacement:sourceRoot+"/react/src/games/matematika/"},
      {find:/^cupi-school-words\//,replacement:sourceRoot+"/react/src/games/vybraneSlova/"},
      {find:/^cupi-school-utils\//,replacement:sourceRoot+"/react/src/utils/"},
      {find:/^cupi-school-data\//,replacement:sourceRoot+"/react/src/data/"},
      {find:/^cupi-game-ui\//,replacement:sourceRoot+"/react/src/atomic/"},
      {find:/^cupi-catalog\//,replacement:sourceRoot+"/src/features/prototype/"},
      {find:"cupi-sounds",replacement:sourceRoot+"/react/src/utils/learningSounds.js"}]},
  build:{outDir:output,assetsInlineLimit:0,sourcemap:false,
    rollupOptions:{
      input:resolve(reactFolder,"src/features/cupilupi/ChildPreview.tsx"),
      preserveEntrySignatures:"strict",
      external:["./cupi-pages-bridge.js"],
      output:{format:"es",entryFileNames:"cupi-child-play.js",assetFileNames:"[name]-[hash][extname]"},
    },
  },
});
