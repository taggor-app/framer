/**
 * `npm run build`: writes the plugin Framer runs to `dist/plugin/` (`src/build/plugin.ts`).
 * With `--zip` (`npm run pack`) it also writes `dist/plugin.zip`, the file the Framer Marketplace
 * takes. Nothing outside `dist/` is written.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { buildPlugin, packPlugin } from "../src/build/plugin.ts";

const dist = join(import.meta.dirname, "..", "dist");
const pluginDir = join(dist, "plugin");

const files = await buildPlugin(pluginDir);
console.log(`framer-plugin: dist/plugin ready (${files.join(", ")})`);

if (process.argv.includes("--zip")) {
  const bytes = packPlugin(pluginDir);
  writeFileSync(join(dist, "plugin.zip"), bytes);
  console.log(`framer-plugin: dist/plugin.zip written (${String(bytes.length)} bytes)`);
}
