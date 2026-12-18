import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {modulePath,sealLearningSounds,sealSchoolSources} from "../scripts/cupilupi-cutover/sealed-game-overlays.mjs";

import {releaseConvex} from "../scripts/cupilupi-cutover/package-release-pages.mjs";

const sourceRoot=fileURLToPath(new URL("../",import.meta.url));
const syntheticOrigin="https://synthetic-fixture.convex.cloud";
const meta=(name,value)=>'<meta name="'+name+'" content="'+value+'">';
const previewMeta=meta("cupilupi-native-preview-url",syntheticOrigin);
const safeSchoolGames={
  name:"native-school-games-use-only-convex",
  enforce:"pre",
  transform(code,id){
    const path=modulePath(id);
    for(const forbidden of ["react/src/App.jsx","react/src/main.jsx","react/src/utils/player.js","react/src/utils/gameStorage.js",
      "react/src/utils/familyProgressScope.js","react/src/utils/useDevUnlock.js"]){
      if(path===modulePath(resolve(sourceRoot,forbidden)))throw new Error("Unscoped legacy module in native CupiLupi game");
    }
    const match=[["YiGame","yi"],["ObojakeGame","obojake"]].find(([name])=>
      path===modulePath(resolve(sourceRoot,"react/src/games/slovencina",name+".jsx")));
    if(match){
      const game=match[1];
      // The public legacy source has an extra completion flag. Remove only
      // that exact old-storage signature before applying the scoped adapter.
      const legacy=`updateBestStars('${game}', stars, { completed: true })`;
      if(code.split(legacy).length!==2)throw new Error("Unreviewed school game write");
      code=code.replace(legacy,`updateBestStars('${game}', stars)`);
    }
    const sealed=sealSchoolSources(sourceRoot,code,id);
    if(match&&!sealed)throw new Error("Missing required Convex school score adapter");
    return sealed??sealLearningSounds(sourceRoot,code,id);
  },
};

// Default builds are visibly synthetic. Only the exact release builder opts into
// production metadata; neither build embeds a private site bundle.
export function nativeRootConfig({release=false,outDir}={}){
  const origin=release?releaseConvex:syntheticOrigin;
  return defineConfig({
  base:"/lauricka-hry/",
  publicDir:false,
  define:{
    __CUPILUPI_RELEASE__:JSON.stringify(release),
    __CUPILUPI_CONVEX_ORIGIN__:JSON.stringify(origin),
  },
  plugins:[safeSchoolGames,react(),...(release?[{
    name:"exact-cupilupi-release-entry",
    transformIndexHtml(html){
      if(html.split(previewMeta).length!==2)throw new Error("Unrecognized CupiLupi entry");
      return html.replace(previewMeta,meta("cupilupi-release","cupilupi-pages-release-v1")+"\n  "+meta("cupilupi-convex-url",origin));
    },
  }]:[])],
  build:{outDir:outDir??"dist-cupilupi-native-preview",sourcemap:false,rollupOptions:{input:resolve(sourceRoot,"react/cupilupi-root.html")}},
});
}

export default nativeRootConfig();
