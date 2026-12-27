/**
 * Ocena odpowiedzi w testach: czyste funkcje (bez bazy), testy w grade.test.ts.
 * Liczby i czasy wpisuje się różnie („1 234,5 zł”, „$12,345.67”, „1 min 20 s”, „1:20”), więc najpierw je rozpoznajemy.
 */
import { hasKey, type Answers, type Overrides, type Question, type QuestionGrade, type SubmissionGrade, type Verdict } from "./model";

/** „Chrome ”, „chróme!” → „chrome”: małe litery, bez polskich znaków i interpunkcji. */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "l")
    .toLowerCase()
    .replace(/[^a-z0-9/._()-]+/g, " ")
    .replace(/[.,;:!?]+(\s|$)/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Liczba z tekstu: spacje i apostrofy jako separatory tysięcy, przecinek albo kropka jako separator dziesiętny,
 * „12 tys.”, „1,2 mln”, „1.5k”. Waluty i procenty są pomijane. null, gdy nie ma liczby.
 */
export function parseNumber(raw: string): number | null {
  const lower = raw.toLowerCase();
  const mult = /\d\s*(mln|mio|million|m\b)/.test(lower) ? 1e6 : /\d\s*(tys|k\b|thousand)/.test(lower) ? 1e3 : 1;
  let s = lower.replace(/[\s\u00a0\u202f']/g, "");
  const m = s.match(/-?\d[\d.,]*/);
  if (!m) return null;
  s = m[0].replace(/[.,]+$/, "");
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    // Oba separatory: ostatni to dziesiętny.
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    s = s.split(thou).join("").replace(dec, ".");
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? "," : ".";
    const parts = s.split(sep);
    const groups = parts.slice(1);
    // „12,345” i „1.234.567” to tysiące; „12,5”, „0.75” to części dziesiętne.
    const thousands = groups.length > 1 || (groups.length === 1 && groups[0].length === 3 && parts[0] !== "0" && parts[0] !== "-0" && mult === 1);
    s = thousands ? parts.join("") : parts.slice(0, -1).join("") + "." + parts[parts.length - 1];
  }
  const n = Number(s);
  return Number.isFinite(n) ? n * mult : null;
}

/** Czas w sekundach: „1 min 20 s”, „1m 20s”, „1:20”, „00:01:20”, „80 s”, „2,5 min”, „1 h 5 min”. Sama liczba = sekundy. */
export function parseDuration(raw: string): number | null {
  const s = raw.toLowerCase().replace(/\u00a0/g, " ").trim();
  if (!s) return null;
  const colon = s.match(/(\d+):(\d{1,2})(?::(\d{1,2}))?/);
  if (colon) {
    const [a, b, c] = [colon[1], colon[2], colon[3]].map((x) => (x === undefined ? undefined : Number(x)));
    return c === undefined ? a! * 60 + b! : a! * 3600 + b! * 60 + c;
  }
  // 1'20" i 1′20″ to zapis minut i sekund.
  const text = s.replace(/(\d)\s*(?:''|["″”])/g, "$1 s ").replace(/(\d)\s*['′’]/g, "$1 min ");
  // Po jednostce tylko litery (nie \w): w „1min20s” liczba 20 należy już do sekund.
  const unitRe = /(\d+(?:[.,]\d+)?)\s*(godz|h|min|m|sek|sec|s)\p{L}*\.?/gu;
  let total = 0;
  let found = false;
  let end = 0;
  let last = "";
  for (const m of text.matchAll(unitRe)) {
    found = true;
    end = m.index + m[0].length;
    last = m[2];
    const v = Number(m[1].replace(",", "."));
    const u = m[2];
    total += u === "h" || u === "godz" ? v * 3600 : u === "min" || u === "m" ? v * 60 : v;
  }
  if (found) {
    // „1 min 20” i „1 h 5”: liczba bez jednostki to następna, mniejsza jednostka.
    const rest = /^[\s,i]*(\d{1,2})\s*$/.exec(text.slice(end));
    if (rest && last !== "s" && last !== "sek" && last !== "sec") total += Number(rest[1]) * (last === "h" || last === "godz" ? 60 : 1);
    return Math.round(total * 100) / 100;
  }
  return parseNumber(s);
}

/** „80” → „1 min 20 s”. */
export function formatDuration(sec: number): string {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : "", r || (!h && !m) ? `${r} s` : ""].filter(Boolean).join(" ");
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 }).format(n);
}

/** Wariant pasuje, gdy odpowiedź jest taka sama albo zawiera go jako całe słowa („google chrome” pasuje do „chrome”). */
export function matchesVariant(answer: string, variant: string): boolean {
  const a = normalize(answer);
  const v = normalize(variant);
  if (!a || !v) return false;
  if (a === v) return true;
  // „nie chrome” i „bez chrome” to nie „chrome”. Przeczenie w samym kluczu („nie ustawiono”) jest dozwolone.
  const at = ` ${a} `.indexOf(` ${v} `);
  if (at >= 0) return !/(^| )(nie|bez|not|no)( to| jest)?$/.test(` ${a}`.slice(0, at + 0).trimEnd());
  // „google/organic” i „google / organic” to ta sama odpowiedź.
  const tight = (s: string) => s.replace(/\s*\/\s*/g, "/");
  return v.includes("/") && ` ${tight(a)} `.includes(` ${tight(v)} `);
}

/** Warianty jednej odpowiedzi w linii klucza rozdziela „|”. Ukośnik należy do odpowiedzi („google / organic”). */
export function variants(line: string): string[] {
  return line
    .split("|")
    .map((v) => v.trim())
    .filter(Boolean);
}

const inRange = (n: number, min: number | null, max: number | null) => (min === null || n >= min) && (max === null || n <= max);

function asList(a: string | string[] | undefined): string[] {
  if (Array.isArray(a)) return a.map((x) => x.trim()).filter(Boolean);
  return (a ?? "")
    .split(/[\n;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function asText(a: string | string[] | undefined): string {
  return (Array.isArray(a) ? a.join(", ") : (a ?? "")).trim();
}

export function isEmptyAnswer(a: string | string[] | undefined): boolean {
  return Array.isArray(a) ? a.every((x) => !x.trim()) : !(a ?? "").trim();
}

/** Udział 0–1 według klucza; null, gdy pytanie nie ma klucza albo jest otwarte. */
export function autoShare(q: Question, a: string | string[] | undefined): number | null {
  if (!hasKey(q)) return null;
  if (isEmptyAnswer(a)) return 0;
  switch (q.kind) {
    case "number": {
      const n = parseNumber(asText(a));
      return n !== null && inRange(n, q.key.min, q.key.max) ? 1 : 0;
    }
    case "duration": {
      const n = parseDuration(asText(a));
      return n !== null && inRange(n, q.key.min, q.key.max) ? 1 : 0;
    }
    case "text":
      return q.key.accept.some((v) => matchesVariant(asText(a), v)) ? 1 : 0;
    case "list": {
      const groups = q.key.items.filter((g) => g.some((v) => v.trim()));
      const need = Math.min(q.count, groups.length);
      if (!need) return null;
      const used = new Set<number>();
      let hits = 0;
      for (const entry of asList(a).slice(0, q.count)) {
        const gi = groups.findIndex((g, i) => !used.has(i) && g.some((v) => matchesVariant(entry, v)));
        if (gi >= 0) {
          used.add(gi);
          hits += 1;
        }
      }
      return Math.min(1, hits / need);
    }
    case "open":
      return null;
  }
}

export function gradeQuestion(q: Question, a: string | string[] | undefined, override?: number): QuestionGrade {
  const manual = override !== undefined && override !== null && Number.isFinite(override);
  const share = manual ? Math.max(0, Math.min(1, override!)) : autoShare(q, a);
  let verdict: Verdict;
  if (share === null) verdict = isEmptyAnswer(a) ? "empty" : "pending";
  else if (!manual && isEmptyAnswer(a)) verdict = "empty";
  else verdict = share >= 0.999 ? "ok" : share > 0 ? "partial" : "wrong";
  return { id: q.id, verdict, share, earned: share === null ? 0 : share * q.points, max: q.points, manual };
}

export function gradeSubmission(questions: Question[], answers: Answers, overrides: Overrides = {}): SubmissionGrade {
  const items = questions.map((q) => gradeQuestion(q, answers[q.id], overrides[q.id]));
  // Puste pytanie otwarte bez klucza też jest „ocenione” na 0, żeby nie wisiało jako do sprawdzenia.
  const graded = items.filter((i) => i.share !== null || i.verdict === "empty");
  const earned = items.reduce((s, i) => s + i.earned, 0);
  const max = graded.reduce((s, i) => s + i.max, 0);
  const total = items.reduce((s, i) => s + i.max, 0);
  return { items, earned, max, total, pending: items.filter((i) => i.verdict === "pending").length, pct: max > 0 ? Math.round((earned / max) * 1000) / 10 : null };
}

/** Wpisy do statystyk: jedna odpowiedź tekstowa → jeden wpis, lista → każda pozycja osobno. */
export function answerEntries(q: Question, a: string | string[] | undefined): string[] {
  if (isEmptyAnswer(a)) return [];
  return q.kind === "list" ? asList(a) : [asText(a)];
}

export type AnswerBucket = { label: string; count: number; accepted: boolean };

/** Najczęstsze odpowiedzi (po normalizacji) z informacją, czy klucz już je przyjmuje. */
export function answerBuckets(q: Question, all: (string | string[] | undefined)[], limit = 10): AnswerBucket[] {
  const map = new Map<string, { label: string; count: number }>();
  for (const a of all) {
    for (const e of answerEntries(q, a)) {
      const k = q.kind === "number" || q.kind === "duration" ? e.trim() : normalize(e);
      if (!k) continue;
      const cur = map.get(k);
      if (cur) cur.count += 1;
      else map.set(k, { label: e.trim().slice(0, 80), count: 1 });
    }
  }
  return [...map.values()]
    .sort((x, y) => y.count - x.count || x.label.localeCompare(y.label, "pl"))
    .slice(0, limit)
    .map((b) => ({ ...b, accepted: entryAccepted(q, b.label) }));
}

function entryAccepted(q: Question, entry: string): boolean {
  if (q.kind === "text") return q.key.accept.some((v) => matchesVariant(entry, v));
  if (q.kind === "list") return q.key.items.some((g) => g.some((v) => matchesVariant(entry, v)));
  if (q.kind === "number") {
    const n = parseNumber(entry);
    return n !== null && hasKey(q) && inRange(n, q.key.min, q.key.max);
  }
  if (q.kind === "duration") {
    const n = parseDuration(entry);
    return n !== null && hasKey(q) && inRange(n, q.key.min, q.key.max);
  }
  return false;
}

export type NumericSummary = { n: number; min: number; median: number; max: number; values: number[] };

/** Liczby z odpowiedzi (sekundy dla czasu): pomagają ustawić zakres klucza. */
export function numericSummary(q: Question, all: (string | string[] | undefined)[]): NumericSummary | null {
  if (q.kind !== "number" && q.kind !== "duration") return null;
  const values = all
    .map((a) => (isEmptyAnswer(a) ? null : q.kind === "duration" ? parseDuration(asText(a)) : parseNumber(asText(a))))
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  if (!values.length) return null;
  const mid = Math.floor(values.length / 2);
  const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  return { n: values.length, min: values[0], median, max: values[values.length - 1], values };
}

/** Tekst klucza do pokazania (panel, wyniki ucznia). */
export function keyLabel(q: Question): string {
  if (!hasKey(q)) return q.kind === "open" ? "ocena prowadzącego" : "klucz nieustawiony";
  const fmt = q.kind === "duration" ? formatDuration : formatNumber;
  switch (q.kind) {
    case "number":
    case "duration": {
      const { min, max } = q.key;
      if (min !== null && max !== null) return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
      return min !== null ? `co najmniej ${fmt(min)}` : `najwyżej ${fmt(max!)}`;
    }
    case "text":
      return q.key.accept.filter(Boolean).join(" lub ");
    case "list":
      return q.key.items
        .filter((g) => g.some(Boolean))
        .map((g) => g.filter(Boolean).join(" lub "))
        .join("; ");
    case "open":
      return "ocena prowadzącego";
  }
}

/** Punkty za pytanie z formularza: puste albo nieczytelne pole to 1, wpisane 0 zostaje zerem. */
export function parsePoints(raw: string): number {
  const n = Number(raw.trim().replace(",", "."));
  return raw.trim() && Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : 1;
}
