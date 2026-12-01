/**
 * `FramerPort` over Framer's plugin API. `FramerApi` is the part of the `framer`
 * object of the `@framer/plugin` package the Taggor plugin calls, written out with the package's
 * own signatures (5.1.0, `dist/index.d.ts`): the entry (`interfaces/main.ts`) passes the real
 * object, so the type-check fails if the package stops matching.
 */
import type {
  CustomCode,
  CustomCodeLocation,
  FramerAction,
  FramerPort,
  ProjectCodeFile,
} from "../application/ports.ts";

/** The protected methods of Framer's API the plugin calls (`ProtectedMethod` of the package). */
export type FramerApiMethod =
  | "setCustomCode"
  | "setPluginData"
  | "createCodeFile"
  | "addComponentInstance"
  | "CodeFile.setFileContent";

/** One export of a code file, as Framer reports it. */
export interface FramerApiCodeFileExport {
  /** `component` or `override`. */
  readonly type: string;
  readonly isDefaultExport: boolean;
  /** The module address of a component export. */
  readonly insertURL?: string;
}

/** A code file of the project (`CodeFile` of the package). */
export interface FramerApiCodeFile {
  readonly name: string;
  readonly content: string;
  readonly exports: readonly FramerApiCodeFileExport[];
  setFileContent(code: string): Promise<FramerApiCodeFile>;
}

/** The part of `framer` the plugin calls. */
export interface FramerApi {
  getCustomCode(): Promise<CustomCode>;
  setCustomCode(options: { html: string | null; location: CustomCodeLocation }): Promise<void>;
  subscribeToCustomCode(callback: (customCode: CustomCode) => void): () => void;
  getPluginData(key: string): Promise<string | null>;
  setPluginData(key: string, value: string | null): Promise<void>;
  isAllowedTo(...methods: [FramerApiMethod, ...FramerApiMethod[]]): boolean;
  subscribeToIsAllowedTo(
    ...args: [
      ...methods: [FramerApiMethod, ...FramerApiMethod[]],
      callback: (isAllowed: boolean) => void,
    ]
  ): () => void;
  getCodeFiles(): Promise<readonly FramerApiCodeFile[]>;
  createCodeFile(name: string, code: string): Promise<FramerApiCodeFile>;
  addComponentInstance(options: {
    url: string;
    attributes?: { controls?: Record<string, unknown> };
  }): Promise<unknown>;
}

/** The Framer methods each action of the plugin calls; all must be allowed for the action. */
const ACTION_METHODS: Readonly<Record<FramerAction, [FramerApiMethod, ...FramerApiMethod[]]>> = {
  editSnippet: ["setCustomCode"],
  saveSettings: ["setPluginData"],
  insertComponent: ["createCodeFile", "CodeFile.setFileContent", "addComponentInstance"],
};

function projectCodeFile(file: FramerApiCodeFile): ProjectCodeFile {
  const components = file.exports.filter(
    (entry) => entry.type === "component" && typeof entry.insertURL === "string",
  );
  const chosen = components.find((entry) => entry.isDefaultExport) ?? components[0];
  return {
    name: file.name,
    content: file.content,
    componentUrl: chosen?.insertURL ?? null,
    replaceContent: async (code) => projectCodeFile(await file.setFileContent(code)),
  };
}

/**
 * Wraps Framer's API as the plugin's port.
 *
 * Inputs: the `framer` object (or a fake of it). Output: the port; each method is one call of the
 * API, and a rejection of the API is the method's rejection. Errors: none here. Side effects:
 * none until a method is called.
 */
export function framerPort(api: FramerApi): FramerPort {
  return {
    readCustomCode: () => api.getCustomCode(),
    writeCustomCode: (location, html) => api.setCustomCode({ html, location }),
    watchCustomCode: (listener) => api.subscribeToCustomCode(listener),
    readPluginData: (key) => api.getPluginData(key),
    writePluginData: (key, value) => api.setPluginData(key, value),
    allows: (action) => api.isAllowedTo(...ACTION_METHODS[action]),
    watchAllows: (action, listener) =>
      api.subscribeToIsAllowedTo(...ACTION_METHODS[action], listener),
    listCodeFiles: async () => (await api.getCodeFiles()).map(projectCodeFile),
    createCodeFile: async (name, code) => projectCodeFile(await api.createCodeFile(name, code)),
    addComponent: async (url, controls) => {
      await api.addComponentInstance({ url, attributes: { controls: { ...controls } } });
    },
  };
}
