/**
 * Placing a Taggor component on the Framer canvas. The plugin adds one code file to
 * the project, `TaggorComponent.tsx` (`code-component/`), whose React component renders the
 * component's tag, and inserts an instance of it with the tag and the attribute lines as the
 * values of its two text controls. Nothing here builds HTML: Framer renders the page with React,
 * which writes the tag by name and each value as an attribute.
 */
import { checkPlacement } from "../shared/index.ts";

import { REACT_RESERVED_NAMES, type AttributeProblem } from "../domain/attributes.ts";
import type { FramerPort, ProjectCodeFile } from "./ports.ts";

/** The code file the plugin keeps in the project: its name and the code this plugin version ships. */
export interface ComponentCode {
  readonly fileName: string;
  readonly source: string;
}

/** What a person asks to insert. */
export interface InsertRequest {
  readonly tag: string;
  /** The attribute lines (`domain/attributes.ts`). */
  readonly attributes: string;
  /**
   * The site key of the chosen environment, or `null` when there is none: it goes into the
   * instance's hidden control, so the editor can load that key's loader (`code-component/preview.ts`).
   */
  readonly siteKey?: string | null;
}

/** What inserting did. */
export type InsertOutcome =
  | { readonly ok: true; readonly tag: string }
  | { readonly ok: false; readonly reason: "invalid_tag" | "not_allowed" | "no_component" }
  | {
      readonly ok: false;
      readonly reason: "invalid_attributes";
      readonly problems: readonly AttributeProblem[];
    };

/**
 * Inserts a component.
 *
 * Inputs: Framer, the request and the code file. Output: the outcome. The tag and every attribute
 * line are checked before Framer is touched; `no_component` means Framer created the file but
 * reports no component in it. Errors: rejects when Framer fails. Side effects: creates the code
 * file when the project lacks it, replaces its code when it is another version's, and adds one
 * component instance to the canvas.
 */
export async function insertComponent(
  framer: FramerPort,
  request: InsertRequest,
  code: ComponentCode,
): Promise<InsertOutcome> {
  const placement = checkPlacement(request.tag, request.attributes, REACT_RESERVED_NAMES);
  if (!placement.ok) return placement;
  const { tag } = placement;
  if (!framer.allows("insertComponent")) return { ok: false, reason: "not_allowed" };
  const file = await ensureCodeFile(framer, code);
  if (file.componentUrl === null) return { ok: false, reason: "no_component" };
  await framer.addComponent(file.componentUrl, {
    tag,
    attributes: request.attributes,
    ...(request.siteKey == null ? {} : { siteKey: request.siteKey }),
  });
  return { ok: true, tag };
}

/** The project's copy of the code file, created or brought to this plugin version's code. */
async function ensureCodeFile(framer: FramerPort, code: ComponentCode): Promise<ProjectCodeFile> {
  const existing = (await framer.listCodeFiles()).find((file) => file.name === code.fileName);
  if (existing === undefined) return framer.createCodeFile(code.fileName, code.source);
  return existing.content === code.source ? existing : existing.replaceContent(code.source);
}
