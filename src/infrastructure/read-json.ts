/**
 * `ReadJson` over the browser's `fetch`: one GET of a public document, without
 * credentials or referrer, given up after a few seconds so a slow network never holds the window.
 */
import type { ReadJson } from "../application/ports.ts";

/** How long a read may take. */
export const READ_TIMEOUT_MS = 5_000;

/**
 * Builds the reader.
 * Inputs: the `fetch` to use (the window's). Output: the reader; it rejects on a network failure,
 * a timeout, a status outside 2xx or a body that is not JSON. Errors: none here. Side effects:
 * none until the reader is called.
 */
export function fetchJson(fetch: typeof globalThis.fetch): ReadJson {
  return async (url) => {
    const response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`GET ${url} answered ${String(response.status)}`);
    return (await response.json()) as unknown;
  };
}
