import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  publicDir: false,
  resolve: { dedupe: ["react", "react-dom", "react-router", "react-router-dom"] },
  plugins: [react(), {
    name: "glass-preview-start",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split("?")[0] !== "/") return next();
        response.writeHead(302, { Location: "/glass-atoms.html" });
        response.end();
      });
    },
  }],
  build: {
    outDir: "dist-glass",
    rollupOptions: { input: ["glass-atoms.html", "glass-game.html"] },
  },
});
