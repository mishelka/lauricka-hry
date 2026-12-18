import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {modulePath,sealLearningSounds,sealSchoolSources} from "../scripts/cupilupi-cutover/sealed-game-overlays.mjs";

const sourceRoot=fileURLToPath(new URL("../",import.meta.url));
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

// Builds repository-authored source only. This is not a Pages release input:
// no official release marker or production endpoint, and no private bundle.
export default defineConfig({
  base:"/lauricka-hry/",
  publicDir:false,
  plugins:[safeSchoolGames,react()],
  build:{outDir:"dist-cupilupi-native-preview",sourcemap:false,rollupOptions:{input:"cupilupi-root.html"}},
});
