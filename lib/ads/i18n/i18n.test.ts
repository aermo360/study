/**
 * Przekład symulatora i „Wojny agencji” (UA, RU): każdy tekst przekazany do t("…") (useTx), tx(lang, "…") albo
 * plural(…, "a", "b", "c") ma przekład w słowniku z tymi samymi zmiennymi {x}, słownik nie ma martwych wpisów,
 * a każdy klucz jest tylko w jednym pliku obszaru. Nowy przycisk bez przekładu = czerwony test.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BY_AREA, DICT } from "./dict";
import { adsDynamicKeys } from "./keys";
import { plural, pluralForm, tx } from "./index";

const ROOTS = ["components/ads", "components/agency", "lib/ads", "lib/agency", "app/gra/agency-actions.ts", "app/api/gra/[code]/agencje"];
const SKIP = /\.test\.tsx?$|\/lib\/ads\/i18n\/(?!keys|index\.ts)/;

function files(p: string): string[] {
  if (!statSync(p).isDirectory()) return /\.tsx?$/.test(p) && !SKIP.test(p) ? [p] : [];
  return readdirSync(p).flatMap((f) => files(join(p, f)));
}

const STR = String.raw`(["'\`])((?:\\.|(?!\1)[^\\])*)\1`;
const unescape = (s: string) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");

/** Literały z t("…"), tx(x, "…") i trzy formy z plural(…, "a", "b", "c") / fmt.plural(n, "a", "b", "c"). */
export function collectKeys(src: string): string[] {
  const out: string[] = [];
  const simple = new RegExp(String.raw`\b(?:t\(\s*|tx\([^,()]+,\s*)` + STR, "g");
  for (const m of src.matchAll(simple)) {
    if (m[1] === "`" && m[2].includes("${")) continue;
    out.push(unescape(m[2]));
  }
  // plural(lang, n, "a", "b", "c") albo fmt.plural(n, "a", "b", "c"); stary polski plural(n, "a", …) się nie liczy.
  const three = STR + String.raw`\s*,\s*` + STR.replace(/\\1/g, "\\3") + String.raw`\s*,\s*` + STR.replace(/\\1/g, "\\5");
  const arg = String.raw`[^,()"'\`]+`;
  const forms = new RegExp(String.raw`(?:\bplural\(\s*${arg},\s*${arg},|\.plural\(\s*${arg},)\s*` + three, "g");
  for (const m of src.matchAll(forms)) out.push(unescape(m[2]), unescape(m[4]), unescape(m[6]));
  return out;
}

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("przekład symulatora i gry agencji", () => {
  const keys = new Set([...ROOTS.flatMap((r) => files(r)).flatMap((f) => collectKeys(readFileSync(f, "utf8"))), ...adsDynamicKeys()]);

  it("zbieranie kluczy widzi t(), tx() i plural()", () => {
    expect(collectKeys(`t("Zapisz"); tx(lang, "Ma {n} zł", { n }); plural(lang, n, "{n} miejsce", "{n} miejsca", "{n} miejsc"); fmt.plural(k, 'a', 'b', 'c'); plural(n, "stary", "x", "y")`)).toEqual([
      "Zapisz",
      "Ma {n} zł",
      "{n} miejsce",
      "{n} miejsca",
      "{n} miejsc",
      "a",
      "b",
      "c",
    ]);
  });

  it("liczebniki: polski, ukraiński i rosyjski", () => {
    expect([1, 2, 5, 12, 22, 25, 101].map((n) => pluralForm("pl", n))).toEqual(["one", "few", "many", "many", "few", "many", "many"]);
    expect([1, 2, 5, 11, 21, 22, 25].map((n) => pluralForm("uk", n))).toEqual(["one", "few", "many", "many", "one", "few", "many"]);
    expect(plural("pl", 3, "{n} miejsce", "{n} miejsca", "{n} miejsc")).toBe("3 miejsca");
    expect(tx("uk", "nieznany tekst {x}", { x: 1 })).toBe("nieznany tekst 1");
  });

  for (const lang of ["uk", "ru"] as const) {
    const dict = DICT[lang];
    it(`${lang}: każdy tekst ma przekład`, () => {
      expect([...keys].filter((k) => !(k in dict))).toEqual([]);
    });
    it(`${lang}: przekłady mają te same zmienne {x}`, () => {
      expect(Object.entries(dict).filter(([pl, t]) => vars(pl) !== vars(t)).map(([pl]) => pl)).toEqual([]);
    });
    it(`${lang}: słownik nie ma martwych wpisów`, () => {
      expect(Object.keys(dict).filter((k) => !keys.has(k))).toEqual([]);
    });
    it(`${lang}: każdy klucz tylko w jednym obszarze`, () => {
      const seen = new Map<string, string>();
      const dup: string[] = [];
      for (const [area, d] of Object.entries(BY_AREA)) {
        for (const k of Object.keys(lang === "uk" ? d.UK : d.RU)) {
          if (seen.has(k)) dup.push(`${k} (${seen.get(k)} i ${area})`);
          else seen.set(k, area);
        }
      }
      expect(dup).toEqual([]);
    });
  }
});
