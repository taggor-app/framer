/**
 * What the Taggor code component uses of Framer's `framer` library: registering property
 * controls and knowing where it is drawn. The library exists only inside Framer, so this module
 * stands in for it everywhere else, behaving as on a published page (`RenderTarget.current()` is
 * not the canvas; registering property controls does nothing there). The build of the code file
 * replaces the import of this module by an import of the same names from Framer's own `framer`
 * (`build/component-code.ts`), so a name used from here must exist there:
 * https://www.framer.com/developers/property-controls.
 */
const target = { current: "PREVIEW" };

/**
 * Registers the property controls of a code component; outside Framer's editor, nothing.
 * Inputs: the component and its controls by prop name. Output: none. Side effects: none here.
 */
export const addPropertyControls: (
  component: unknown,
  controls: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
) => void = () => {
  // Nothing to register outside the editor.
};

/** The control kinds the code component names. */
export const ControlType = { String: "string" } as const;

/** Where the component is drawn; `PREVIEW` unless a test called `onCanvas(true)`. */
export const RenderTarget = {
  canvas: "CANVAS",
  current: (): string => target.current,
} as const;

/**
 * Makes `RenderTarget.current()` answer the canvas, or the published page again.
 * Inputs: whether the canvas is drawing. Output: none. Side effects: module state.
 */
export function onCanvas(drawing: boolean): void {
  target.current = drawing ? RenderTarget.canvas : "PREVIEW";
}
