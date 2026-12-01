/**
 * What the Taggor plugin for Framer remembers about a Framer project: the site's two
 * site keys (one per environment) and which environment this Framer site is. Site
 * keys are public ids (they are in every page that loads the site), so the plugin holds no
 * credential. The stored text is untrusted when read back: Framer keeps it in the project, where
 * any collaborator or another version of the plugin may have written it.
 */
import { isSiteKey } from "@taggor/contract/zod-free";

/** The two environments of a Taggor site. */
export const ENVIRONMENTS = ["production", "staging"] as const;

/** One of `ENVIRONMENTS`. */
export type Environment = (typeof ENVIRONMENTS)[number];

/** The plugin's settings of one Framer project. A key not given yet is an empty text. */
export interface Settings {
  readonly productionKey: string;
  readonly stagingKey: string;
  /** Which of the two keys the snippet of this Framer site carries. */
  readonly environment: Environment;
}

/** The settings of a project the plugin never saved anything in. */
export const EMPTY_SETTINGS: Settings = Object.freeze({
  productionKey: "",
  stagingKey: "",
  environment: "production",
});

/**
 * Whether a value names one of the two environments.
 * Inputs: any value. Output: a type guard. Errors: none. Side effects: none.
 */
export function isEnvironment(value: unknown): value is Environment {
  return value === "production" || value === "staging";
}

/**
 * A site key as a person typed or pasted it: the text without the spaces around it.
 * Inputs: the field's text. Output: the trimmed text, valid or not (`isSiteKey` decides).
 * Errors: none. Side effects: none.
 */
export function typedSiteKey(text: string): string {
  return text.trim();
}

/**
 * The site key the snippet carries: the key of the chosen environment.
 * Inputs: the settings. Output: the key, or `null` when that environment's key is missing or
 * malformed (nothing is ever installed for it). Errors: none. Side effects: none.
 */
export function activeSiteKey(settings: Settings): string | null {
  const key = settings.environment === "staging" ? settings.stagingKey : settings.productionKey;
  return isSiteKey(key) ? key : null;
}

/**
 * The settings as the text the plugin stores in the Framer project.
 * Inputs: the settings. Output: JSON. Errors: none. Side effects: none.
 */
export function serializeSettings(settings: Settings): string {
  return JSON.stringify({
    productionKey: settings.productionKey,
    stagingKey: settings.stagingKey,
    environment: settings.environment,
  });
}

/**
 * Reads stored settings back, field by field.
 *
 * Inputs: the stored text, or `null` when nothing was stored. Output: the settings; a text that
 * is not JSON, a key that is not a site key and an unknown environment each fall back to the
 * empty value, so a damaged store never reaches the snippet. Errors: none. Side effects: none.
 */
export function parseSettings(stored: string | null): Settings {
  if (stored === null) return EMPTY_SETTINGS;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return EMPTY_SETTINGS;
  }
  if (typeof value !== "object" || value === null) return EMPTY_SETTINGS;
  const record = value as Record<string, unknown>;
  const key = (candidate: unknown): string => (isSiteKey(candidate) ? candidate : "");
  return {
    productionKey: key(record["productionKey"]),
    stagingKey: key(record["stagingKey"]),
    environment: isEnvironment(record["environment"]) ? record["environment"] : "production",
  };
}
