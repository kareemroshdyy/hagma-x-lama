import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Live tournament data is fetched per request; pages opt into dynamic
  // rendering with `export const dynamic = "force-dynamic"`.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
