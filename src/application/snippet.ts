/**
 * Installing and removing the site's Taggor snippet on a Framer site, through the
 * plugin's custom code slot at the end of `<body>`: Framer adds it to every published page, after
 * the page's own content and scripts, so the `async` loader never runs before the parser reaches
 * anything the page declares.
 *
 * Framer keeps one slot per plugin and place and a write replaces it, so the site never carries
 * the plugin's snippet twice; this module also skips a write that would change nothing.
 */
import { loaderSnippet } from "../shared/index.ts";

import { activeSiteKey, type Settings } from "../domain/settings.ts";
import type { CustomCodeLocation, FramerPort } from "./ports.ts";
import { saveSettings } from "./settings-store.ts";

/** The one place the plugin writes. */
export const SNIPPET_LOCATION: CustomCodeLocation = "bodyEnd";

/** What installing did. */
export type InstallOutcome =
  /** The snippet of `siteKey` is on the site; `changed` is false when it already was. */
  | { readonly ok: true; readonly siteKey: string; readonly changed: boolean }
  /** Nothing was written: the chosen environment has no valid site key, or Framer forbids it. */
  | { readonly ok: false; readonly reason: "invalid_site_key" | "not_allowed" };

/** What removing did. */
export type RemoveOutcome =
  | { readonly ok: true; readonly changed: boolean }
  | { readonly ok: false; readonly reason: "not_allowed" };

/**
 * Puts the snippet of the chosen environment's site key on the site and saves the settings.
 *
 * Inputs: Framer, the settings as the person left them and the loader origin. Output: the
 * outcome. A malformed site key is refused before anything is read or written. Errors: rejects
 * when Framer fails. Side effects: at most one custom code write, then one plugin data write.
 */
export async function installSnippet(
  framer: FramerPort,
  settings: Settings,
  loaderOrigin: string,
): Promise<InstallOutcome> {
  const siteKey = activeSiteKey(settings);
  if (siteKey === null) return { ok: false, reason: "invalid_site_key" };
  if (!framer.allows("editSnippet") || !framer.allows("saveSettings")) {
    return { ok: false, reason: "not_allowed" };
  }
  const html = loaderSnippet(loaderOrigin, siteKey);
  const current = await framer.readCustomCode();
  const changed = current[SNIPPET_LOCATION].html !== html;
  if (changed) await framer.writeCustomCode(SNIPPET_LOCATION, html);
  await saveSettings(framer, settings);
  return { ok: true, siteKey, changed };
}

/**
 * Takes the plugin's snippet off the site.
 *
 * Inputs: Framer. Output: the outcome; `changed` is false when there was none. Errors: rejects
 * when Framer fails. Side effects: at most one custom code write. The settings stay.
 */
export async function removeSnippet(framer: FramerPort): Promise<RemoveOutcome> {
  if (!framer.allows("editSnippet")) return { ok: false, reason: "not_allowed" };
  const current = await framer.readCustomCode();
  const changed = current[SNIPPET_LOCATION].html !== null;
  if (changed) await framer.writeCustomCode(SNIPPET_LOCATION, null);
  return { ok: true, changed };
}
