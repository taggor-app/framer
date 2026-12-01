/**
 * The code file the Taggor plugin adds to a Framer project, `TaggorComponent.tsx`:
 * a React component that renders one Taggor component by its tag. The plugin's build bundles
 * this module, with the rules it imports, into the single file Framer compiles
 * (`build/component-code.ts`); `react` comes from Framer, and so does `framer`, which takes the
 * place of `framer-library.ts` in that file.
 *
 * Two text controls, so a person can change the component in Framer's properties panel: the tag
 * and the attribute lines. A third, hidden one holds the site key the plugin inserted the
 * component with: in Framer's editor (canvas, Preview) no snippet runs, so the component loads
 * that key's loader itself (`preview.ts`) and shows the real component there. It is a control and
 * not a constant of the file because Framer fills a control per instance at insertion, while the
 * file's text is the same for every site; on a published site the control is never read.
 *
 * The component returns JSX, and that is not style: measured in a real Framer project,
 * Framer reports a code file's component in `CodeFile.exports` only when the function returns JSX
 * (the same function returning a `createElement` call is not reported, so "Insert component"
 * finds nothing to insert). The fragment is the JSX Framer looks for; the elements still come
 * from `renderTaggorComponent`, which stays pure and testable. `scripts/build.ts` keeps the JSX
 * in the file (`jsx: "preserve"`) for Framer to compile.
 */
import { ensureLoaderScript } from "../shared/dom.ts";
import { createElement, useEffect, useState, type ReactElement } from "react";

import { addPropertyControls, ControlType, RenderTarget } from "./framer-library.ts";
import { isEditorSurface, previewLoaderUrl, startPreview } from "./preview.ts";
import { renderTaggorComponent, type TaggorComponentProps } from "./view.ts";

/** The page's hostname; empty where there is no page (a server render). */
const pageHostname = (): string => (typeof location === "undefined" ? "" : location.hostname);

/**
 * @preserve
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function TaggorComponent(props: TaggorComponentProps): ReactElement {
  const onCanvas = RenderTarget.current() === RenderTarget.canvas;
  const hostname = pageHostname();
  const url = isEditorSurface(onCanvas, hostname) ? previewLoaderUrl(props.siteKey) : null;
  const tag = typeof props.tag === "string" ? props.tag.trim() : "";
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (url === null) return undefined;
    setMissing(false);
    return startPreview(
      {
        loadScript: (address) => void ensureLoaderScript(document, address),
        whenDefined: (name) => customElements.whenDefined(name),
        delay: (milliseconds) => new Promise((done) => setTimeout(done, milliseconds)),
      },
      tag,
      url,
      setMissing,
    );
  }, [url, tag]);
  return (
    <>
      {renderTaggorComponent<ReactElement>(props, {
        createElement,
        onCanvas,
        preview:
          url === null
            ? undefined
            : {
                missing,
                hostname,
                language: typeof navigator === "undefined" ? "" : navigator.language,
              },
      })}
    </>
  );
}

addPropertyControls(TaggorComponent, {
  tag: {
    type: ControlType.String,
    title: "Tag",
    placeholder: "faq-accordion",
  },
  siteKey: {
    type: ControlType.String,
    title: "Site key",
    hidden: () => true,
  },
  attributes: {
    type: ControlType.String,
    title: "Attributes",
    placeholder: "name=value",
    displayTextArea: true,
    description: "One attribute per line: name=value. A name alone is a boolean attribute.",
  },
});
