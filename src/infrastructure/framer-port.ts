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
  | "setAttributes"
  | "CodeFile.setFileContent";

/** The size the plugin gives an instance (`INSTANCE_SIZE`). */
export interface InstanceSize {
  readonly width: "100%" | "480px";
  readonly height: "fit-content";
  /** The pins that put the instance at the parent's top left corner, when it fills the parent. */
  readonly left?: "0px";
  readonly top?: "0px";
  readonly right?: null;
}

/** The instance `addComponentInstance` returns: the node, whose size the plugin sets. */
export interface FramerApiInstance {
  setAttributes(attributes: InstanceSize): Promise<unknown>;
}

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
    parentId?: string;
  }): Promise<FramerApiInstance>;
  getSelection(): Promise<readonly { readonly id: string }[]>;
}

/** The Framer methods each action of the plugin calls; all must be allowed for the action. */
const ACTION_METHODS: Readonly<Record<FramerAction, [FramerApiMethod, ...FramerApiMethod[]]>> = {
  editSnippet: ["setCustomCode"],
  saveSettings: ["setPluginData"],
  insertComponent: [
    "createCodeFile",
    "CodeFile.setFileContent",
    "addComponentInstance",
    "setAttributes",
  ],
};

/**
 * The size of an inserted instance. Framer's default, "Fit" in both directions, collapsed the box
 * of a Taggor component to a sliver (the published page showed a few pixels of it), because the
 * component takes its width from its box. Inside a parent (the frame that was selected when the
 * person inserted) the instance fills the parent's width; on the loose canvas, where a
 * percentage has no parent to measure, it gets a fixed width. The height always follows the
 * content.
 */
export const INSTANCE_SIZE = {
  // Framer keeps the offset the instance had on the loose canvas (it landed 600 px left of the
  // frame), so the pins are set too: the left edge at 0 and no right pin that would resize it.
  inParent: { width: "100%", height: "fit-content", left: "0px", top: "0px", right: null },
  loose: { width: "480px", height: "fit-content" },
} as const satisfies Record<string, InstanceSize>;

/**
 * Inserts the instance into the selected node when Framer accepts that parent, and onto the
 * canvas otherwise (a selection that cannot hold children is refused). Output: the instance and
 * whether it went into the parent. Errors: rejects when Framer refuses both.
 */
async function insertInto(
  api: FramerApi,
  options: Parameters<FramerApi["addComponentInstance"]>[0],
  parentId: string | undefined,
): Promise<{ instance: FramerApiInstance; inParent: boolean }> {
  if (parentId !== undefined) {
    try {
      return { instance: await api.addComponentInstance({ ...options, parentId }), inParent: true };
    } catch {
      // The selection cannot hold the instance: insert it where Framer puts it by default.
    }
  }
  return { instance: await api.addComponentInstance(options), inParent: false };
}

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
      const parentId = (await api.getSelection())[0]?.id;
      const options = { url, attributes: { controls: { ...controls } } };
      const placed = await insertInto(api, options, parentId);
      await placed.instance.setAttributes(
        placed.inParent ? INSTANCE_SIZE.inParent : INSTANCE_SIZE.loose,
      );
    },
  };
}
