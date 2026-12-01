/**
 * The tags of the components a Taggor site serves, read from the site's public manifest
 * (`GET <loader origin>/m/<site key>.json`, public and readable from any
 * origin), to suggest tags in the plugin. A suggestion only: when the manifest cannot
 * be read the list is empty and the person types the tag (with Taggor down, nothing else
 * changes).
 */
import { isComponentTag, isLoaderOrigin } from "../shared/index.ts";
import { isSiteKey } from "@taggor/contract/zod-free";

import type { ReadJson } from "./ports.ts";

/** At most this many suggestions (a site's plan allows fewer components than this). */
const MAX_TAGS = 200;

/**
 * Reads the tags of a site's active components.
 *
 * Inputs: the reader, the loader origin and a site key. Output: the tags, sorted, each a valid
 * component tag; empty for a malformed key or origin (no request is made), a failed read or an
 * answer of another shape. The answer is untrusted and read field by field. Errors: none.
 * Side effects: at most one GET.
 */
export async function readSiteTags(
  readJson: ReadJson,
  loaderOrigin: string,
  siteKey: string,
): Promise<readonly string[]> {
  if (!isSiteKey(siteKey) || !isLoaderOrigin(loaderOrigin)) return [];
  let manifest: unknown;
  try {
    manifest = await readJson(`${loaderOrigin}/m/${siteKey}.json`);
  } catch {
    return [];
  }
  const components = (manifest as { components?: unknown } | null)?.components;
  if (!Array.isArray(components)) return [];
  const tags = new Set<string>();
  for (const component of components as unknown[]) {
    const { tag, status } = (component ?? {}) as { tag?: unknown; status?: unknown };
    if (isComponentTag(tag) && status === "active") tags.add(tag);
  }
  return [...tags].sort().slice(0, MAX_TAGS);
}
