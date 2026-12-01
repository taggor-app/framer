/**
 * The code file the Taggor plugin adds to a Framer project, `TaggorComponent.tsx`:
 * a React component that renders one Taggor component by its tag. The plugin's build bundles
 * this module, with the rules it imports, into the single file Framer compiles
 * (`build/component-code.ts`); `react` comes from Framer, and so does `framer`, which takes the
 * place of `framer-library.ts` in that file.
 *
 * Two text controls, so a person can change the component in Framer's properties panel: the tag
 * and the attribute lines.
 */
import { createElement, type ReactElement } from "react";

import { addPropertyControls, ControlType, RenderTarget } from "./framer-library.ts";
import { renderTaggorComponent, type TaggorComponentProps } from "./view.ts";

/**
 * @preserve
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function TaggorComponent(props: TaggorComponentProps): ReactElement | null {
  return renderTaggorComponent<ReactElement>(props, {
    createElement,
    onCanvas: RenderTarget.current() === RenderTarget.canvas,
  });
}

addPropertyControls(TaggorComponent, {
  tag: {
    type: ControlType.String,
    title: "Tag",
    placeholder: "faq-accordion",
  },
  attributes: {
    type: ControlType.String,
    title: "Attributes",
    placeholder: "name=value",
    displayTextArea: true,
    description: "One attribute per line: name=value. A name alone is a boolean attribute.",
  },
});
