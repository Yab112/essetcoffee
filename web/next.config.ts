import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // app/global-not-found.tsx: branded 404 for addresses outside every layout.
  experimental: { globalNotFound: true },
  // Shared code is TypeScript source in packages/core and packages/ui.
  transpilePackages: ["@eset/core", "@eset/ui"],
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  // Addresses of the old website that search engines and old links may still use.
  async redirects() {
    return [
      { source: "/product", destination: "/en/coffees", permanent: true },
      { source: "/arrangemeeting", destination: "/en/meeting", permanent: true },
    ];
  },
  turbopack: {
    root: path.join(__dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
