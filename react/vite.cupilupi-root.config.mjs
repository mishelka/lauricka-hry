import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

// Builds repository-authored source only. This is not a Pages release input:
// no official release marker or production endpoint, and no private bundle.
export default defineConfig({
  base:"/lauricka-hry/",
  publicDir:false,
  plugins:[react()],
  build:{outDir:"dist-cupilupi-native-preview",sourcemap:false,rollupOptions:{input:"cupilupi-root.html"}},
});
