/**
 * Silnik symulatora GTM: przechodzi przez stronę demo krok po kroku (wejście, kliknięcie, formularz, przewinięcie),
 * buduje zdarzenia warstwy danych, liczy zmienne, sprawdza reguły i zgody, uruchamia tagi i zapisuje trafienia.
 * Ten sam kod działa w podglądzie (przeglądarka) i w ocenie (serwer).
 */
import { TAG_DEFS, TRIGGER_DEFS, refsIn } from "./defs";
import { gtx, type Lang } from "./i18n";
import {
  DENIED,
  GRANTED,
  allTriggers,
  type BuiltIn,
  type Condition,
  type ConditionCheck,
  type ConsentState,
  type Container,
  type DlObject,
  type DlValue,
  type ElementInfo,
  type FiredTag,
  type FormInfo,
  type GtmEvent,
  type Hit,
  type ParamRow,
  type Run,
  type RunError,
  type Tag,
  type Trigger,
  type TriggerCheck,
  type Variable,
} from "./model";
import { SITES, initialState, type ActionResult, type ConsentChoice, type PageModel, type SiteEl, type SiteForm, type SiteId, type SiteState } from "./sites";

export type Step =
  | { kind: "visit"; url: string; referrer?: string }
  | { kind: "click"; key: string }
  | { kind: "submit"; key: string }
  | { kind: "scroll"; percent: number };

/** Stan sesji podglądu. Kopiowany przy każdym kroku (funkcje nie zmieniają wejścia). */
export type Session = {
  siteId: SiteId;
  container: Container;
  state: SiteState;
  page: PageModel | null;
  pageIndex: number;
  referrer: string;
  consent: ConsentState;
  model: DlObject;
  events: GtmEvent[];
  hits: Hit[];
  errors: RunError[];
  /** Na bieżącej stronie: tagi już uruchomione (Raz na stronę), reguły, które zaszły (grupy), maks. przewinięcie. */
  firedOnPage: string[];
  seenOnPage: string[];
  groupsOnPage: string[];
  scrollMax: number;
  /** Kliknięcie reklamy Google zapisane przez tag łączący konwersje. */
  gclidStored: boolean;
  /** Ostatnie zewnętrzne otwarcie (np. Instagram w nowej karcie), do pokazania w podglądzie. */
  lastExternal: string | null;
  /** Jak w GTM: zmienne Click … i Form … trzymają ostatni element do następnego kliknięcia (na tej stronie). */
  lastClick: ElementInfo | null;
  lastForm: FormInfo | null;
  /** Język komunikatów w osi Tag Assistanta i błędów (ocena na serwerze: polski). */
  lang: Lang;
  /** Kontener wklejony na stronę (zadanie z instalacją kodu GTM); bez niego GTM w ogóle nie działa. */
  installed: boolean;
};

export type SessionOpts = { lang?: Lang; installed?: boolean };

const MAX_EVENTS = 400;

export function startSession(container: Container, siteId: SiteId, init?: Partial<SiteState>, opts: SessionOpts = {}): Session {
  return {
    siteId,
    container,
    state: { ...initialState(), ...init },
    page: null,
    pageIndex: -1,
    referrer: "",
    consent: { ...DENIED },
    model: {},
    events: [],
    hits: [],
    errors: [],
    firedOnPage: [],
    seenOnPage: [],
    groupsOnPage: [],
    scrollMax: 0,
    gclidStored: false,
    lastExternal: null,
    lastClick: null,
    lastForm: null,
    lang: opts.lang ?? "pl",
    installed: opts.installed ?? true,
  };
}

/** Cała ścieżka od zera: używana w ocenie i testach. */
export function runJourney(container: Container, siteId: SiteId, steps: Step[], init?: Partial<SiteState>, opts: SessionOpts = {}): Run {
  let s = startSession(container, siteId, init, opts);
  for (const st of steps) s = step(s, st);
  return { events: s.events, hits: s.hits, errors: s.errors };
}

export function step(prev: Session, st: Step): Session {
  const s: Session = {
    ...prev,
    events: [...prev.events],
    hits: [...prev.hits],
    errors: [...prev.errors],
    firedOnPage: [...prev.firedOnPage],
    seenOnPage: [...prev.seenOnPage],
    groupsOnPage: [...prev.groupsOnPage],
    model: prev.model,
    lastExternal: null,
  };
  if (s.events.length > MAX_EVENTS) return s;
  const site = SITES[s.siteId];
  if (st.kind === "visit") {
    load(s, st.url, st.referrer ?? "");
    return s;
  }
  if (!s.page) return s;
  if (st.kind === "scroll") {
    scroll(s, st.percent);
    return s;
  }
  if (st.kind === "click") {
    const e = s.page.elements.find((x) => x.key === st.key);
    if (!e) return s;
    const info = elementInfo(e, s.page);
    s.lastClick = info;
    process(s, { event: "gtm.click", label: gtx(s.lang, "Kliknięcie"), push: { event: "gtm.click" }, element: info });
    if (isLink(e)) process(s, { event: "gtm.linkClick", label: gtx(s.lang, "Kliknięcie linku"), push: { event: "gtm.linkClick" }, element: info });
    const res = site.click(st.key, s.page, s.state);
    return after(s, res, s.page);
  }
  const form = s.page.forms.find((f) => f.key === st.key);
  if (!form) return s;
  const res = site.submit(st.key, s.page, s.state);
  return after(s, { ...res, formKey: st.key }, s.page);
}

/* ------------------------------------------------------------------ przebieg strony */

function load(s: Session, url: string, referrer: string) {
  const site = SITES[s.siteId];
  const page = site.page(url, s.state);
  s.page = page;
  s.pageIndex += 1;
  s.referrer = referrer;
  s.model = {};
  s.firedOnPage = [];
  s.seenOnPage = [];
  s.groupsOnPage = [];
  s.scrollMax = 0;
  s.lastClick = null;
  s.lastForm = null;
  s.consent = { ...DENIED };
  message(s, gtx(s.lang, "Zgoda (domyślna)"), "consent_default");
  if (s.state.consent) {
    s.consent = consentFor(s.state.consent);
    message(s, gtx(s.lang, "Zgoda (aktualizacja)"), "consent_update_restore");
  }
  process(s, { event: "gtm.init_consent", label: gtx(s.lang, "Inicjacja zgody"), push: { event: "gtm.init_consent" } });
  process(s, { event: "gtm.init", label: gtx(s.lang, "Zdarzenie inicjujące"), push: { event: "gtm.init" } });
  process(s, { event: "gtm.js", label: gtx(s.lang, "Kontener wczytany"), push: { "gtm.start": 1, event: "gtm.js" } });
  for (const p of page.onLoad) pushObject(s, p);
  process(s, { event: "gtm.dom", label: gtx(s.lang, "Element DOM dostępny"), push: { event: "gtm.dom" } });
  process(s, { event: "gtm.load", label: gtx(s.lang, "Wczytanie okna"), push: { event: "gtm.load" } });
}

function after(s: Session, res: ActionResult, page: PageModel): Session {
  s.state = res.state;
  if (res.formKey) {
    const f = page.forms.find((x) => x.key === res.formKey);
    if (f) {
      s.lastForm = formInfo(f, page);
      process(s, { event: "gtm.formSubmit", label: gtx(s.lang, "Przesłanie formularza"), push: { event: "gtm.formSubmit" }, form: s.lastForm });
    }
  }
  if (res.consent) {
    s.consent = consentFor(res.consent);
    message(s, gtx(s.lang, "Zgoda (aktualizacja)"), "consent_update");
    // Consent Mode: tag łączący, który już się uruchomił na tej stronie, po zgodzie ad_storage zapisuje gclid z adresu.
    const linkerFired = s.firedOnPage.some((id) => s.container.tags.find((t) => t.id === id)?.type === "conversionLinker");
    if (s.consent.ad_storage === "granted" && linkerFired && /[?&]gclid=/.test(page.url)) s.gclidStored = true;
    pushObject(s, {
      event: "consent_update",
      consent_analytics: s.consent.analytics_storage,
      consent_ads: s.consent.ad_storage,
    });
  }
  for (const p of res.pushes) pushObject(s, p);
  for (const sv of res.server ?? []) {
    if (s.state.consent !== "all") continue;
    s.hits.push({
      n: s.hits.length + 1,
      platform: "meta",
      account: gtx(s.lang, "serwer sklepu (Conversions API)"),
      event: sv.event,
      params: { value: sv.value, currency: sv.currency, event_id: sv.eventId },
      tagId: "",
      tagName: gtx(s.lang, "Serwer sklepu (Conversions API)"),
      eventN: s.events.length,
      pageIndex: s.pageIndex,
      url: page.url,
      consentOk: true,
      server: true,
    });
  }
  if (res.external) s.lastExternal = res.external;
  if (res.navigate) {
    const site = SITES[s.siteId];
    const target = new URL(res.navigate, `https://${site.domain}`).toString();
    load(s, target, page.url);
  } else if (res.consent || res.pushes.length) {
    // strona się nie zmienia, ale koszyk mógł (licznik w nagłówku)
    s.page = { ...SITES[s.siteId].page(page.url, s.state), url: page.url };
  }
  return s;
}

function scroll(s: Session, percent: number) {
  if (!s.page) return;
  const thresholds = [
    ...new Set(
      s.container.triggers.filter((t) => t.type === "scrollDepth").flatMap((t) => t.scrollPercents ?? []),
    ),
  ]
    .filter((p) => p > 0 && p <= 100)
    .sort((a, b) => a - b);
  for (const t of thresholds) {
    if (t > s.scrollMax && t <= percent) {
      process(s, { event: "gtm.scrollDepth", label: gtx(s.lang, "Głębokość przewijania"), push: { event: "gtm.scrollDepth", "gtm.scrollThreshold": t, "gtm.scrollUnits": "percent", "gtm.scrollDirection": "vertical" }, scroll: t });
    }
  }
  s.scrollMax = Math.max(s.scrollMax, percent);
}

function consentFor(choice: ConsentChoice): ConsentState {
  if (choice === "all") return { ...GRANTED };
  if (choice === "analytics") return { ...DENIED, analytics_storage: "granted" };
  return { ...DENIED };
}

/** Komunikat bez zdarzenia (np. zmiana zgody): pojawia się w osi, nie uruchamia reguł. */
function message(s: Session, label: string, event: string) {
  if (!s.installed) return;
  s.events.push(baseEvent(s, event, label, {}));
}

function pushObject(s: Session, p: DlObject) {
  if (!s.installed) return;
  const ev = typeof p.event === "string" ? p.event : null;
  if (!ev) {
    s.model = merge(s.model, p);
    s.events.push({ ...baseEvent(s, "", gtx(s.lang, "Komunikat"), p) });
    return;
  }
  process(s, { event: ev, label: ev, push: p });
}

function baseEvent(s: Session, event: string, label: string, push: DlObject): GtmEvent {
  return {
    n: s.events.length + 1,
    event,
    label,
    pageIndex: s.pageIndex,
    url: s.page?.url ?? "",
    push,
    model: s.model,
    consent: { ...s.consent },
    vars: {},
    fired: [],
    notFired: [],
  };
}

/* ------------------------------------------------------------------ jedno zdarzenie */

type Incoming = { event: string; label: string; push: DlObject; element?: ElementInfo; form?: FormInfo; scroll?: number };

type Ctx = { s: Session; ev: Incoming; cache: Map<string, DlValue | undefined>; depth: number };

function process(s: Session, inc: Incoming) {
  // Bez kodu kontenera na stronie GTM nie działa: żadnych zdarzeń, reguł ani tagów.
  if (!s.installed) return;
  s.model = merge(s.model, inc.push);
  const ev: GtmEvent = { ...baseEvent(s, inc.event, inc.label, inc.push), element: inc.element, form: inc.form, scroll: inc.scroll };
  const ctx: Ctx = { s, ev: inc, cache: new Map(), depth: 0 };

  // reguły, które zaszły przy tym zdarzeniu
  const matched = new Map<string, TriggerCheck>();
  for (const t of allTriggers(s.container)) {
    if (t.type === "group") continue;
    const chk = checkTrigger(t, ctx);
    matched.set(t.id, chk);
    if (chk.ok && !s.seenOnPage.includes(t.id)) s.seenOnPage.push(t.id);
  }
  for (const t of allTriggers(s.container)) {
    if (t.type !== "group") continue;
    const members = t.groupIds ?? [];
    const done = members.length > 0 && members.every((id) => s.seenOnPage.includes(id));
    const justNow = done && !s.groupsOnPage.includes(t.id) && members.some((id) => matched.get(id)?.ok);
    if (justNow) s.groupsOnPage.push(t.id);
    matched.set(t.id, {
      triggerId: t.id,
      name: t.name,
      ok: justNow,
      reason: justNow ? undefined : done ? gtx(s.lang, "Grupa już się uruchomiła na tej stronie") : gtx(s.lang, "Nie wszystkie reguły z grupy zaszły"),
      checks: [],
    });
  }

  for (const tag of s.container.tags) {
    const checks = tag.firing.map((id) => matched.get(id) ?? missingTrigger(id, s.lang));
    const firing = checks.filter((c) => c.ok);
    if (tag.paused) {
      if (firing.length) ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "paused", triggers: checks });
      else ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "trigger", triggers: checks });
      continue;
    }
    if (!firing.length) {
      ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "trigger", triggers: checks });
      continue;
    }
    const blockers = tag.blocking.map((id) => matched.get(id) ?? missingTrigger(id, s.lang)).filter((c) => c.ok);
    if (blockers.length) {
      ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "blocked", triggers: [...checks, ...blockers] });
      continue;
    }
    if (tag.firingOption === "oncePerLoad" && s.firedOnPage.includes(tag.id)) {
      ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "once", triggers: checks });
      continue;
    }
    if (tag.consent.mode === "require" && tag.consent.types.some((t) => s.consent[t] !== "granted")) {
      ev.notFired.push({ tagId: tag.id, name: tag.name, reason: "consent", triggers: checks });
      continue;
    }
    const times = tag.firingOption === "unlimited" ? firing.length : 1;
    const builtIn = TAG_DEFS[tag.type].builtInConsent;
    const ping = builtIn.length > 0 && builtIn.some((t) => s.consent[t] !== "granted");
    const fired: FiredTag = { tagId: tag.id, name: tag.name, status: ping ? "consent-ping" : "ok", via: firing.map((c) => c.name), hits: [] };
    for (let i = 0; i < times; i++) fired.hits.push(...fire(tag, ctx, !ping));
    if (!s.firedOnPage.includes(tag.id)) s.firedOnPage.push(tag.id);
    ev.fired.push(fired);
  }

  // wartości zmiennych do zakładki „Zmienne”
  const vars: Record<string, string> = {};
  for (const b of s.container.builtIns) vars[b] = show(builtIn(b, ctx));
  for (const v of s.container.variables) vars[v.name] = show(resolveVar(v.name, ctx));
  ev.vars = vars;
  ev.model = s.model;
  s.events.push(ev);
}

function missingTrigger(id: string, lang: Lang): TriggerCheck {
  return { triggerId: id, name: gtx(lang, "(usunięta reguła)"), ok: false, reason: gtx(lang, "Reguła nie istnieje"), checks: [] };
}

function checkTrigger(t: Trigger, ctx: Ctx): TriggerCheck {
  const ev = ctx.ev.event;
  const def = TRIGGER_DEFS[t.type];
  const base = { triggerId: t.id, name: t.name };
  let typeOk: boolean;
  let reason: string | undefined;
  if (t.type === "customEvent") {
    const name = (t.eventName ?? "").trim();
    if (!name) typeOk = false;
    else if (t.eventRegex) {
      try {
        typeOk = safeRegex(name, "")?.test(ev) ?? false;
      } catch {
        typeOk = false;
      }
    } else typeOk = name === ev;
    if (!typeOk) reason = gtx(ctx.s.lang, "Zdarzenie „{ev}” to nie „{name}”", { ev: ev || gtx(ctx.s.lang, "Komunikat"), name });
  } else if (t.type === "scrollDepth") {
    typeOk = ev === "gtm.scrollDepth" && (t.scrollPercents ?? []).includes(ctx.ev.scroll ?? -1);
    if (!typeOk) reason = gtx(ctx.s.lang, "To nie przewinięcie do progu tej reguły");
  } else {
    typeOk = ev === def.gtmEvent;
    if (!typeOk) reason = gtx(ctx.s.lang, "Reguła czeka na „{label}”", { label: gtx(ctx.s.lang, def.label) });
  }
  if (!typeOk) return { ...base, ok: false, reason, checks: [] };
  if (t.fireOn === "all" || def.allLabel === null) return { ...base, ok: true, checks: [] };
  const checks = t.conditions.map((c) => checkCondition(c, ctx));
  const ok = checks.every((c) => c.ok);
  return { ...base, ok, reason: ok ? undefined : gtx(ctx.s.lang, "Nie wszystkie warunki są spełnione"), checks };
}

function checkCondition(c: Condition, ctx: Ctx): ConditionCheck {
  const raw = resolveVar(c.variable, ctx);
  const actual = show(raw);
  return { condition: c, actual, ok: compare(c, actual, ctx) };
}

export function compare(c: Condition, actual: string, ctx?: Ctx): boolean {
  const v = c.value;
  const neg = c.op.startsWith("not");
  const res = ((): boolean => {
    switch (c.op) {
      case "equals":
      case "notEquals":
        return actual === v;
      case "contains":
      case "notContains":
        return actual.includes(v);
      case "startsWith":
      case "notStartsWith":
        return actual.startsWith(v);
      case "endsWith":
      case "notEndsWith":
        return actual.endsWith(v);
      case "regex":
      case "notRegex":
      case "regexI":
      case "notRegexI":
        return safeRegex(v, c.op === "regexI" || c.op === "notRegexI" ? "i" : "")?.test(actual.slice(0, MAX_TEXT)) ?? false;
      case "css":
      case "notCss": {
        if (c.variable !== "Click Element" && c.variable !== "Form Element") return false;
        const target = c.variable === "Form Element" ? (ctx?.ev.form ?? ctx?.s.lastForm) : (ctx?.ev.element ?? ctx?.s.lastClick);
        return target ? cssMatch(v, target) : false;
      }
      case "lt":
        return num(actual) < num(v);
      case "lte":
        return num(actual) <= num(v);
      case "gt":
        return num(actual) > num(v);
      case "gte":
        return num(actual) >= num(v);
    }
  })();
  return neg ? !res : res;
}

function num(x: string): number {
  const n = Number(String(x).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

/** Prosty selektor CSS: znacznik, #id, .klasa, [atrybut], [atrybut="x"], ^=, *=, $=; lista po przecinku; z przodków sprawdzana jest tylko ostatnia część. */
export function cssMatch(selector: string, el: ElementInfo | FormInfo): boolean {
  return selector
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .some((sel) => {
      const parts = selectorParts(sel);
      const last = parts.at(-1) ?? "";
      // „.przycisk *” to elementy wewnątrz przycisku, a na stronach demo klikalne elementy nie mają nic w środku.
      if (last === "*" && parts.length > 1) return false;
      return compound(last, el);
    });
}

function selectorParts(sel: string): string[] {
  return sel.split(/\s+|>/).filter(Boolean);
}

function compound(sel: string, el: ElementInfo | FormInfo): boolean {
  const tag = "tag" in el ? el.tag : "form";
  const href = "href" in el ? el.href : "action" in el ? el.action : "";
  const attrs: Record<string, string> = { id: el.id, class: el.classes, href, target: el.target };
  const re = /^([a-zA-Z*]+)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\])*)$/;
  const m = sel.match(re);
  if (!m) return false;
  if (m[1] && m[1] !== "*" && m[1].toLowerCase() !== tag) return false;
  const parts = m[2].match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]/g) ?? [];
  const classes = el.classes.split(/\s+/).filter(Boolean);
  return parts.every((p) => {
    if (p.startsWith("#")) return el.id === p.slice(1);
    if (p.startsWith(".")) return classes.includes(p.slice(1));
    const a = p.slice(1, -1).match(/^([\w-]+)\s*(?:([\^*$]?=)\s*["']?([^"']*)["']?)?$/);
    if (!a) return false;
    const val = attrs[a[1]] ?? "";
    if (!a[2]) return val !== "";
    if (a[2] === "=") return val === a[3];
    if (a[2] === "^=") return val.startsWith(a[3]);
    if (a[2] === "$=") return val.endsWith(a[3]);
    return val.includes(a[3]);
  });
}

/* ------------------------------------------------------------------ zmienne */

function builtIn(name: BuiltIn, ctx: Ctx): DlValue | undefined {
  const s = ctx.s;
  const page = s.page;
  const u = page ? new URL(page.url) : null;
  const el = ctx.ev.element ?? s.lastClick ?? undefined;
  const f = ctx.ev.form ?? s.lastForm ?? undefined;
  switch (name) {
    case "Page URL":
      return page?.url;
    case "Page Hostname":
      return u?.hostname;
    case "Page Path":
      return u?.pathname;
    case "Referrer":
      return s.referrer;
    case "Event":
      return ctx.ev.event;
    case "Container ID":
      return s.container.publicId;
    case "Click Element":
      return el ? describe(el) : undefined;
    case "Click Classes":
      return el?.classes;
    case "Click ID":
      return el?.id;
    case "Click Target":
      return el?.target;
    case "Click URL":
      return el?.href;
    case "Click Text":
      return el?.text;
    case "Form Element":
      return f ? `HTMLFormElement: form#${f.id}` : undefined;
    case "Form Classes":
      return f?.classes;
    case "Form ID":
      return f?.id;
    case "Form Target":
      return f?.target;
    case "Form URL":
      return f?.action;
    case "Form Text":
      return f?.text;
    case "Scroll Depth Threshold":
      return ctx.ev.scroll;
    case "Scroll Depth Units":
      return ctx.ev.scroll !== undefined ? "percent" : undefined;
    case "Scroll Direction":
      return ctx.ev.scroll !== undefined ? "vertical" : undefined;
  }
}

function describe(el: ElementInfo): string {
  const tagName = el.tag === "a" ? "HTMLAnchorElement" : el.tag === "button" ? "HTMLButtonElement" : "HTMLElement";
  return `${tagName}: ${el.tag}${el.id ? `#${el.id}` : ""}${el.classes ? `.${el.classes.split(/\s+/).join(".")}` : ""}`;
}

export function resolveVar(name: string, ctx: Ctx): DlValue | undefined {
  if (ctx.cache.has(name)) return ctx.cache.get(name);
  if (ctx.depth > 8) return undefined;
  const c = ctx.s.container;
  let val: DlValue | undefined;
  if ((c.builtIns as string[]).includes(name)) val = builtIn(name as BuiltIn, ctx);
  else {
    const v = c.variables.find((x) => x.name === name);
    val = v ? userVar(v, { ...ctx, depth: ctx.depth + 1 }) : undefined;
  }
  ctx.cache.set(name, val);
  return val;
}

function userVar(v: Variable, ctx: Ctx): DlValue | undefined {
  switch (v.type) {
    case "constant":
      return v.value ?? "";
    case "dlv": {
      const key = (v.dlvName ?? "").trim();
      if (!key) return v.defaultValue || undefined;
      const val = v.dlvVersion === 1 ? ctx.s.model[key] : getPath(ctx.s.model, key);
      if (val === undefined || val === null) return v.defaultValue ? v.defaultValue : val ?? undefined;
      return val;
    }
    case "url": {
      const page = ctx.s.page;
      if (!page) return undefined;
      const srcVal = v.urlSource?.trim() ? interpolate(v.urlSource, ctx) : page.url;
      if (srcVal === undefined || srcVal === null || srcVal === "") return undefined;
      const src = show(srcVal);
      let u: URL;
      try {
        u = new URL(src, page.url);
      } catch {
        return undefined;
      }
      switch (v.urlComponent ?? "full") {
        case "full":
          return u.toString();
        case "protocol":
          return u.protocol.replace(":", "");
        case "host":
          return u.hostname;
        case "port":
          return u.port || "";
        case "path":
          return u.pathname;
        case "query":
          return v.queryKey ? (u.searchParams.get(v.queryKey) ?? undefined) : u.search.replace(/^\?/, "");
        case "fragment":
          return u.hash.replace(/^#/, "");
      }
      return undefined;
    }
    case "lookup": {
      const input = show(interpolate(v.input ?? "", ctx));
      const row = (v.rows ?? []).find((r) => r.in === input);
      if (row) return interpolate(row.out, ctx);
      return v.lookupDefault ? interpolate(v.lookupDefault, ctx) : undefined;
    }
  }
}

export function getPath(obj: DlValue | undefined, path: string): DlValue | undefined {
  let cur: DlValue | undefined = obj;
  for (const part of path.split(".")) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = Array.isArray(cur) ? cur[Number(part)] : (cur as DlObject)[part];
  }
  return cur;
}

/** Tekst z odwołaniami {{…}}. Gdy tekst to jedno odwołanie, zwraca surową wartość (liczba, tablica). */
export function interpolate(text: string, ctx: Ctx): DlValue | undefined {
  const t = text.trim();
  const single = t.match(/^\{\{([^{}]+)\}\}$/);
  if (single) return resolveVar(single[1].trim(), ctx);
  if (!t.includes("{{")) return text.slice(0, MAX_TEXT);
  // Składane kawałkami z limitem: samo `slice` na końcu trzymałoby w pamięci cały rozdmuchany tekst.
  let out = "";
  let last = 0;
  for (const m of text.matchAll(/\{\{([^{}]+)\}\}/g)) {
    out += text.slice(last, m.index) + show(resolveVar(m[1].trim(), ctx));
    last = m.index + m[0].length;
    if (out.length >= MAX_TEXT) return compact(out);
  }
  return compact(out + text.slice(last));
}

/** Kopia pierwszych MAX_TEXT znaków. Zwykły `slice` w V8 trzyma referencję do całego oryginału. */
function compact(s: string): string {
  return s.length <= MAX_TEXT ? s : JSON.parse(JSON.stringify(s.slice(0, MAX_TEXT)));
}

export function show(v: DlValue | undefined): string {
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" && x !== null ? JSON.stringify(x) : String(x))).join(",").slice(0, MAX_TEXT);
  if (typeof v === "object") return JSON.stringify(v).slice(0, MAX_TEXT);
  return String(v).slice(0, MAX_TEXT);
}

/** Najdłuższy tekst zmiennej i najdłuższe wyrażenie regularne (ochrona serwera przy ocenie). */
export const MAX_TEXT = 2000;
const MAX_REGEX = 200;

/**
 * Wyrażenie regularne ucznia albo null. Ocena działa na serwerze, więc odrzucamy wzorce, które mogą liczyć się
 * wykładniczo (zagnieżdżone kwantyfikatory, np. (a+)+), i zbyt długie.
 */
export function safeRegex(pattern: string, flags: string): RegExp | null {
  if (pattern.length > MAX_REGEX || riskyRegex(pattern)) return null;
  try {
    return new RegExp(pattern, flags);
  } catch {
    return null;
  }
}

export function riskyRegex(pattern: string): boolean {
  // ([a-z]+\.)* jest bezpieczne: separator nie należy do klasy przed nim, więc tekst dzieli się tylko na jeden sposób.
  pattern = pattern.replace(/\((?:\?:)?(?:\\[wd]|\[(?:[a-zA-Z]-[a-zA-Z]|[0-9]-[0-9]|\w)+-?\])\+\\[./](?=\)[*+])\)/g, "x+");
  // grupa z kwantyfikatorem w środku, po której stoi kolejny kwantyfikator: (a+)+, (.*)*, (\w+){2,}
  return /\((?:[^()\\]|\\.)*[+*}](?:[^()\\]|\\.)*\)[+*{]/.test(pattern) || /\\[1-9]/.test(pattern);
}

/**
 * Łączenie modelu danych jak w GTM (data-layer-helper): obiekty i tablice łączone rekurencyjnie (tablice po indeksach),
 * wartości proste i null nadpisują, klucze z kropką („gtm.start”) stają się zagnieżdżonymi obiektami.
 * Dlatego sklepy wypychają { ecommerce: null } przed każdym zdarzeniem e-commerce.
 */
export function merge(model: DlObject, push: DlObject): DlObject {
  const out: DlObject = { ...model };
  for (const [rawKey, v] of Object.entries(push)) {
    const parts = rawKey.split(".");
    if (parts.length > 1 && parts.every(Boolean)) {
      let nested: DlValue = v;
      for (const part of parts.slice(1).reverse()) nested = { [part]: nested };
      const head = parts[0];
      out[head] = mergeValue(out[head], nested);
      continue;
    }
    out[rawKey] = mergeValue(out[rawKey], v);
  }
  return out;
}

function mergeValue(prev: DlValue | undefined, v: DlValue): DlValue {
  if (Array.isArray(v) && Array.isArray(prev)) {
    const len = Math.max(prev.length, v.length);
    return Array.from({ length: len }, (_, i) => (i < v.length && v[i] !== undefined ? mergeValue(prev[i], v[i]) : (prev[i] as DlValue)));
  }
  if (v && typeof v === "object" && !Array.isArray(v) && prev && typeof prev === "object" && !Array.isArray(prev)) return merge(prev as DlObject, v as DlObject);
  return v;
}

/* ------------------------------------------------------------------ uruchomienie tagu */

function str(tag: Tag, key: string): string {
  const v = tag.params[key];
  return typeof v === "string" ? v : "";
}

function rows(tag: Tag, key: string): ParamRow[] {
  const v = tag.params[key];
  return Array.isArray(v) ? v : [];
}

function fire(tag: Tag, ctx: Ctx, consentOk: boolean): number[] {
  const s = ctx.s;
  const out: number[] = [];
  const err = (message: string) => s.errors.push({ eventN: s.events.length + 1, tagName: tag.name, message });
  const val = (text: string) => interpolate(text, ctx);
  for (const ref of Object.values(tag.params).flatMap((p) => (typeof p === "string" ? refsIn(p) : Array.isArray(p) ? p.flatMap((r) => [...refsIn(r.name), ...refsIn(r.value)]) : []))) {
    if (!knownVar(s.container, ref)) err(gtx(s.lang, "Nieznana zmienna {ref}", { ref: `{{${ref}}}` }));
  }
  const hit = (platform: Hit["platform"], account: string, event: string, params: Record<string, DlValue>) => {
    const h: Hit = {
      n: s.hits.length + 1,
      platform,
      account,
      event,
      params,
      tagId: tag.id,
      tagName: tag.name,
      eventN: s.events.length + 1,
      pageIndex: s.pageIndex,
      url: s.page?.url ?? "",
      consentOk,
    };
    s.hits.push(h);
    out.push(h.n);
  };
  const resolvedRows = (key: string): Record<string, DlValue> => {
    const r: Record<string, DlValue> = {};
    for (const row of rows(tag, key)) {
      const name = row.name.trim();
      if (!name) continue;
      const v = val(row.value);
      if (v !== undefined) r[name] = v;
    }
    return r;
  };
  switch (tag.type) {
    case "googleTag": {
      const id = show(val(str(tag, "tagId"))).trim();
      if (!/^G-[A-Z0-9]{4,}$/i.test(id)) {
        err(gtx(s.lang, "Identyfikator tagu „{id}” nie wygląda jak identyfikator GA4 (G-…)", { id: id === "undefined" ? "" : id }));
        break;
      }
      const cfg = resolvedRows("config");
      const send = cfg.send_page_view;
      delete cfg.send_page_view;
      if (send === false || send === "false") break;
      hit("ga4", id.toUpperCase(), "page_view", {
        page_location: s.page?.url ?? "",
        page_title: s.page?.title ?? "",
        page_referrer: s.referrer,
        ...cfg,
      });
      break;
    }
    case "ga4Event": {
      const id = show(val(str(tag, "measurementId"))).trim();
      const name = show(val(str(tag, "eventName"))).trim();
      if (!/^G-[A-Z0-9]{4,}$/i.test(id)) {
        err(gtx(s.lang, "Identyfikator pomiaru „{id}” nie wygląda jak G-…", { id: id === "undefined" ? "" : id }));
        break;
      }
      if (!name || name === "undefined") {
        err(gtx(s.lang, "Brak nazwy zdarzenia"));
        break;
      }
      const params: Record<string, DlValue> = { page_location: s.page?.url ?? "" };
      if (tag.params.sendEcommerce === true) {
        const ec = s.model.ecommerce;
        if (ec && typeof ec === "object" && !Array.isArray(ec)) Object.assign(params, ec);
        else err(gtx(s.lang, "Wysyłanie danych e-commerce: w warstwie danych nie ma obiektu ecommerce"));
      }
      Object.assign(params, resolvedRows("eventParams"));
      hit("ga4", id.toUpperCase(), name, params);
      break;
    }
    case "adsConversion": {
      const id = show(val(str(tag, "conversionId"))).trim().replace(/^AW-/i, "");
      const label = show(val(str(tag, "conversionLabel"))).trim();
      if (!/^\d{6,}$/.test(id) || !label || label === "undefined") {
        err(gtx(s.lang, "Brak poprawnego identyfikatora albo etykiety konwersji"));
        break;
      }
      const p: Record<string, DlValue> = { conversion_label: label };
      const value = val(str(tag, "value"));
      const tid = val(str(tag, "transactionId"));
      const cur = val(str(tag, "currency"));
      if (str(tag, "value")) p.value = value ?? "undefined";
      if (str(tag, "transactionId")) p.transaction_id = tid ?? "undefined";
      if (str(tag, "currency")) p.currency = cur ?? "undefined";
      p.gclid_cookie = s.gclidStored || /[?&]gclid=/.test(s.page?.url ?? "");
      hit("ads", `AW-${id}`, "conversion", p);
      break;
    }
    case "conversionLinker":
      // Bez zgody ad_storage tag łączący nie zapisuje pliku cookie z gclid.
      if (consentOk && /[?&]gclid=/.test(s.page?.url ?? "")) s.gclidStored = true;
      break;
    case "metaPixel": {
      const ids = show(val(str(tag, "pixelId")))
        .split(",")
        .map((x) => x.trim())
        .filter((x) => x && x !== "undefined");
      if (!ids.length || ids.some((x) => !/^\d{10,20}$/.test(x))) {
        err(gtx(s.lang, "Identyfikator piksela Meta to 15–16 cyfr"));
        break;
      }
      const ename = str(tag, "eventName") === "custom" ? show(val(str(tag, "customEventName"))).trim() : str(tag, "eventName") || "PageView";
      if (!ename || ename === "undefined") {
        err(gtx(s.lang, "Brak nazwy zdarzenia niestandardowego"));
        break;
      }
      const params = resolvedRows("objectProps");
      const eid = str(tag, "eventId") ? val(str(tag, "eventId")) : undefined;
      if (eid !== undefined) params.event_id = eid;
      for (const id of ids) hit("meta", id, ename, params);
      break;
    }
    case "tiktokPixel": {
      const id = show(val(str(tag, "pixelId"))).trim();
      if (!/^C[A-Z0-9]{10,}$/i.test(id)) {
        err(gtx(s.lang, "Identyfikator piksela TikTok zaczyna się od C i ma około 20 znaków"));
        break;
      }
      const params = resolvedRows("eventParams");
      const eid = str(tag, "eventId") ? val(str(tag, "eventId")) : undefined;
      if (eid !== undefined) params.event_id = eid;
      hit("tiktok", id.toUpperCase(), str(tag, "eventName") || "PageView", params);
      break;
    }
    case "clarity": {
      const id = show(val(str(tag, "projectId"))).trim();
      if (!/^[a-z0-9]{8,12}$/i.test(id)) {
        err(gtx(s.lang, "Clarity Project ID to około 10 liter i cyfr z ustawień projektu Clarity"));
        break;
      }
      hit("clarity", id.toLowerCase(), "clarity_load", { page: s.page?.path ?? "" });
      break;
    }
    case "html":
      err(gtx(s.lang, "Symulator nie wykonuje własnego kodu HTML: użyj gotowego typu tagu"));
      break;
  }
  return out;
}

export function knownVar(c: Container, name: string): boolean {
  return (c.builtIns as string[]).includes(name) || c.variables.some((v) => v.name === name);
}

/* ------------------------------------------------------------------ elementy */

function isLink(e: SiteEl): boolean {
  return e.tag === "a" && !!e.href;
}

function absolute(href: string, page: PageModel): string {
  if (!href) return "";
  try {
    return new URL(href, page.url).toString();
  } catch {
    return href;
  }
}

function elementInfo(e: SiteEl, page: PageModel): ElementInfo {
  return { tag: e.tag, id: e.id, classes: e.classes, href: absolute(e.href, page), target: e.target, text: e.text };
}

function formInfo(f: SiteForm, page: PageModel): FormInfo {
  return { id: f.id, classes: f.classes, action: absolute(f.action, page), target: f.target, text: f.text };
}

/* ------------------------------------------------------------------ walidacja (przed publikacją) */

export type ContainerIssue = { level: "error" | "warning"; where: string; message: string };

export function validateContainer(c: Container, lang: Lang = "pl"): ContainerIssue[] {
  const t = (pl: string, vars?: Record<string, string | number>) => gtx(lang, pl, vars);
  const out: ContainerIssue[] = [];
  const names = new Set<string>();
  for (const tg of c.tags) {
    if (names.has(`tag:${tg.name}`)) out.push({ level: "error", where: t("Tag „{name}”", { name: tg.name }), message: t("Dwa tagi mają tę samą nazwę") });
    names.add(`tag:${tg.name}`);
    for (const f of TAG_DEFS[tg.type].fields) {
      if (f.kind === "text" && f.required && !String(tg.params[f.key] ?? "").trim()) out.push({ level: "error", where: t("Tag „{name}”", { name: tg.name }), message: t("Pole „{label}” jest wymagane", { label: t(f.label) }) });
    }
    for (const p of Object.values(tg.params)) {
      const texts = typeof p === "string" ? [p] : Array.isArray(p) ? p.flatMap((r) => [r.name, r.value]) : [];
      for (const ref of texts.flatMap(refsIn)) if (!knownVar(c, ref)) out.push({ level: "error", where: t("Tag „{name}”", { name: tg.name }), message: t("Nieznana zmienna {ref}", { ref: `{{${ref}}}` }) });
    }
    if (!tg.firing.length) out.push({ level: "warning", where: t("Tag „{name}”", { name: tg.name }), message: t("Tag nie ma reguły uruchamiającej i nigdy się nie uruchomi") });
    for (const id of [...tg.firing, ...tg.blocking]) if (!allTriggers(c).some((x) => x.id === id)) out.push({ level: "error", where: t("Tag „{name}”", { name: tg.name }), message: t("Tag używa usuniętej reguły") });
  }
  for (const tr of c.triggers) {
    if (names.has(`trigger:${tr.name}`)) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Dwie reguły mają tę samą nazwę") });
    names.add(`trigger:${tr.name}`);
    if (tr.type === "customEvent" && !(tr.eventName ?? "").trim()) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Podaj nazwę zdarzenia") });
    if (tr.type === "scrollDepth" && !(tr.scrollPercents ?? []).length) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Podaj progi przewijania") });
    if (tr.type === "group" && !(tr.groupIds ?? []).length) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Wybierz reguły do grupy") });
    if (tr.type === "customEvent" && tr.eventRegex && (tr.eventName ?? "").trim() && !safeRegex((tr.eventName ?? "").trim(), ""))
      out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Nazwa zdarzenia nie jest poprawnym albo bezpiecznym wyrażeniem regularnym") });
    if (tr.type === "group") for (const id of tr.groupIds ?? []) if (!allTriggers(c).some((x) => x.id === id)) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Grupa zawiera usuniętą regułę") });
    if (tr.fireOn === "some" && TRIGGER_DEFS[tr.type].allLabel !== null) {
      if (!tr.conditions.length) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Wybrano „Niektóre…”, ale nie ma żadnego warunku") });
      for (const cnd of tr.conditions) {
        if (!knownVar(c, cnd.variable)) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("Nieznana zmienna {ref}", { ref: `{{${cnd.variable}}}` }) });
        if (/regex/i.test(cnd.op) && !safeRegex(cnd.value, "")) out.push({ level: "error", where: t("Reguła „{name}”", { name: tr.name }), message: t("„{value}” nie jest poprawnym albo bezpiecznym wyrażeniem regularnym", { value: cnd.value.slice(0, 40) }) });
        if (/css/i.test(cnd.op) && cnd.variable !== "Click Element" && cnd.variable !== "Form Element")
          out.push({ level: "warning", where: t("Reguła „{name}”", { name: tr.name }), message: t("Selektor CSS działa tylko ze zmienną Click Element albo Form Element, nie z {ref}", { ref: `{{${cnd.variable}}}` }) });
        else if (/css/i.test(cnd.op) && cnd.value.split(",").some((x) => selectorParts(x).length > 1))
          out.push({ level: "warning", where: t("Reguła „{name}”", { name: tr.name }), message: t("Symulator nie zna elementów nadrzędnych: w selektorze „{value}” sprawdza tylko ostatnią część, a „*” na końcu pomija", { value: cnd.value.slice(0, 40) }) });
      }
    }
  }
  for (const v of c.variables) {
    if (names.has(`var:${v.name}`) || (c.builtIns as string[]).includes(v.name)) out.push({ level: "error", where: t("Zmienna „{name}”", { name: v.name }), message: t("Ta nazwa jest już zajęta") });
    names.add(`var:${v.name}`);
    if (v.type === "dlv" && !(v.dlvName ?? "").trim()) out.push({ level: "error", where: t("Zmienna „{name}”", { name: v.name }), message: t("Podaj nazwę zmiennej warstwy danych") });
    const texts = [v.input ?? "", v.urlSource ?? "", v.lookupDefault ?? "", ...(v.rows ?? []).flatMap((r) => [r.in, r.out])];
    for (const ref of texts.flatMap(refsIn)) {
      if (ref === v.name) out.push({ level: "error", where: t("Zmienna „{name}”", { name: v.name }), message: t("Zmienna odwołuje się do samej siebie") });
      else if (!knownVar(c, ref)) out.push({ level: "error", where: t("Zmienna „{name}”", { name: v.name }), message: t("Nieznana zmienna {ref}", { ref: `{{${ref}}}` }) });
    }
  }
  return out;
}

export type { Run };

/* ------------------------------------------------------------------ instalacja kontenera na stronie */

/**
 * Czy kod kontenera jest w szablonie strony: skrypt gtm.js z identyfikatorem w <head> (to wystarcza, żeby GTM działał)
 * i <noscript> z ns.html zaraz po <body> (dla przeglądarek bez JavaScriptu).
 */
export function installStatus(html: string, publicId: string): { head: boolean; body: boolean } {
  // Jak przeglądarka: komentarze HTML nie działają (zakomentowany kod kontenera się nie liczy).
  const clean = html.slice(0, 50_000).replace(/<!--[\s\S]*?(?:-->|$)/g, "");
  const lower = clean.toLowerCase();
  const id = publicId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Identyfikator z granicą: GTM-ABC nie pasuje do GTM-ABCD.
  const idRe = new RegExp(`${id}(?![A-Za-z0-9_-])`);
  const hs = lower.search(/<head[\s>]/);
  const he = lower.indexOf("</head>");
  const head = hs >= 0 && he > hs ? clean.slice(hs, he) : "";
  // Jeden element <script>, którego treść albo src wczytuje gtm.js z tym identyfikatorem.
  const headOk = [...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].some(
    (m) => /googletagmanager\.com\/gtm\.js/i.test(m[1] + m[2]) && idRe.test(m[1] + m[2]),
  );
  const bs = lower.search(/<body[\s>]/);
  const be = lower.indexOf("</body>");
  const body = bs >= 0 ? clean.slice(bs, be > bs ? be : undefined) : "";
  const bodyOk = [...body.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].some((m) => new RegExp(`googletagmanager\\.com/ns\\.html\\?id=${id}(?![A-Za-z0-9_-])`).test(m[1]));
  return { head: headOk, body: bodyOk };
}
