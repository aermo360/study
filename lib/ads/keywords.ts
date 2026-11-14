/**
 * Słowa kluczowe Google Ads: zapis jak w panelu (`słowo` = przybliżone, `"słowo"` = do wyrażenia, `[słowo]` = ścisłe)
 * i dopasowanie słowa do zapytania. Czyste funkcje, bez danych scenariusza (moduł trafia też do przeglądarki).
 *
 * Uproszczenie dydaktyczne: polska odmiana jest przybliżona porównaniem początków wyrazów („pralek” ≈ „pralki”),
 * a dopasowanie przybliżone łapie zapytanie, gdy ma choć jeden wspólny wyraz ze słowem kluczowym albo gdy zapytanie
 * jest z nim „powiązane znaczeniowo” (lista `related` w puli zapytań scenariusza).
 */
import type { MatchType } from "./model";

export type Keyword = { text: string; match: MatchType };

const STOP = new Set(["w", "we", "na", "do", "z", "ze", "i", "oraz", "dla", "od", "po", "o", "u", "a", "czy", "sie", "się", "the", "przy"]);

const FOLD: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };

/** Małe litery, bez polskich znaków i interpunkcji. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (ch) => FOLD[ch] ?? ch)
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

/** Wyrazy znaczące (bez spójników i przyimków). */
export function tokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .filter((t) => t && !STOP.has(t));
}

/**
 * Ten sam wyraz w innej formie: zgodne pierwsze 4 litery (albo cały krótszy wyraz, min. 3 litery) i długość różna
 * najwyżej o 2 (pralek/pralki, hydraulik/hydraulika; ale nie serwis/serwisant ani hydraulik/hydrauliczne).
 */
export function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(4, a.length, b.length);
  return n >= 3 && Math.abs(a.length - b.length) <= 2 && a.slice(0, n) === b.slice(0, n);
}

/** Czy każdy wyraz z `need` występuje w `have` dokładnie (wykluczenia nie obejmują odmian). */
function allExact(need: string[], have: string[]): boolean {
  const pool = [...have];
  for (const w of need) {
    const i = pool.indexOf(w);
    if (i < 0) return false;
    pool.splice(i, 1);
  }
  return true;
}

function inOrderExact(need: string[], have: string[]): boolean {
  if (need.length === 0 || need.length > have.length) return false;
  for (let i = 0; i + need.length <= have.length; i++) if (need.every((w, j) => w === have[i + j])) return true;
  return false;
}

/** Odczyt zapisu z panelu: `[a b]` → ścisłe, `"a b"` → do wyrażenia, reszta → przybliżone. */
export function parseKeyword(raw: string): Keyword | null {
  const t = raw.trim();
  if (!t) return null;
  const exact = /^\[(.+)\]$/.exec(t);
  if (exact) return clean(exact[1], "exact");
  const phrase = /^"(.+)"$/.exec(t) ?? /^„(.+)”$/.exec(t);
  if (phrase) return clean(phrase[1], "phrase");
  return clean(t, "broad");
}

function clean(text: string, match: MatchType): Keyword | null {
  const s = text.replace(/["[\]„”]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  return s ? { text: s, match } : null;
}

export function formatKeyword(k: Keyword): string {
  return k.match === "exact" ? `[${k.text}]` : k.match === "phrase" ? `"${k.text}"` : k.text;
}

/** Lista z pola tekstowego (po jednym w wierszu albo po przecinku), bez pustych i powtórzeń. */
export function parseKeywordList(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of text.split(/\n|,(?![^[]*\])/)) {
    const k = parseKeyword(line);
    if (!k) continue;
    const f = formatKeyword(k);
    if (seen.has(f)) continue;
    seen.add(f);
    out.push(f);
  }
  return out;
}

export const MATCH_LABEL: Record<MatchType, string> = {
  broad: "Dopasowanie przybliżone",
  phrase: "Dopasowanie do wyrażenia",
  exact: "Dopasowanie ścisłe",
};

/** Czy każdy wyraz z `need` ma odpowiednik w `have` (kolejność dowolna). */
function allIn(need: string[], have: string[]): boolean {
  const pool = [...have];
  for (const w of need) {
    const i = pool.findIndex((h) => sameWord(w, h));
    if (i < 0) return false;
    pool.splice(i, 1);
  }
  return true;
}

/** Czy `need` występuje w `have` jako ciąg kolejnych wyrazów w tej samej kolejności. */
function inOrder(need: string[], have: string[]): boolean {
  if (need.length === 0 || need.length > have.length) return false;
  for (let i = 0; i + need.length <= have.length; i++) {
    if (need.every((w, j) => sameWord(w, have[i + j]))) return true;
  }
  return false;
}

/**
 * Czy słowo kluczowe może wyświetlić reklamę na to zapytanie.
 * - ścisłe: te same wyrazy (z odmianą, w dowolnej kolejności), nic więcej;
 * - do wyrażenia: wyrazy słowa w tej kolejności, przed nimi i po nich mogą być inne;
 * - przybliżone: wspólny choć jeden wyraz albo zapytanie powiązane znaczeniowo (`related`).
 */
export function matches(k: Keyword, query: string, related: string[] = []): boolean {
  const kw = tokens(k.text);
  const q = tokens(query);
  if (kw.length === 0) return false;
  if (k.match === "exact") return kw.length === q.length && allIn(kw, q);
  if (k.match === "phrase") return inOrder(kw, q);
  if (kw.some((w) => q.some((h) => sameWord(w, h)))) return true;
  const rel = related.flatMap(tokens);
  return kw.some((w) => rel.some((h) => sameWord(w, h)));
}

/**
 * Czy wykluczające słowo blokuje zapytanie. Jak w Google wykluczenia nie mają dopasowania znaczeniowego ani odmian
 * (`darmo` nie blokuje „darmowa”, `hydraulika` nie blokuje „hydraulik”): przybliżone = wszystkie wyrazy w zapytaniu
 * (dowolna kolejność), do wyrażenia = w tej kolejności, ścisłe = dokładnie to. Wielkość liter i polskie znaki bez znaczenia.
 */
export function excludes(k: Keyword, query: string): boolean {
  const kw = tokens(k.text);
  const q = tokens(query);
  if (kw.length === 0) return false;
  if (k.match === "exact") return kw.length === q.length && allExact(kw, q);
  if (k.match === "phrase") return inOrderExact(kw, q);
  return allExact(kw, q);
}

/** Czy zapytanie jest identyczne ze słowem (ten priorytet Google stosuje przy wyborze słowa kluczowego). */
export function identical(k: Keyword, query: string): boolean {
  const a = tokens(k.text);
  const b = tokens(query);
  return a.length === b.length && allIn(a, b);
}

/** Ile wyrazów słowa kluczowego jest w tekście (nagłówki RSA): 0..1. */
export function coverage(keywordText: string, text: string): number {
  const kw = tokens(keywordText);
  if (kw.length === 0) return 0;
  const have = tokens(text);
  return kw.filter((w) => have.some((h) => sameWord(w, h))).length / kw.length;
}
