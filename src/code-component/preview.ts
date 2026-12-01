/**
 * What the code component does where Framer's editor shows it (the canvas and Preview), as pure
 * functions with the page's functions injected. On a published site the site's snippet loads the
 * loader; in the editor no snippet runs, so the component loads the loader of its site key itself
 * (`ensureLoaderScript`, once per page) and, when the component is not defined in time, says
 * which hostname to allow (the loader mounts nothing on a hostname outside the allowed domains
 * and says nothing to the page).
 *
 * Measured in a real Framer project: the canvas, Preview and the code editor's
 * preview all run the code in an iframe on `project-<project id>.framercanvas.com`, with
 * `RenderTarget.current()` `CANVAS` on the canvas and `PREVIEW` in the other two; a published
 * site runs on its own hostname.
 */
import { loaderUrl, DEFAULT_LOADER_ORIGIN, PREVIEW_HINT_DELAY_MS } from "../shared/index.ts";

/** The domain Framer's editor serves a project's code components from. */
export const EDITOR_HOST_SUFFIX = ".framercanvas.com";

/**
 * Whether the code runs in Framer's editor (canvas, Preview) and not on a published site.
 * Inputs: whether `RenderTarget` says canvas and the page's hostname (empty when there is no
 * page, as on a server render). Output: a boolean. Errors: none. Side effects: none.
 */
export function isEditorSurface(onCanvas: boolean, hostname: string): boolean {
  return onCanvas || hostname.endsWith(EDITOR_HOST_SUFFIX);
}

/**
 * The address of the loader of the site key a control holds.
 * Inputs: the control's value (untrusted). Output: the address on Taggor's loader origin, or
 * `null` when the value is not a site key. Errors: none. Side effects: none.
 */
export function previewLoaderUrl(siteKey: unknown): string | null {
  if (typeof siteKey !== "string") return null;
  try {
    return loaderUrl(DEFAULT_LOADER_ORIGIN, siteKey);
  } catch {
    return null;
  }
}

/** What `startPreview` needs from the page. */
export interface PreviewPage {
  /** Adds the loader at this address to the page unless it is there. May throw. */
  readonly loadScript: (url: string) => void;
  /** Resolves once a custom element of this tag is defined (`customElements.whenDefined`). */
  readonly whenDefined: (tag: string) => Promise<unknown>;
  /** Resolves after this many milliseconds. */
  readonly delay: (milliseconds: number) => Promise<void>;
}

/**
 * Loads the loader and tells whether the component showed up.
 *
 * Inputs: the page's functions, the component's tag, the loader's address and a callback that
 * receives `true` when the component is still not defined `PREVIEW_HINT_DELAY_MS` after loading
 * and `false` when it is defined (also later, which takes the note away). Output: a function
 * that stops the reports. Errors: none; a loader the page refuses, a script that never arrives
 * and a timer that fails only leave the note to show or not. Side effects: at most one script
 * added to the page.
 */
export function startPreview(
  page: PreviewPage,
  tag: string,
  url: string,
  report: (missing: boolean) => void,
): () => void {
  let live = true;
  let defined = false;
  try {
    page.loadScript(url);
  } catch {
    // The page refused the script: the note says what to check.
  }
  // A throw inside `whenDefined` (a tag it refuses) becomes a rejection, like the rest.
  Promise.resolve(tag)
    .then(page.whenDefined)
    .then(
      () => {
        defined = true;
        if (live) report(false);
      },
      () => {
        // Never defined: the note stays.
      },
    );
  page.delay(PREVIEW_HINT_DELAY_MS).then(
    () => {
      if (live && !defined) report(true);
    },
    () => {
      // No timer: nothing to show.
    },
  );
  return () => {
    live = false;
  };
}
