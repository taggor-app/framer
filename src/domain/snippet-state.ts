/**
 * What the plugin's custom code slot of a Framer site holds, read as a state. Framer
 * keeps one slot per plugin and per place of the page (`framer.setCustomCode`); the Taggor plugin
 * only ever writes the end of `<body>`. The slot's text is read back with the same strict reader
 * that defines the snippet (`readLoaderSnippet`), never by searching inside it.
 */
import { readLoaderSnippet } from "../shared/index.ts";

/** One custom code slot as Framer reports it. */
export interface CustomCodeSlot {
  /** The plugin's HTML in the slot, or `null` when the plugin has none there. */
  readonly html: string | null;
  /** The person turned the plugin's code off in Framer's site settings; a plugin cannot undo it. */
  readonly disabled: boolean;
}

/** The state of the snippet on a Framer site. */
export type SnippetState =
  /** The plugin has no code on the site. */
  | { readonly kind: "absent" }
  /** The snippet of the wanted site key is there. */
  | { readonly kind: "installed"; readonly siteKey: string; readonly disabled: boolean }
  /** A Taggor snippet is there, of another site key or loader origin than the wanted one. */
  | { readonly kind: "other"; readonly siteKey: string; readonly disabled: boolean }
  /** The slot holds a text this version of the plugin does not write. */
  | { readonly kind: "unknown"; readonly disabled: boolean };

/**
 * Reads the state of the snippet.
 *
 * Inputs: the slot at the end of `<body>`, the loader origin and the site key the settings ask
 * for (`null` when they name no valid key). Output: the state. Errors: none. Side effects: none.
 */
export function snippetState(
  slot: CustomCodeSlot,
  loaderOrigin: string,
  wantedSiteKey: string | null,
): SnippetState {
  if (slot.html === null) return { kind: "absent" };
  const parts = readLoaderSnippet(slot.html);
  if (parts === null) return { kind: "unknown", disabled: slot.disabled };
  const wanted = parts.origin === loaderOrigin && parts.siteKey === wantedSiteKey;
  return { kind: wanted ? "installed" : "other", siteKey: parts.siteKey, disabled: slot.disabled };
}
