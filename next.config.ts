import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // app/global-not-found.tsx: branded 404 for addresses outside every layout.
  experimental: { globalNotFound: true },
  // TypeORM dynamically requires optional drivers; keep it out of the bundle.
  serverExternalPackages: ["typeorm", "pg", "nodemailer"],
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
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
