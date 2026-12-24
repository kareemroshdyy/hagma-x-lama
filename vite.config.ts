import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

// Static SPA for GitHub Pages. In production the app is served from
// /hagma-x-lama/, in dev from /.
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/hagma-x-lama/" : "/",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["brand/**/*"],
      manifest: {
        name: "Hagma x Lama — Live football",
        short_name: "Hagma x Lama",
        description: "Live scores, tables, stats and fan games for the Hagma x Lama tournament.",
        theme_color: "#062d44",
        background_color: "#062d44",
        display: "standalone",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "brand/logos/app-icon.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff,woff2}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/rest\//, /supabase/],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: { port: 3000 },
}));
