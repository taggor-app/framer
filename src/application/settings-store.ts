/**
 * Where the plugin's settings live: one text in the Framer project's plugin data, so
 * everyone who opens the project sees the same site keys. Only public site keys are stored.
 */
import { parseSettings, serializeSettings, type Settings } from "../domain/settings.ts";
import type { FramerPort } from "./ports.ts";

/** The plugin data key of the settings. */
export const SETTINGS_KEY = "settings";

/**
 * Reads the settings of the project.
 * Inputs: Framer. Output: the settings, empty when none were saved or the stored text is damaged.
 * Errors: rejects when Framer cannot be read. Side effects: none.
 */
export async function loadSettings(framer: FramerPort): Promise<Settings> {
  return parseSettings(await framer.readPluginData(SETTINGS_KEY));
}

/**
 * Saves the settings in the project.
 * Inputs: Framer and the settings. Output: none. Errors: rejects when Framer refuses the write.
 * Side effects: one plugin data write.
 */
export async function saveSettings(framer: FramerPort, settings: Settings): Promise<void> {
  await framer.writePluginData(SETTINGS_KEY, serializeSettings(settings));
}
