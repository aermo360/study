/**
 * Silnik symulatora automatyzacji: przebieg scenariusza na rekordach (odpowiedziach z formularza) albo jedno
 * uruchomienie z harmonogramu. Przepływ jak w Make: każdy moduł przetwarza pakiety (bundles) z poprzedniego,
 * połączenia mają filtry, router puszcza pakiet każdą trasą, której filtr przepuści, agregatory zbierają pakiety.
 */
import { MODULE_DEFS } from "./modules";
import { complete, schemaOf } from "./llm-sim";
import { emptyRun, type Bundle, type Condition, type Filter, type FormRecord, type Link, type Module, type ParamRow, type Run, type Scenario, type Value } from "./model";
import { SHEET_DATA, sheetById } from "./world";

export const MAX_TEXT = 4000;
const MAX_BUNDLES = 200;
/** Limit kroków jednego przebiegu. Chroni serwer przed pętlami i rozgałęzieniami, które mnożą pakiety. */
export const MAX_STEPS = 4000;

type Ctx = {
  values: Record<number, Bundle>;
  record: FormRecord | null;
  recordId: string;
};

class StopRecord extends Error {}

/* ------------------------------------------------------------------ mapowanie */

export function getPath(v: Value | undefined, path: string[]): Value | undefined {
  let cur: Value | undefined = v;
  for (const p of path) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = Array.isArray(cur) ? cur[Number(p)] : (cur as Record<string, Value>)[p];
  }
  return cur;
}

export function show(v: Value | undefined): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "string") return v.slice(0, MAX_TEXT);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return JSON.stringify(v).slice(0, MAX_TEXT);
}

export function resolveRef(ref: string, values: Record<number, Bundle>): Value | undefined {
  const m = /^(\d+)\.(.+)$/.exec(ref.trim());
  if (!m) return undefined;
  const b = values[Number(m[1])];
  if (!b) return undefined;
  return getPath(b, m[2].split("."));
}

/** Tekst z {{n.pole}} po wstawieniu wartości. Samo „{{n.pole}}” zwraca wartość z typem (liczba, prawda/fałsz). */
export function fill(text: string, values: Record<number, Bundle>): string {
  if (!text.includes("{{")) return text.slice(0, MAX_TEXT);
  return text.replace(/\{\{([^{}]+)\}\}/g, (_, ref: string) => show(resolveRef(ref, values))).slice(0, MAX_TEXT);
}

function fillValue(text: string, values: Record<number, Bundle>): Value {
  const single = /^\s*\{\{([^{}]+)\}\}\s*$/.exec(text);
  if (single) return resolveRef(single[1], values) ?? null;
  return fill(text, values);
}

export function refsIn(text: string): string[] {
  return [...text.matchAll(/\{\{([^{}]+)\}\}/g)].map((m) => m[1].trim());
}

/* ------------------------------------------------------------------ obliczenia */

/** Bezpieczne działania: liczby, + − * /, nawiasy i round(x), jak w Make. Starsze prace mają round(x; n), dlatego działa nadal. Inny tekst zostaje tekstem. */
export function calc(expr: string): number | null {
  const src = expr.replace(/(\d),(\d)/g, "$1.$2").replace(/\s+/g, "");
  if (!src || !/^[\d.+\-*/()round;,]+$/.test(src) || !/[+\-*/(]|round/.test(src.replace(/^-/, ""))) return null;
  let i = 0;
  const peek = () => src[i];
  const expr0 = (): number => {
    let v = term();
    while (peek() === "+" || peek() === "-") v = src[i++] === "+" ? v + term() : v - term();
    return v;
  };
  const term = (): number => {
    let v = factor();
    while (peek() === "*" || peek() === "/") v = src[i++] === "*" ? v * factor() : v / factor();
    return v;
  };
  const factor = (): number => {
    if (peek() === "-") {
      i++;
      return -factor();
    }
    if (src.startsWith("round(", i)) {
      i += 6;
      const x = expr0();
      let d = 0;
      if (peek() === ";" || peek() === ",") {
        i++;
        d = expr0();
      }
      if (src[i++] !== ")") throw new Error("nawias");
      const k = 10 ** Math.max(0, Math.min(6, Math.round(d)));
      return Math.round(x * k) / k;
    }
    if (peek() === "(") {
      i++;
      const v = expr0();
      if (src[i++] !== ")") throw new Error("nawias");
      return v;
    }
    const m = /^\d+(\.\d+)?/.exec(src.slice(i));
    if (!m) throw new Error("liczba");
    i += m[0].length;
    return Number(m[0]);
  };
  try {
    const v = expr0();
    return i === src.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ filtry */

const truthy = (v: string) => /^(true|tak|yes|1)$/i.test(v.trim());
const falsy = (v: string) => /^(false|nie|no|0|)$/i.test(v.trim());

export function conditionOk(c: Condition, values: Record<number, Bundle>): boolean {
  const left = fill(c.left, values).trim();
  const right = fill(c.right, values).trim();
  const l = left.toLowerCase();
  const r = right.toLowerCase();
  switch (c.op) {
    case "equals":
      return l === r;
    case "notEquals":
      return l !== r;
    case "contains":
      return r !== "" && l.includes(r);
    case "notContains":
      return r === "" || !l.includes(r);
    case "startsWith":
      return l.startsWith(r);
    case "exists":
      return left !== "";
    case "notExists":
      return left === "";
    case "gt":
      return Number(left.replace(",", ".")) > Number(right.replace(",", "."));
    case "lt":
      return Number(left.replace(",", ".")) < Number(right.replace(",", "."));
    case "isTrue":
      return truthy(left);
    case "isFalse":
      return falsy(left);
  }
}

export function filterOk(f: Filter | undefined, values: Record<number, Bundle>): boolean {
  if (!f || !f.groups.some((g) => g.length)) return true;
  return f.groups.some((g) => g.length > 0 && g.every((c) => conditionOk(c, values)));
}

/* ------------------------------------------------------------------ wykonanie */

const str = (m: Module, key: string) => String(m.params[key] ?? "");
const rows = (m: Module, key: string): ParamRow[] => (Array.isArray(m.params[key]) ? (m.params[key] as ParamRow[]) : []);

export function triggerOf(s: Scenario): Module | undefined {
  const targets = new Set(s.links.map((l) => l.to));
  return s.modules.find((m) => MODULE_DEFS[m.type]?.trigger && !targets.has(m.id));
}

export type RunOptions = { records?: FormRecord[]; now?: string };

type Exec = { run: Run; scenario: Scenario; limited: Set<string>; steps: number };

/** Jeden moduł dla jednego pakietu: wyjście (pakiety) i efekty. Rzuca błąd, gdy moduł się nie wykona. */
function execModule(x: Exec, m: Module, ctx: Ctx): Bundle[] {
  const v = ctx.values;
  switch (m.type) {
    case "gemini.text":
    case "gemini.json": {
      const model = str(m, "model") === "pro" ? "pro" : "flash";
      const prompt = str(m, "prompt");
      if (!prompt.trim()) throw new Error("Pole „Prompt” jest wymagane.");
      // Limit zapytań: pierwsze wywołanie AI dla tego rekordu odbija się od limitu (HTTP 429).
      if (ctx.record?.rateLimit && !x.limited.has(ctx.recordId)) {
        x.limited.add(ctx.recordId);
        x.run.ai.push({
          module: m.id,
          record: ctx.recordId,
          model,
          tokens: 0,
          credits: 0,
          ok: false,
        });
        throw new Error("[429] Resource exhausted: przekroczono limit zapytań do modelu. Spróbuj ponownie za chwilę.");
      }

      const res = complete({
        mode: m.type === "gemini.json" ? "json" : "text",
        model,
        temperature: Number(m.params.temperature ?? 1),
        maxTokens: Number(m.params.maxTokens ?? 1024),
        system: fill(str(m, "system"), v),
        prompt: fill(prompt, v),
        rawSystem: str(m, "system"),
        rawPrompt: prompt,
        schema: schemaOf(rows(m, "schema")),
        record: ctx.record,
      });
      x.run.ai.push({
        module: m.id,
        record: ctx.recordId,
        model,
        tokens: res.tokens,
        credits: res.credits,
        ok: true,
      });
      if (m.type === "gemini.json") {
        if (!schemaOf(rows(m, "schema")).length) throw new Error("Schemat odpowiedzi jest pusty: dodaj pola, które model ma zwrócić.");
        return [{ ...(res.json ?? {}) }];
      }
      return [{ text: res.text, tokens: res.tokens }];
    }
    case "tools.parseJson": {
      const raw = fill(str(m, "json"), v).trim();
      let parsed: Value;
      try {
        parsed = JSON.parse(raw) as Value;
      } catch {
        throw new Error(`Nie można przetworzyć JSON-a: tekst nie jest poprawnym JSON-em (zaczyna się od „${raw.slice(0, 12)}”).`);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Oczekiwano obiektu JSON.");
      return [parsed as Bundle];
    }
    case "tools.setVars": {
      const out: Bundle = {};
      for (const r of rows(m, "vars")) {
        if (!r.name?.trim()) continue;
        const text = fill(r.value ?? "", v);
        const c = calc(text);
        out[r.name.trim()] = c ?? fillValue(r.value ?? "", v);
      }
      return [out];
    }
    case "sheets.addRow": {
      const sheet = sheetById(str(m, "sheet"));
      if (!sheet) throw new Error("Wybierz arkusz.");
      const values: Record<string, string> = {};
      for (const h of sheet.headers) values[h] = fill(rows(m, "values").find((r) => r.name === h)?.value ?? "", v);
      if (Object.values(values).every((x) => !x.trim())) throw new Error("Wiersz jest pusty: zmapuj wartości kolumn.");
      x.run.sheets.push({ sheet: sheet.id, values, record: ctx.recordId });
      return [{ row: x.run.sheets.filter((r) => r.sheet === sheet.id).length + 1 }];
    }
    case "sheets.searchRows": {
      const data = SHEET_DATA[str(m, "sheet")];
      if (!data) throw new Error("W tym arkuszu nie ma jeszcze danych.");
      return data.map((r) => ({ ...r }));
    }
    case "gmail.draft":
    case "gmail.send": {
      const to = fill(str(m, "to"), v).trim();
      if (!to) throw new Error("Brak adresu odbiorcy (pole „Do” jest puste).");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error(`Nieprawidłowy adres e-mail: „${to.slice(0, 60)}”.`);
      x.run.mail.push({
        kind: m.type === "gmail.draft" ? "draft" : "sent",
        to,
        subject: fill(str(m, "subject"), v),
        body: fill(str(m, "body"), v),
        record: ctx.recordId,
      });
      return [{ id: `msg-${x.run.mail.length}` }];
    }
    case "slack.message": {
      const text = fill(str(m, "text"), v);
      if (!text.trim()) throw new Error("Pusta wiadomość: uzupełnij pole „Tekst”.");
      x.run.slack.push({
        channel: str(m, "channel") || "#ogolny",
        text,
        record: ctx.recordId,
      });
      return [{ ts: String(x.run.slack.length) }];
    }
    case "crm.addContact": {
      const email = fill(str(m, "email"), v).trim();
      if (!email) throw new Error("Brak adresu e-mail kontaktu.");
      x.run.crm.push({
        email,
        name: fill(str(m, "name"), v),
        tag: fill(str(m, "tag"), v),
        record: ctx.recordId,
      });
      return [{ id: `c-${x.run.crm.length}` }];
    }
    case "flow.router":
      return [{}];
    default:
      return [{}];
  }
}

function aggregate(m: Module, ctxs: Ctx[]): Bundle[] {
  if (m.type === "tools.textAggregator") {
    const sep = str(m, "separator") === "comma" ? ", " : "\n";
    return [
      {
        text: ctxs
          .map((c) => fill(str(m, "row"), c.values))
          .join(sep)
          .slice(0, MAX_TEXT),
      },
    ];
  }
  const groups = new Map<string, Bundle>();
  for (const c of ctxs) {
    const key = fill(str(m, "groupBy"), c.values).trim() || "(wszystko)";
    const g = groups.get(key) ?? { grupa: key };
    for (const r of rows(m, "sums")) {
      if (!r.name?.trim()) continue;
      const n = Number(fill(r.value ?? "", c.values).replace(",", "."));
      g[r.name.trim()] = Number(g[r.name.trim()] ?? 0) + (Number.isFinite(n) ? n : 0);
    }
    groups.set(key, g);
  }
  return [...groups.values()];
}

const isAggregator = (m: Module) => m.type === "tools.textAggregator" || m.type === "tools.tableAggregator";

function runModule(x: Exec, m: Module, ctx: Ctx): Bundle[] | null {
  const input: Bundle = {};
  for (const [k, val] of Object.entries(m.params)) {
    if (typeof val === "string") input[k] = fill(val, ctx.values);
    else if (typeof val === "number" || typeof val === "boolean") input[k] = val;
    else if (Array.isArray(val)) input[k] = val.map((r) => ({ ...r, value: fill(r.value ?? "", ctx.values) }));
  }
  let tries = 0;
  for (;;) {
    tries++;
    x.run.operations++;
    try {
      const out = execModule(x, m, ctx);
      x.run.traces.push({
        module: m.id,
        input,
        output: out,
        record: ctx.recordId,
      });
      return out;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Błąd modułu.";
      x.run.traces.push({
        module: m.id,
        input,
        output: [],
        error: message,
        record: ctx.recordId,
      });
      if (m.onError === "retry" && tries < 3) continue;
      x.run.errors.push({
        module: m.id,
        record: ctx.recordId,
        message,
        handled: m.onError === "retry" ? "none" : m.onError,
      });
      if (m.onError === "ignore") return null;
      if (m.onError === "resume") {
        const fb: Bundle = {};
        for (const r of m.fallback ?? []) if (r.name?.trim()) fb[r.name.trim()] = fillValue(r.value ?? "", ctx.values);
        return [fb];
      }
      throw new StopRecord(message);
    }
  }
}

function countLink(run: Run, l: Link, arrived: number, passed: number): void {
  const st = run.links.find((s) => s.from === l.from && s.to === l.to);
  if (st) {
    st.in += arrived;
    st.passed += passed;
  } else run.links.push({ from: l.from, to: l.to, in: arrived, passed });
}

function visit(x: Exec, m: Module, ctxs: Ctx[]): void {
  if (!ctxs.length) return;
  x.steps += ctxs.length;
  if (x.steps > MAX_STEPS) throw new StopRecord("Za dużo operacji (pętla albo podwójne połączenia?).");
  let outs: Ctx[] = [];
  if (isAggregator(m)) {
    // Agregator zbiera wszystkie pakiety, które do niego dotarły (z modułu źródłowego).
    x.run.operations++;
    const out = aggregate(m, ctxs);
    x.run.traces.push({
      module: m.id,
      input: { pakiety: ctxs.length },
      output: out,
      record: ctxs[0].recordId,
    });
    const base = ctxs[0];
    outs = out.map((b) => ({ ...base, values: { ...base.values, [m.id]: b } }));
  } else {
    for (const c of ctxs) {
      const out = runModule(x, m, c);
      if (!out) continue;
      for (const b of out) outs.push({ ...c, values: { ...c.values, [m.id]: b } });
      if (outs.length > MAX_BUNDLES) throw new StopRecord("Za dużo pakietów (pętla?).");
    }
  }
  const next = x.scenario.links.filter((l: Link) => l.from === m.id).sort((a, b) => a.to - b.to);
  for (const l of next) {
    const target = x.scenario.modules.find((mm) => mm.id === l.to);
    if (!target) continue;
    const passed = outs.filter((c) => filterOk(l.filter, c.values));
    countLink(x.run, l, outs.length, passed.length);
    visit(x, target, passed);
  }
}

/** Przebieg scenariusza: dla formularza osobno każdy rekord, dla harmonogramu jedno uruchomienie. */
export function runScenario(s: Scenario, opts: RunOptions = {}): Run {
  const run = emptyRun();
  const x: Exec = { run, scenario: s, limited: new Set(), steps: 0 };
  const trigger = triggerOf(s);
  if (!trigger) return run;
  const starts: Ctx[] = [];
  if (trigger.type === "forms.watch") {
    for (const rec of opts.records ?? [])
      starts.push({
        values: { [trigger.id]: { ...rec.fields } },
        record: rec,
        recordId: rec.id,
      });
  } else if (trigger.type === "schedule.run") {
    starts.push({
      values: { [trigger.id]: { data: opts.now ?? "2026-12-07 08:00" } },
      record: null,
      recordId: "run",
    });
  }
  for (const start of starts) {
    run.operations++;
    run.traces.push({
      module: trigger.id,
      input: {},
      output: [start.values[trigger.id]],
      record: start.recordId,
    });
    try {
      const next = s.links.filter((l) => l.from === trigger.id).sort((a, b) => a.to - b.to);
      for (const l of next) {
        const target = s.modules.find((m) => m.id === l.to);
        const ok = filterOk(l.filter, start.values);
        countLink(run, l, 1, ok ? 1 : 0);
        if (target && ok) visit(x, target, [start]);
      }
    } catch (e) {
      if (!(e instanceof StopRecord)) throw e;
    }
  }
  return run;
}

/* ------------------------------------------------------------------ porządek i walidacja */

/** Moduły przed danym modułem (na ścieżce od wyzwalacza): to je można mapować. */
export function upstreamOf(s: Scenario, id: number): Module[] {
  const parent = new Map(s.links.map((l) => [l.to, l.from]));
  const out: Module[] = [];
  let cur = parent.get(id);
  const seen = new Set<number>();
  while (cur !== undefined && !seen.has(cur)) {
    seen.add(cur);
    const m = s.modules.find((mm) => mm.id === cur);
    if (m) out.unshift(m);
    cur = parent.get(cur);
  }
  return out;
}

export type Issue = {
  module: number | null;
  message: string;
  level: "error" | "warning";
};

export function validateScenario(s: Scenario): Issue[] {
  const out: Issue[] = [];
  const trigger = triggerOf(s);
  if (!trigger)
    out.push({
      module: null,
      message: "Scenariusz nie ma modułu startowego (wyzwalacza).",
      level: "error",
    });
  const incoming = new Map<number, number>();
  for (const l of s.links) incoming.set(l.to, (incoming.get(l.to) ?? 0) + 1);
  for (const m of s.modules) {
    const def = MODULE_DEFS[m.type];
    if (!def) {
      out.push({ module: m.id, message: "Nieznany moduł.", level: "error" });
      continue;
    }
    if ((incoming.get(m.id) ?? 0) > 1)
      out.push({
        module: m.id,
        message: "Moduł ma więcej niż jedno wejście.",
        level: "error",
      });
    if (!def.trigger && !incoming.get(m.id))
      out.push({
        module: m.id,
        message: "Moduł nie jest połączony z resztą scenariusza.",
        level: "warning",
      });
    const up = new Set(upstreamOf(s, m.id).map((u) => u.id));
    for (const [k, val] of Object.entries(m.params)) {
      const texts = typeof val === "string" ? [val] : Array.isArray(val) ? val.map((r) => r.value ?? "") : [];
      for (const t of texts)
        for (const ref of refsIn(t)) {
          const n = Number(ref.split(".")[0]);
          if (!up.has(n))
            out.push({
              module: m.id,
              message: `Pole „${k}” odwołuje się do {{${ref}}}, a moduł ${n} nie jest przed tym modułem.`,
              level: "error",
            });
        }
    }
    for (const f of def.fields)
      if ("required" in f && f.required && !String(m.params[f.key] ?? "").trim())
        out.push({
          module: m.id,
          message: `Pole „${f.label}” jest wymagane.`,
          level: "error",
        });
    if (isAggregator(m) && !up.has(Number(m.params.source)))
      out.push({
        module: m.id,
        message: "Agregator: wybierz moduł źródłowy, który jest przed nim.",
        level: "error",
      });
  }
  return out;
}
