import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 5173, open: false },
  build: {
    target: "es2020",
    cssMinify: true,
    assetsInlineLimit: 2048,
    // three.js (scene chunk, ~125 KB gz) is lazy-loaded on GPU devices only
    chunkSizeWarningLimit: 560,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        // standalone 3D product story — shares tokens/core only
        vitaFresca: resolve(import.meta.dirname, "vita-fresca/index.html"),
      },
    },
  },
});
