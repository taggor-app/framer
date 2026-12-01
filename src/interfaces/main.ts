/**
 * Entry of the Taggor plugin for Framer, the script of the plugin's window: opens the
 * window and mounts the view over Framer's real API. The only module that imports `@framer/plugin`;
 * passing `framer` to `framerPort` is also the type-check that `FramerApi` still matches it.
 * `__TAGGOR_COMPONENT_CODE__` is the code file's text, put in by the build (`scripts/build.ts`).
 */
import "@framer/plugin/framer.css";
import "./plugin.css";

import { DEFAULT_LOADER_ORIGIN } from "../shared/index.ts";
import { framer } from "@framer/plugin";

import { fetchJson } from "../infrastructure/read-json.ts";
import { framerPort } from "../infrastructure/framer-port.ts";
import { localeOf, translator } from "./messages.ts";
import { mountPlugin } from "./view.ts";

declare const __TAGGOR_COMPONENT_CODE__: string;
declare const __TAGGOR_COMPONENT_FILE_NAME__: string;

void framer.showUI({ position: "top right", width: 300, height: 560, resizable: "height" });

const root = document.getElementById("taggor-plugin");
if (root === null) throw new Error("the plugin window has no #taggor-plugin element");

const locale = localeOf(navigator.language);
document.documentElement.lang = locale;

mountPlugin(root, {
  framer: framerPort(framer),
  translate: translator(locale),
  loaderOrigin: DEFAULT_LOADER_ORIGIN,
  componentCode: { fileName: __TAGGOR_COMPONENT_FILE_NAME__, source: __TAGGOR_COMPONENT_CODE__ },
  readJson: fetchJson(window.fetch.bind(window)),
});
