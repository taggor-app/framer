/**
 * What the Taggor plugin needs from Framer and from the network, as ports. The use
 * cases of this folder see only these; `infrastructure/framer-port.ts` implements `FramerPort`
 * over Framer's plugin API.
 */
import type { CustomCodeSlot } from "../domain/snippet-state.ts";

/** The four places of a page Framer takes custom code for. */
export type CustomCodeLocation = "headStart" | "headEnd" | "bodyStart" | "bodyEnd";

/** The plugin's custom code on the site, per place. */
export type CustomCode = Readonly<Record<CustomCodeLocation, CustomCodeSlot>>;

/** The actions of the plugin that Framer lets a person do or not, by their role in the project. */
export type FramerAction = "editSnippet" | "saveSettings" | "insertComponent";

/** A code file of the Framer project, as far as the plugin reads it. */
export interface ProjectCodeFile {
  readonly name: string;
  readonly content: string;
  /** The address Framer inserts the file's component from; `null` when it exports none. */
  readonly componentUrl: string | null;
  /** Replaces the file's code. Output: the file as Framer now has it. */
  replaceContent(code: string): Promise<ProjectCodeFile>;
}

/** Framer, as the plugin uses it. Every method rejects when Framer refuses or cannot be reached. */
export interface FramerPort {
  /** The plugin's own custom code on the site (never anyone else's). */
  readCustomCode(): Promise<CustomCode>;
  /** Sets the plugin's code at one place, replacing what the plugin had there; `null` removes it. */
  writeCustomCode(location: CustomCodeLocation, html: string | null): Promise<void>;
  /** Calls back whenever the plugin's custom code changes. Output: the function that stops it. */
  watchCustomCode(listener: (code: CustomCode) => void): () => void;
  /** A text the plugin stored in the project under a key, or `null`. */
  readPluginData(key: string): Promise<string | null>;
  /** Stores a text in the project under a key. */
  writePluginData(key: string, value: string): Promise<void>;
  /** Whether the person may do an action now. */
  allows(action: FramerAction): boolean;
  /** Calls back when the answer of `allows` changes. Output: the function that stops it. */
  watchAllows(action: FramerAction, listener: (allowed: boolean) => void): () => void;
  /** The project's code files. */
  listCodeFiles(): Promise<readonly ProjectCodeFile[]>;
  /** Creates a code file. Output: the file as Framer created it. */
  createCodeFile(name: string, code: string): Promise<ProjectCodeFile>;
  /** Puts an instance of a component on the canvas, with values for its property controls. */
  addComponent(url: string, controls: Readonly<Record<string, string>>): Promise<void>;
}

/**
 * Reads a public JSON document.
 * Inputs: an absolute URL. Output: the decoded JSON, untrusted. Errors: rejects on a network
 * failure, a status outside 2xx or a body that is not JSON. Side effects: one GET, no credentials.
 */
export type ReadJson = (url: string) => Promise<unknown>;
