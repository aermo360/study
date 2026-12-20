/**
 * Model symulatora Google Tag Managera: kontener (tagi, reguły, zmienne), zdarzenia na stronie i trafienia do platform.
 * Czyste typy, bez importów z serwera: plik trafia do przeglądarki.
 */

/** Rodzaje zgód z Consent Mode v2. */
export type ConsentType = "ad_storage" | "analytics_storage" | "ad_user_data" | "ad_personalization";
export const CONSENT_TYPES: ConsentType[] = ["ad_storage", "analytics_storage", "ad_user_data", "ad_personalization"];
export type ConsentState = Record<ConsentType, "granted" | "denied">;

/** Operatory warunków reguł (jak w GTM). */
export type Op =
  | "equals"
  | "contains"
  | "startsWith"
  | "endsWith"
  | "regex"
  | "regexI"
  | "css"
  | "lt"
  | "lte"
  | "gt"
  | "gte"
  | "notEquals"
  | "notContains"
  | "notStartsWith"
  | "notEndsWith"
  | "notRegex"
  | "notRegexI"
  | "notCss";

/** Warunek: {{zmienna}} operator wartość. `variable` to nazwa zmiennej bez nawiasów, np. „Page Path”. */
export type Condition = { variable: string; op: Op; value: string };

export type TriggerType =
  | "consentInit"
  | "init"
  | "pageview"
  | "domReady"
  | "windowLoaded"
  | "clickAll"
  | "clickLinks"
  | "formSubmit"
  | "scrollDepth"
  | "customEvent"
  | "group";

export type Trigger = {
  id: string;
  name: string;
  type: TriggerType;
  /** „Wszystkie …” albo „Niektóre …” (z warunkami). */
  fireOn: "all" | "some";
  conditions: Condition[];
  /** Zdarzenie niestandardowe: nazwa zdarzenia i czy to wyrażenie regularne. */
  eventName?: string;
  eventRegex?: boolean;
  /** Głębokość przewijania: progi w procentach. */
  scrollPercents?: number[];
  /** Grupa reguł: identyfikatory reguł, które muszą zajść (każda co najmniej raz na stronie). */
  groupIds?: string[];
  folder?: string;
  notes?: string;
};

export type ParamRow = { name: string; value: string };
export type ParamValue = string | boolean | ParamRow[];

export type TagType = "googleTag" | "ga4Event" | "adsConversion" | "conversionLinker" | "metaPixel" | "tiktokPixel" | "clarity" | "html";

export type FiringOption = "oncePerEvent" | "oncePerLoad" | "unlimited";

export type TagConsent = { mode: "notSet" | "none" | "require"; types: ConsentType[] };

export type Tag = {
  id: string;
  name: string;
  type: TagType;
  /** Pola konfiguracji tagu wg definicji typu (lib/gtm/defs.ts). Teksty mogą zawierać odwołania {{Zmienna}}. */
  params: Record<string, ParamValue>;
  /** Reguły uruchamiania (id reguł). */
  firing: string[];
  /** Wyjątki: reguły blokujące (id reguł). */
  blocking: string[];
  firingOption: FiringOption;
  consent: TagConsent;
  paused: boolean;
  folder?: string;
  notes?: string;
};

export type VariableType = "dlv" | "constant" | "url" | "lookup";

export type UrlComponent = "full" | "protocol" | "host" | "port" | "path" | "query" | "fragment";

export type Variable = {
  id: string;
  name: string;
  type: VariableType;
  /** dlv: nazwa zmiennej warstwy danych (ścieżka z kropkami), wersja 1 lub 2, wartość domyślna. */
  dlvName?: string;
  dlvVersion?: 1 | 2;
  defaultValue?: string;
  /** constant: wartość. */
  value?: string;
  /** url: część adresu i klucz zapytania (dla „query”). */
  urlComponent?: UrlComponent;
  queryKey?: string;
  /** url: źródło adresu (domyślnie Page URL), np. {{Click URL}}. */
  urlSource?: string;
  /** lookup: zmienna wejściowa ({{…}}), wiersze i wartość domyślna. */
  input?: string;
  rows?: { in: string; out: string }[];
  lookupDefault?: string;
  folder?: string;
  notes?: string;
};

/** Zmienne wbudowane (nazwy jak w GTM, nie tłumaczone). */
export type BuiltIn =
  | "Page URL"
  | "Page Hostname"
  | "Page Path"
  | "Referrer"
  | "Event"
  | "Click Element"
  | "Click Classes"
  | "Click ID"
  | "Click Target"
  | "Click URL"
  | "Click Text"
  | "Form Element"
  | "Form Classes"
  | "Form ID"
  | "Form Target"
  | "Form URL"
  | "Form Text"
  | "Scroll Depth Threshold"
  | "Scroll Depth Units"
  | "Scroll Direction"
  | "Container ID";

export const BUILT_INS: { group: string; names: BuiltIn[] }[] = [
  { group: "Strony", names: ["Page URL", "Page Hostname", "Page Path", "Referrer"] },
  { group: "Narzędzia", names: ["Event", "Container ID"] },
  { group: "Kliknięcia", names: ["Click Element", "Click Classes", "Click ID", "Click Target", "Click URL", "Click Text"] },
  { group: "Formularze", names: ["Form Element", "Form Classes", "Form ID", "Form Target", "Form URL", "Form Text"] },
  { group: "Przewijanie", names: ["Scroll Depth Threshold", "Scroll Depth Units", "Scroll Direction"] },
];

/** Włączone domyślnie w nowym kontenerze (jak w GTM). */
export const DEFAULT_BUILT_INS: BuiltIn[] = ["Page URL", "Page Hostname", "Page Path", "Referrer", "Event"];

export type Folder = { id: string; name: string };

export type Container = {
  /** Identyfikator kontenera, np. GTM-SZPR123. */
  publicId: string;
  name: string;
  tags: Tag[];
  triggers: Trigger[];
  variables: Variable[];
  builtIns: BuiltIn[];
  folders: Folder[];
};

/** Link z UTM w scenariuszu „Linki do kampanii”. */
export type UtmLink = { id: string; url: string; source: string; medium: string; campaign: string; content: string; term: string };

/** Szablon strony w zadaniu z instalacją kontenera (edytor motywu sklepu). */
export type SiteCode = { html: string };

/** Dokument obszaru roboczego: kontener, (w scenariuszu UTM) linki i (w zadaniu z instalacją) szablon strony. */
export type GtmDoc = { container: Container; utm: UtmLink[]; site?: SiteCode };

export type GtmVersion = { n: number; name: string; description: string; at: string; doc: GtmDoc };

/* ------------------------------------------------------------------ zdarzenia i trafienia */

/** Wartość w warstwie danych (JSON). */
export type DlValue = string | number | boolean | null | DlValue[] | { [k: string]: DlValue };
export type DlObject = { [k: string]: DlValue };

/** Element strony, na który można kliknąć (dane dla zmiennych Click …). */
export type ElementInfo = { tag: string; id: string; classes: string; href: string; target: string; text: string; inLink?: ElementInfo };
export type FormInfo = { id: string; classes: string; action: string; target: string; text: string };

/** Zdarzenie w osi Tag Assistanta. */
export type GtmEvent = {
  /** Numer w osi (od 1). */
  n: number;
  /** Nazwa zdarzenia w warstwie danych: gtm.js, gtm.dom, gtm.click, add_to_cart… */
  event: string;
  /** Etykieta w osi, np. „Kontener załadowany”, „add_to_cart”. */
  label: string;
  /** Numer wyświetlenia strony w ścieżce (od 0) i adres strony. */
  pageIndex: number;
  url: string;
  /** Obiekt wypchnięty do warstwy danych przy tym zdarzeniu. */
  push: DlObject;
  /** Stan modelu danych po tym zdarzeniu (połączone wypchnięcia). */
  model: DlObject;
  consent: ConsentState;
  element?: ElementInfo;
  form?: FormInfo;
  scroll?: number;
  /** Wartości zmiennych w chwili zdarzenia (do zakładki „Zmienne”). */
  vars: Record<string, string>;
  fired: FiredTag[];
  notFired: NotFiredTag[];
};

export type ConditionCheck = { condition: Condition; actual: string; ok: boolean };
export type TriggerCheck = { triggerId: string; name: string; ok: boolean; reason?: string; checks: ConditionCheck[] };

export type FiredTag = { tagId: string; name: string; status: "ok" | "consent-ping"; via: string[]; hits: number[] };
export type NotFiredTag = { tagId: string; name: string; reason: "trigger" | "blocked" | "consent" | "paused" | "once"; triggers: TriggerCheck[] };

export type Platform = "ga4" | "meta" | "tiktok" | "ads" | "clarity";

/** Trafienie wysłane przez tag do platformy. */
export type Hit = {
  n: number;
  platform: Platform;
  /** Identyfikator usługi: G-…, piksel Meta, kod TikTok, AW-… */
  account: string;
  event: string;
  params: Record<string, DlValue>;
  tagId: string;
  tagName: string;
  eventN: number;
  pageIndex: number;
  url: string;
  /** Przy braku zgody tagi Google wysyłają ping bez plików cookie (Consent Mode); inne tagi nie powinny wcale strzelać. */
  consentOk: boolean;
  /** Meta: zdarzenie z serwera (CAPI) wysłane przez sklep, do deduplikacji. */
  server?: boolean;
};

export type RunError = { eventN: number; tagName: string; message: string };

/** Pełen przebieg: zdarzenia, trafienia, błędy. */
export type Run = { events: GtmEvent[]; hits: Hit[]; errors: RunError[] };

/* ------------------------------------------------------------------ pomocnicze */

export function emptyContainer(publicId: string, name: string): Container {
  return { publicId, name, tags: [], triggers: [], variables: [], builtIns: [...DEFAULT_BUILT_INS], folders: [] };
}

export function emptyDoc(publicId: string, name: string): GtmDoc {
  return { container: emptyContainer(publicId, name), utm: [] };
}

/** Nowy identyfikator elementu w kontenerze (krótki, bez kolizji). */
export function newId(prefix: string, taken: { id: string }[]): string {
  let i = taken.length + 1;
  const ids = new Set(taken.map((x) => x.id));
  while (ids.has(`${prefix}${i}`)) i++;
  return `${prefix}${i}`;
}

/** Reguły wbudowane, dostępne w każdym kontenerze (jak „All Pages” w GTM). Nie zapisujemy ich w kontenerze. */
export const BUILT_IN_TRIGGERS: Trigger[] = [
  { id: "_all_pages", name: "Wszystkie strony", type: "pageview", fireOn: "all", conditions: [] },
  { id: "_init", name: "Zdarzenie inicjujące – wszystkie strony", type: "init", fireOn: "all", conditions: [] },
  { id: "_consent_init", name: "Inicjacja zgody – wszystkie strony", type: "consentInit", fireOn: "all", conditions: [] },
];

export function allTriggers(c: Container): Trigger[] {
  return [...BUILT_IN_TRIGGERS, ...c.triggers];
}

export function isBuiltInTrigger(id: string): boolean {
  return BUILT_IN_TRIGGERS.some((t) => t.id === id);
}

export const DENIED: ConsentState = { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
export const GRANTED: ConsentState = { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" };
