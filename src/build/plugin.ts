/**
 * Builds the plugin Framer runs: the folder a Framer plugin is served from, and the
 * `.zip` of it the Marketplace takes.
 *
 *   index.html, icon.svg  copied from `public/`
 *   framer.json           the plugin's manifest (id, name, modes, icon), copied
 *   main.js, main.css     `src/interfaces/main.ts` bundled by esbuild with Framer's plugin API
 *                         (`@framer/plugin`) and React 18 (its peer); the code file's text is put in as a constant,
 *                         and the sheet loses its remote font files (`withoutRemoteResources`)
 *
 * The zip holds the folder's files plus `framer-plugin-packed.txt`, the marker Framer's own
 * `pack` command adds (framer-plugin-tools 1.2.3).
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { build } from "esbuild";

import { buildComponentCode, COMPONENT_FILE_NAME, SOURCE_CONDITIONS } from "./component-code.ts";
import { zip, type ZipEntry } from "./zip.ts";

const ROOT = join(import.meta.dirname, "..", "..");

/** The script of the plugin's window in Framer. */
export const PLUGIN_ENTRY = join(ROOT, "src", "interfaces", "main.ts");

/** The marker file of a packed plugin, and its content. */
export const PACKED_MARKER = Object.freeze({ name: "framer-plugin-packed.txt", content: "true" });

/** The files copied as they are, each from its place in the workspace. */
const COPIED: readonly (readonly [string, string])[] = [
  ["index.html", join(ROOT, "public", "index.html")],
  ["icon.svg", join(ROOT, "public", "icon.svg")],
  ["framer.json", join(ROOT, "framer.json")],
];

/**
 * Builds the plugin folder.
 *
 * Inputs: the folder to write (emptied first) and the window's script (the plugin's entry by
 * default). Output: the names of the files written, sorted.
 * Errors: rejects on an esbuild error (an import that does not resolve included). Side effects:
 * replaces the content of `outDir`; nothing else is written.
 */
export async function buildPlugin(
  outDir: string,
  entry: string = PLUGIN_ENTRY,
): Promise<readonly string[]> {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  await build({
    entryPoints: { main: entry },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    minify: true,
    conditions: [...SOURCE_CONDITIONS],
    legalComments: "none",
    outdir: outDir,
    define: {
      __TAGGOR_COMPONENT_CODE__: JSON.stringify(await buildComponentCode()),
      __TAGGOR_COMPONENT_FILE_NAME__: JSON.stringify(COMPONENT_FILE_NAME),
      "process.env.NODE_ENV": '"production"',
    },
    logLevel: "warning",
  });
  const styles = join(outDir, "main.css");
  writeFileSync(styles, withoutRemoteResources(readFileSync(styles, "utf8")));
  for (const [name, source] of COPIED) writeFileSync(join(outDir, name), readFileSync(source));
  return filesIn(outDir);
}

/**
 * Drops what a style sheet would fetch from another host: an `@import` of a remote sheet and a
 * `@font-face` whose file is remote.
 *
 * Framer's plugin sheet brings the Inter font as `@font-face` rules that point at Framer's asset
 * host; the plugin's window would then call another host every time it opens. Without them the
 * sheet's own fallback applies (`system-ui`), and the window asks the network for nothing but the
 * Taggor site's manifest.
 * Inputs: CSS. Output: the CSS without those rules. Errors: none. Side effects: none.
 */
export function withoutRemoteResources(css: string): string {
  return css
    .replace(/@import\s*(?:url\()?["']?https?:\/\/[^;]*;\s*/g, "")
    .replace(/@font-face\s*\{[^}]*url\(\s*["']?https?:\/\/[^}]*\}\s*/g, "");
}

/**
 * Packs a built plugin folder.
 *
 * Inputs: the folder `buildPlugin` wrote. Output: the bytes of the `.zip`: every file of the
 * folder, sorted by path, then the marker. Errors: throws when the folder cannot be read.
 * Side effects: none (the caller writes the file).
 */
export function packPlugin(pluginDir: string): Uint8Array {
  const entries: ZipEntry[] = filesIn(pluginDir)
    .filter((name) => name !== PACKED_MARKER.name)
    .map((name) => ({ name, data: readFileSync(join(pluginDir, ...name.split("/"))) }));
  entries.push({ name: PACKED_MARKER.name, data: Buffer.from(PACKED_MARKER.content, "utf8") });
  return zip(entries);
}

/** The files under a folder, as `/`-separated paths relative to it, sorted. */
function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}
