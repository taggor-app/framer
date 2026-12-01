/**
 * Builds the text of the code file the plugin adds to a Framer project: the code
 * component of `code-component/taggor-component.tsx` and everything it imports (the shared tag
 * and attribute rules included), bundled by esbuild into one readable ES module that imports
 * only `react` and `framer`, the two modules Framer provides to a code file (the sources import a
 * stand-in, `code-component/framer-library.ts`, which this build swaps for `framer`). One source
 * for the rules: the file Framer compiles runs the same functions the plugin and the tests run.
 */
import { join } from "node:path";

import { withoutSourcePaths } from "../shared/source-paths.ts";
import { build } from "esbuild";

/** The name of the code file in the Framer project. */
export const COMPONENT_FILE_NAME = "TaggorComponent.tsx";

/**
 * The export condition that resolves the shared rules to their TypeScript sources wherever they
 * are installed, so every checkout of the plugin bundles the same code byte for byte.
 */
export const SOURCE_CONDITIONS: readonly string[] = ["taggor-source"];

/** The modules a Framer code file may import and this bundle leaves as imports. */
export const FRAMER_PROVIDED_MODULES: readonly string[] = ["react", "framer"];

const ENTRY = join(import.meta.dirname, "..", "code-component", "taggor-component.tsx");

/** The first lines of the file: what it is, for whoever opens it in Framer. */
const BANNER = [
  "// @ts-nocheck",
  "// Added by the Taggor plugin for Framer. It renders a Taggor component by its tag; the site's",
  "// Taggor snippet (the plugin installs it) turns the tag into the component on the published",
  "// site. Do not edit: the plugin replaces this file with its current version.",
].join("\n");

/**
 * Bundles the code file.
 *
 * Inputs: none (reads the sources of this workspace). Output: the file's text, without esbuild's
 * source-path comments (`withoutSourcePaths`). Errors: rejects on
 * an esbuild error (an import that does not resolve included).
 * Side effects: none (nothing is written).
 */
export async function buildComponentCode(): Promise<string> {
  const result = await build({
    entryPoints: [ENTRY],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2020",
    external: ["react"],
    conditions: [...SOURCE_CONDITIONS],
    // The stand-in for Framer's library becomes an import of the library itself.
    plugins: [
      {
        name: "framer-library",
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /\/framer-library\.ts$/ }, () => ({
            path: "framer",
            external: true,
          }));
        },
      },
    ],
    // Framer reports a code file's component only when it returns JSX: keep the JSX.
    jsx: "preserve",
    minify: false,
    legalComments: "inline",
    banner: { js: BANNER },
    write: false,
    logLevel: "silent",
  });
  const output = result.outputFiles[0];
  if (output === undefined) throw new Error("esbuild wrote no code file");
  return withoutSourcePaths(output.text);
}
