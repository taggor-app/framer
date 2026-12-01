/**
 * Every text the Taggor plugin shows in Framer, in English and Brazilian Portuguese:
 * one module, so a text is never built anywhere else.
 */
import {
  INVALID_SITE_KEY_TEXT,
  translator as sharedTranslator,
  type Catalogs,
  type Locale,
  type Translate as SharedTranslate,
} from "../shared/index.ts";

import type { AttributeProblemCode } from "../domain/attributes.ts";

export { localeOf, type Locale } from "../shared/index.ts";

const en = {
  siteHeading: "Site",
  productionKeyLabel: "Production site key",
  stagingKeyLabel: "Staging site key",
  siteKeyPlaceholder: "st_…",
  environmentLegend: "This Framer site is",
  environmentProduction: "Production",
  environmentStaging: "Staging",
  keysHint:
    "A Taggor site has two site keys, one per environment. The command taggor sites list shows both.",
  install: "Install snippet",
  update: "Update snippet",
  remove: "Remove snippet",
  statusAbsent: "The Taggor snippet is not on this site.",
  statusInstalled: "The Taggor snippet of {siteKey} is on every published page.",
  statusOther:
    "This site has the Taggor snippet of {siteKey}. Update it to use the key chosen above.",
  statusUnknown:
    "The plugin's custom code on this site is not a snippet this version writes. Update it or remove it.",
  statusDisabled:
    "The plugin's custom code is turned off in Framer's site settings (General, Custom Code). Turn it on there.",
  publishHint: "Publish the site to see a change on the live pages.",
  invalidSiteKey: INVALID_SITE_KEY_TEXT.en,
  notAllowed: "Your role in this Framer project does not allow this.",
  failed: "Framer did not complete the action. Try again.",
  installed: "Snippet installed.",
  installedAlready: "The snippet was already installed.",
  removed: "Snippet removed.",
  removedAlready: "There was no snippet to remove.",
  componentHeading: "Component",
  tagLabel: "Tag",
  tagPlaceholder: "faq-accordion",
  attributesLabel: "Attributes",
  attributesPlaceholder: "rate=1.2\nopen",
  attributesHint: "One attribute per line: name=value. A name alone is a boolean attribute.",
  insert: "Insert component",
  inserted: "Component <{tag}> inserted.",
  invalidTag:
    "That is not a component tag. A tag has lowercase letters, digits and at least one hyphen, like faq-accordion.",
  noComponent:
    "Framer created the code file but reports no component in it yet. Wait a moment and insert again.",
  problemInvalidName: "Line {line}: “{name}” is not an attribute name a component can have.",
  problemReservedName: "Line {line}: “{name}” is a name React reserves; it cannot be an attribute.",
  problemDuplicateName: "Line {line}: “{name}” is already set on a line above.",
};

/** The key of a text. */
export type MessageKey = keyof typeof en;

const ptBR: Readonly<Record<MessageKey, string>> = {
  siteHeading: "Site",
  productionKeyLabel: "Site key de produção",
  stagingKeyLabel: "Site key de staging",
  siteKeyPlaceholder: "st_…",
  environmentLegend: "Este site do Framer é",
  environmentProduction: "Produção",
  environmentStaging: "Staging",
  keysHint:
    "Um site do Taggor tem duas site keys, uma por ambiente. O comando taggor sites list mostra as duas.",
  install: "Instalar snippet",
  update: "Atualizar snippet",
  remove: "Remover snippet",
  statusAbsent: "O snippet do Taggor não está neste site.",
  statusInstalled: "O snippet do Taggor de {siteKey} está em todas as páginas publicadas.",
  statusOther:
    "Este site tem o snippet do Taggor de {siteKey}. Atualize para usar a chave escolhida acima.",
  statusUnknown:
    "O código personalizado do plugin neste site não é um snippet que esta versão escreve. Atualize ou remova.",
  statusDisabled:
    "O código personalizado do plugin está desligado nas configurações do site no Framer (General, Custom Code). Ligue por lá.",
  publishHint: "Publique o site para ver a mudança nas páginas no ar.",
  invalidSiteKey: INVALID_SITE_KEY_TEXT["pt-BR"],
  notAllowed: "Seu papel neste projeto do Framer não permite isso.",
  failed: "O Framer não concluiu a ação. Tente de novo.",
  installed: "Snippet instalado.",
  installedAlready: "O snippet já estava instalado.",
  removed: "Snippet removido.",
  removedAlready: "Não havia snippet para remover.",
  componentHeading: "Componente",
  tagLabel: "Tag",
  tagPlaceholder: "faq-accordion",
  attributesLabel: "Atributos",
  attributesPlaceholder: "rate=1.2\nopen",
  attributesHint: "Um atributo por linha: nome=valor. Um nome sozinho é um atributo booleano.",
  insert: "Inserir componente",
  inserted: "Componente <{tag}> inserido.",
  invalidTag:
    "Isso não é a tag de um componente. Uma tag tem letras minúsculas, dígitos e pelo menos um hífen, como faq-accordion.",
  noComponent:
    "O Framer criou o arquivo de código, mas ainda não mostra um componente nele. Espere um instante e insira de novo.",
  problemInvalidName:
    "Linha {line}: “{name}” não é um nome de atributo que um componente pode ter.",
  problemReservedName:
    "Linha {line}: “{name}” é um nome que o React reserva; não pode ser um atributo.",
  problemDuplicateName: "Linha {line}: “{name}” já foi definido numa linha acima.",
};

/** The catalogs, by locale. */
export const MESSAGES: Catalogs<MessageKey> = {
  en,
  "pt-BR": ptBR,
};

/** The text of each attribute problem. */
export const PROBLEM_MESSAGES: Readonly<Record<AttributeProblemCode, MessageKey>> = {
  invalid_name: "problemInvalidName",
  reserved_name: "problemReservedName",
  duplicate_name: "problemDuplicateName",
};

/** Gives the text of a key, with `{name}` placeholders replaced by plain text values. */
export type Translate = SharedTranslate<MessageKey>;

/**
 * The translator of a locale over the plugin's catalogs.
 * Inputs: the locale. Output: the function; a placeholder without a value stays as written. The
 * result is plain text: callers set it with `textContent`, never as HTML. Errors: none.
 * Side effects: none.
 */
export function translator(locale: Locale): Translate {
  return sharedTranslator(MESSAGES, locale);
}
