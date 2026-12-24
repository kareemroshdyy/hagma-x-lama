import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Static SPA for GitHub Pages. In production the app is served from
// /hagma-x-lama/, in dev from /.
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/hagma-x-lama/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: { port: 3000 },
}));
