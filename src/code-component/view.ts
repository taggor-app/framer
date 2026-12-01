/**
 * What the Taggor code component draws in a Framer project: the component's custom
 * element, with its attributes, inside a box Framer sizes. Pure, with React's `createElement`
 * injected, so the same function serves the code file Framer compiles (`taggor-component.ts`), and the tests.
 *
 * On the canvas no page script runs, so the tag would be an empty element: the canvas gets a
 * labelled box instead. A tag or an attribute name outside the rules every Taggor integration
 * shares is never rendered; the published page then shows nothing for it and stays intact Values are passed to React as props of the custom element, which React writes
 * as attributes: no HTML is ever parsed.
 */
import { isComponentTag } from "../shared/index.ts";

import { parseAttributeLines } from "../domain/attributes.ts";

/** The props Framer gives the code component: its two text controls and the box's style. */
export interface TaggorComponentProps {
  /** The component's tag, e.g. `faq-accordion`. */
  readonly tag?: unknown;
  /** The attribute lines (`domain/attributes.ts`). */
  readonly attributes?: unknown;
  /** The size Framer gives the component's box. */
  readonly style?: unknown;
}

/** What the view needs from its surroundings. */
export interface ViewContext<Node> {
  /** React's `createElement`. */
  readonly createElement: (
    type: string,
    props: Readonly<Record<string, unknown>> | null,
    ...children: (Node | string)[]
  ) => Node;
  /** Whether Framer is drawing the canvas (no page script runs there). */
  readonly onCanvas: boolean;
}

/** The label of the canvas box; the published page never shows it. */
export const CANVAS_LABEL = "Taggor component";
/** The canvas box's second line when the tag is valid. */
export const CANVAS_HINT = "Shows on the published site";
/** The canvas box's second line when the tag is missing or not a component tag. */
export const CANVAS_MISSING_TAG = "Set the component's tag";

const CANVAS_BOX_STYLE = Object.freeze({
  boxSizing: "border-box",
  width: "100%",
  minHeight: 64,
  padding: 12,
  border: "1px dashed currentColor",
  borderRadius: 8,
  font: "12px/1.4 system-ui, sans-serif",
  opacity: 0.7,
});

/**
 * Renders the code component.
 *
 * Inputs: the props (untrusted: a person edits the controls) and the context. Output: on the
 * canvas, a labelled box; elsewhere the component's tag with its valid attributes inside a sized
 * box, or `null` when the tag is not a component tag. Attribute lines with a refused name are
 * skipped. Errors: none. Side effects: none.
 */
export function renderTaggorComponent<Node>(
  props: TaggorComponentProps,
  context: ViewContext<Node>,
): Node | null {
  const { createElement } = context;
  const tag = typeof props.tag === "string" ? props.tag.trim() : "";
  const valid = isComponentTag(tag);
  if (context.onCanvas) {
    return createElement(
      "div",
      { style: CANVAS_BOX_STYLE },
      createElement("strong", null, valid ? `${CANVAS_LABEL} <${tag}>` : CANVAS_LABEL),
      createElement("div", null, valid ? CANVAS_HINT : CANVAS_MISSING_TAG),
    );
  }
  if (!valid) return null;
  const lines = typeof props.attributes === "string" ? props.attributes : "";
  const attributes: Record<string, string> = {};
  for (const { name, value } of parseAttributeLines(lines).attributes) attributes[name] = value;
  const style = typeof props.style === "object" && props.style !== null ? props.style : undefined;
  return createElement(
    "div",
    style === undefined ? null : { style },
    createElement(tag, attributes),
  );
}
