// Bundles the API into dist/index.js. Our own code (src/ and @eset/shared,
// which is TypeScript source) is bundled; npm packages stay external and are
// loaded from node_modules at run time.
import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  sourcemap: true,
  logLevel: "info",
  plugins: [
    {
      name: "externalize-npm",
      setup(b) {
        b.onResolve({ filter: /^[^./]/ }, (args) => {
          if (args.path.startsWith("@api/") || args.path.startsWith("@eset/")) return undefined;
          return { path: args.path, external: true };
        });
      },
    },
  ],
});
