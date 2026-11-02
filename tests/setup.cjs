/* eslint-disable @typescript-eslint/no-require-imports */
// Lets the tests import server modules outside Next.js: `import "server-only"`
// throws unless the bundler resolves it to its empty build, so do the same here.
const Module = require("node:module");
const path = require("node:path");
const empty = path.join(__dirname, "../node_modules/server-only/empty.js");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? empty : resolve.call(this, request, ...rest);
};
