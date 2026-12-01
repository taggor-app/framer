/**
 * The attributes of a component placed on a Framer page, as the text the plugin and the code
 * component exchange: the attribute lines every Taggor integration reads (`parseAttributeLines`
 * of `shared/attribute-lines.ts`: one attribute per line, `name=value`, a name alone for a
 * boolean attribute), minus the three names React itself reads from an element's props
 * (`children`, `key`, `ref`): Framer renders the page with React, where those are never
 * attributes. Values are text and stay text: they reach the page only as attribute values set by
 * React, never as HTML.
 */
import {
  parseAttributeLines as parseLines,
  type ParsedAttributes,
} from "../shared/index.ts";

export {
  formatAttributeLines,
  type Attribute,
  type AttributeProblem,
  type AttributeProblemCode,
  type ParsedAttributes,
} from "../shared/index.ts";

/** Names React takes from the props of any element, so they can never be written as attributes. */
export const REACT_RESERVED_NAMES: readonly string[] = ["children", "key", "ref"];

/**
 * Reads the attribute lines of a Framer page.
 *
 * Inputs: the text (any text: a person edits it). Output: the attributes of the valid lines and a
 * problem for each other line, a name React reserves included. Errors: none. Side effects: none.
 */
export function parseAttributeLines(text: string): ParsedAttributes {
  return parseLines(text, REACT_RESERVED_NAMES);
}
