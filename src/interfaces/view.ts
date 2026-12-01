/**
 * The plugin's window in Framer: the site's two site keys and its environment, the
 * snippet's state with the install and remove buttons, and the form that inserts a component.
 * Plain DOM, built once and then updated in place; every text comes from `messages.ts` and is set
 * as text. The window only calls the use cases of `application/`; what Framer forbids the person
 * is shown as a disabled button, and a failure of Framer as a message, never as an exception.
 */
import { element } from "../shared/dom.ts";

import {
  insertComponent,
  type ComponentCode,
  type InsertOutcome,
} from "../application/insert-component.ts";
import type { CustomCode, FramerPort, ReadJson } from "../application/ports.ts";
import { loadSettings } from "../application/settings-store.ts";
import { readSiteTags } from "../application/site-components.ts";
import { installSnippet, removeSnippet, SNIPPET_LOCATION } from "../application/snippet.ts";
import {
  activeSiteKey,
  ENVIRONMENTS,
  isEnvironment,
  typedSiteKey,
  type Settings,
} from "../domain/settings.ts";
import { snippetState, type SnippetState } from "../domain/snippet-state.ts";
import { PROBLEM_MESSAGES, type Translate } from "./messages.ts";

/** What the window is made of. */
export interface PluginDependencies {
  readonly framer: FramerPort;
  readonly translate: Translate;
  /** Where the loader is served (`DEFAULT_LOADER_ORIGIN` in the published plugin). */
  readonly loaderOrigin: string;
  /** The code file the plugin adds to the project. */
  readonly componentCode: ComponentCode;
  /** Reads the site's public manifest, for the tag suggestions. */
  readonly readJson: ReadJson;
}

/** The mounted window. */
export interface MountedPlugin {
  /** Resolves when the stored settings and the snippet's state are on screen. */
  readonly ready: Promise<void>;
  /** Stops listening to Framer. */
  dispose(): void;
}

/** A message under a form: what an action did, or why it did nothing. */
interface Notice {
  readonly text: string;
  readonly error: boolean;
}

/**
 * Builds the window inside an element and keeps it up to date.
 *
 * Inputs: the element to fill (emptied first) and the dependencies. Output: the mounted window.
 * Errors: none; a failure of Framer or of the network is shown in the window. Side effects: DOM
 * writes inside `root`, subscriptions to Framer (ended by `dispose`), and what each button does
 * through the use cases.
 */
export function mountPlugin(root: HTMLElement, dependencies: PluginDependencies): MountedPlugin {
  const { framer, translate: t, loaderOrigin } = dependencies;
  const document = root.ownerDocument;
  const el = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    options?: Parameters<typeof element>[2],
  ) => element(document, tag, options);

  const productionKey = el("input", {
    attributes: { id: "taggor-production-key", type: "text", placeholder: t("siteKeyPlaceholder") },
  });
  const stagingKey = el("input", {
    attributes: { id: "taggor-staging-key", type: "text", placeholder: t("siteKeyPlaceholder") },
  });
  const environment = el("select", {
    attributes: { id: "taggor-environment" },
    children: ENVIRONMENTS.map((value) =>
      el("option", {
        attributes: { value },
        text: t(value === "staging" ? "environmentStaging" : "environmentProduction"),
      }),
    ),
  });
  const status = el("p", { attributes: { id: "taggor-status", role: "status" } });
  const siteNotice = el("p", { attributes: { id: "taggor-site-notice", "aria-live": "polite" } });
  const install = el("button", {
    attributes: { id: "taggor-install", type: "button", class: "framer-button-primary" },
  });
  const remove = el("button", {
    attributes: { id: "taggor-remove", type: "button" },
    text: t("remove"),
  });
  const tags = el("datalist", { attributes: { id: "taggor-tags" } });
  const tag = el("input", {
    attributes: {
      id: "taggor-tag",
      type: "text",
      list: "taggor-tags",
      placeholder: t("tagPlaceholder"),
    },
  });
  const attributes = el("textarea", {
    attributes: { id: "taggor-attributes", rows: "4", placeholder: t("attributesPlaceholder") },
  });
  const componentNotice = el("p", {
    attributes: { id: "taggor-component-notice", "aria-live": "polite" },
  });
  const insert = el("button", {
    attributes: { id: "taggor-insert", type: "button", class: "framer-button-primary" },
    text: t("insert"),
  });

  const label = (text: string, control: HTMLElement) =>
    el("label", { children: [el("span", { text }), control] });
  root.replaceChildren(
    el("section", {
      children: [
        el("h2", { text: t("siteHeading") }),
        label(t("productionKeyLabel"), productionKey),
        label(t("stagingKeyLabel"), stagingKey),
        label(t("environmentLegend"), environment),
        el("p", { attributes: { class: "taggor-hint" }, text: t("keysHint") }),
        status,
        el("div", { attributes: { class: "taggor-actions" }, children: [install, remove] }),
        siteNotice,
      ],
    }),
    el("section", {
      children: [
        el("h2", { text: t("componentHeading") }),
        label(t("tagLabel"), tag),
        tags,
        label(t("attributesLabel"), attributes),
        el("p", { attributes: { class: "taggor-hint" }, text: t("attributesHint") }),
        insert,
        componentNotice,
      ],
    }),
  );

  let customCode: CustomCode | null = null;
  let busy = false;
  let tagRequest = 0;

  const settings = (): Settings => ({
    productionKey: typedSiteKey(productionKey.value),
    stagingKey: typedSiteKey(stagingKey.value),
    environment: isEnvironment(environment.value) ? environment.value : "production",
  });

  const show = (target: HTMLElement, notice: Notice | null): void => {
    target.textContent = notice?.text ?? "";
    target.classList.toggle("taggor-error", notice?.error === true);
  };

  const statusText = (state: SnippetState): string => {
    if (state.kind === "absent") return t("statusAbsent");
    if (state.disabled) return t("statusDisabled");
    if (state.kind === "unknown") return t("statusUnknown");
    const text = t(state.kind === "installed" ? "statusInstalled" : "statusOther", {
      siteKey: state.siteKey,
    });
    return state.kind === "installed" ? `${text} ${t("publishHint")}` : text;
  };

  /** Brings the status line and the buttons in line with Framer and the fields. */
  const render = (): void => {
    const state =
      customCode === null
        ? null
        : snippetState(customCode[SNIPPET_LOCATION], loaderOrigin, activeSiteKey(settings()));
    status.textContent = state === null ? "" : statusText(state);
    const stale = state?.kind === "other" || state?.kind === "unknown";
    install.textContent = t(stale ? "update" : "install");
    const mayEdit = framer.allows("editSnippet") && framer.allows("saveSettings");
    install.disabled = busy || state === null || !mayEdit;
    remove.disabled = busy || state === null || state.kind === "absent" || !mayEdit;
    insert.disabled = busy || !framer.allows("insertComponent");
  };

  /**
   * Runs one button's action, with Framer's failure shown under the form. One at a time: `render`
   * disables every button while an action runs.
   */
  const act = async (target: HTMLElement, action: () => Promise<Notice>): Promise<void> => {
    busy = true;
    show(target, null);
    render();
    let notice: Notice;
    try {
      notice = await action();
    } catch {
      notice = { text: t("failed"), error: true };
    }
    busy = false;
    show(target, notice);
    render();
  };

  /** Lists the tags of the chosen site as suggestions; a late answer for another key is dropped. */
  const suggestTags = async (): Promise<void> => {
    const request = (tagRequest += 1);
    const siteKey = activeSiteKey(settings());
    const names =
      siteKey === null ? [] : await readSiteTags(dependencies.readJson, loaderOrigin, siteKey);
    if (request !== tagRequest) return;
    tags.replaceChildren(...names.map((name) => el("option", { attributes: { value: name } })));
  };

  const onSettingsEdited = (): void => {
    render();
    void suggestTags();
  };
  for (const field of [productionKey, stagingKey, environment]) {
    field.addEventListener("change", onSettingsEdited);
  }

  install.addEventListener("click", () => {
    void act(siteNotice, async () => {
      const outcome = await installSnippet(framer, settings(), loaderOrigin);
      if (outcome.ok) {
        customCode = await framer.readCustomCode();
        return { text: t(outcome.changed ? "installed" : "installedAlready"), error: false };
      }
      const reason = outcome.reason === "invalid_site_key" ? "invalidSiteKey" : "notAllowed";
      return { text: t(reason), error: true };
    });
  });

  remove.addEventListener("click", () => {
    void act(siteNotice, async () => {
      const outcome = await removeSnippet(framer);
      if (!outcome.ok) return { text: t("notAllowed"), error: true };
      customCode = await framer.readCustomCode();
      return { text: t(outcome.changed ? "removed" : "removedAlready"), error: false };
    });
  });

  const insertNotice = (outcome: InsertOutcome): Notice => {
    if (outcome.ok) return { text: t("inserted", { tag: outcome.tag }), error: false };
    if (outcome.reason === "invalid_attributes") {
      const lines = outcome.problems.map((problem) =>
        t(PROBLEM_MESSAGES[problem.code], { line: String(problem.line), name: problem.name }),
      );
      return { text: lines.join("\n"), error: true };
    }
    const reasons = {
      invalid_tag: "invalidTag",
      not_allowed: "notAllowed",
      no_component: "noComponent",
    } as const;
    return { text: t(reasons[outcome.reason]), error: true };
  };

  insert.addEventListener("click", () => {
    void act(componentNotice, async () =>
      insertNotice(
        await insertComponent(
          framer,
          { tag: tag.value, attributes: attributes.value, siteKey: activeSiteKey(settings()) },
          dependencies.componentCode,
        ),
      ),
    );
  });

  const stops = [
    framer.watchCustomCode((code) => {
      customCode = code;
      render();
    }),
    ...(["editSnippet", "saveSettings", "insertComponent"] as const).map((action) =>
      framer.watchAllows(action, render),
    ),
  ];

  render();
  const ready = (async () => {
    try {
      const [stored, code] = await Promise.all([loadSettings(framer), framer.readCustomCode()]);
      productionKey.value = stored.productionKey;
      stagingKey.value = stored.stagingKey;
      environment.value = stored.environment;
      customCode = code;
    } catch {
      show(siteNotice, { text: t("failed"), error: true });
    }
    render();
    await suggestTags();
  })();

  return {
    ready,
    dispose: () => {
      for (const stop of stops) stop();
    },
  };
}
