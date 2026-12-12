/** Skróty do budowania kontenerów w scenariuszach (wzorce i zepsute kontenery startowe). */
import { defaultParams } from "../defs";
import { installStatus } from "../engine";
import type { Vars } from "../i18n";
import type { GtmCheck } from "../scenario-types";
import {
  DEFAULT_BUILT_INS,
  type BuiltIn,
  type Condition,
  type ConsentType,
  type Container,
  type FiringOption,
  type GtmDoc,
  type Op,
  type ParamValue,
  type SiteCode,
  type Tag,
  type TagType,
  type Trigger,
  type UrlComponent,
  type UtmLink,
  type Variable,
} from "../model";

export function cond(variable: string, op: Op, value: string): Condition {
  return { variable, op, value };
}

export const trig = {
  allPages: (id = "t-all", name = "Wszystkie strony"): Trigger => ({ id, name, type: "pageview", fireOn: "all", conditions: [] }),
  pages: (id: string, name: string, conditions: Condition[]): Trigger => ({ id, name, type: "pageview", fireOn: "some", conditions }),
  domReady: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "domReady", fireOn: conditions.length ? "some" : "all", conditions }),
  custom: (id: string, name: string, eventName: string, conditions: Condition[] = [], regex = false): Trigger => ({
    id,
    name,
    type: "customEvent",
    fireOn: conditions.length ? "some" : "all",
    conditions,
    eventName,
    eventRegex: regex,
  }),
  clickAll: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "clickAll", fireOn: conditions.length ? "some" : "all", conditions }),
  clickLinks: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "clickLinks", fireOn: conditions.length ? "some" : "all", conditions }),
  form: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "formSubmit", fireOn: conditions.length ? "some" : "all", conditions }),
  scroll: (id: string, name: string, percents: number[]): Trigger => ({ id, name, type: "scrollDepth", fireOn: "all", conditions: [], scrollPercents: percents }),
};

type TagOpts = { blocking?: string[]; firingOption?: FiringOption; consent?: ConsentType[] | "none"; paused?: boolean };

export function tag(id: string, name: string, type: TagType, params: Record<string, ParamValue>, firing: string[], o: TagOpts = {}): Tag {
  return {
    id,
    name,
    type,
    params: { ...defaultParams(type), ...params },
    firing,
    blocking: o.blocking ?? [],
    firingOption: o.firingOption ?? "oncePerEvent",
    consent: o.consent === "none" ? { mode: "none", types: [] } : o.consent ? { mode: "require", types: o.consent } : { mode: "notSet", types: [] },
    paused: o.paused ?? false,
  };
}

export function rows(...pairs: [string, string][]) {
  return pairs.map(([name, value]) => ({ name, value }));
}

export const v = {
  constant: (id: string, name: string, value: string): Variable => ({ id, name, type: "constant", value }),
  dlv: (id: string, name: string, dlvName: string, defaultValue?: string): Variable => ({ id, name, type: "dlv", dlvName, dlvVersion: 2, defaultValue }),
  url: (id: string, name: string, urlComponent: UrlComponent, queryKey?: string, urlSource?: string): Variable => ({ id, name, type: "url", urlComponent, queryKey, urlSource }),
  lookup: (id: string, name: string, input: string, rowsIn: [string, string][], lookupDefault?: string): Variable => ({
    id,
    name,
    type: "lookup",
    input,
    rows: rowsIn.map(([a, b]) => ({ in: a, out: b })),
    lookupDefault,
  }),
};

export function container(publicId: string, name: string, parts: { tags?: Tag[]; triggers?: Trigger[]; variables?: Variable[]; builtIns?: BuiltIn[] }): Container {
  return {
    publicId,
    name,
    tags: parts.tags ?? [],
    triggers: parts.triggers ?? [],
    variables: parts.variables ?? [],
    builtIns: [...new Set([...DEFAULT_BUILT_INS, ...(parts.builtIns ?? [])])],
    folders: [],
  };
}

export function doc(c: Container, utm: UtmLink[] = [], site?: SiteCode): GtmDoc {
  return site ? { container: c, utm, site } : { container: c, utm };
}

/** Głęboka kopia (scenariusze budują wzorce na bazie innych). */
export function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** Szablon strony w edytorze motywu (zadania z instalacją kontenera): bez kodu GTM albo z nim. */
export function themeTemplate(t: (pl: string, vars?: Vars) => string, withGtm: boolean, site: { container: string; title: string; css: string }): string {
  const head = withGtm
    ? `  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${site.container}');</script>
  <!-- End Google Tag Manager -->`
    : `  <!-- ${t("Tu wklej kod Menedżera tagów do sekcji head")} -->`;
  const body = withGtm
    ? `  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${site.container}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->`
    : `  <!-- ${t("Tu wklej kod noscript Menedżera tagów (zaraz po otwarciu body)")} -->`;
  return `<!DOCTYPE html>
<html lang="pl">
<head>
${head}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${site.title}</title>
  <link rel="stylesheet" href="${site.css}">
  <script src="/motyw/zgody.js"></script>
</head>
<body>
${body}
  <header class="naglowek">{% include "naglowek.html" %}</header>
  <main>{% block tresc %}{% endblock %}</main>
  <footer class="stopka">{% include "stopka.html" %}</footer>
</body>
</html>
`;
}

/** Ocena „Kontener wklejony na stronę”: kod w head (70%) i noscript w body (30%). */
export function installCheckFor(t: (pl: string, vars?: Vars) => string, publicId: string, slide?: { deck: string; slide: number }): GtmCheck {
  return {
    id: "install",
    label: t("Kontener wklejony na stronę"),
    points: 10,
    why: t("Bez kodu kontenera w szablonie strony GTM się nie wczyta i żaden tag nie zadziała: Tag Assistant nie znajdzie kontenera."),
    fix: t("Administracja → Zainstaluj Menedżera tagów: pierwszy kod jak najwyżej w sekcji head, drugi (noscript) zaraz po otwarciu body. Wklej oba w widoku „Kod strony”."),
    slide,
    test: (_r, d) => {
      const st = installStatus(d.site?.html ?? "", publicId);
      return (st.head ? 0.7 : 0) + (st.body ? 0.3 : 0);
    },
  };
}
