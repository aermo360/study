/**
 * Przekład Menedżera tagów (UA, RU): każdy tekst z t("…") (useGt, tr(lang) w scenariuszach) i gtx(x, "…")
 * ma przekład z tymi samymi zmiennymi {x}, a słownik nie ma martwych wpisów. Nowy przycisk bez przekładu = czerwony test.
 * Strony sklepów (Szprycha, Lumi) zostają po polsku: ich teksty są częścią reguł i oceny.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GTM_DICT, gtx } from "./index";
import { gtmDynamicKeys } from "./keys";

const ROOTS = ["components/gtm", "components/sim", "lib/gtm", "app/gra/gtm-actions.ts", "app/symulator/gtm-actions.ts"];
const SKIP = /\.test\.tsx?$|\/lib\/gtm\/i18n\/(uk|ru)\.ts$|\/components\/gtm\/panel\//;

function files(p: string): string[] {
  if (!statSync(p).isDirectory()) return /\.tsx?$/.test(p) && !SKIP.test(p) ? [p] : [];
  return readdirSync(p).flatMap((f) => files(join(p, f)));
}

const STR = String.raw`(["'\`])((?:\\.|(?!\1)[^\\])*)\1`;
const unescape = (s: string) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");

/** Literały z t("…") i gtx(x, "…"). */
export function collectGtmKeys(src: string): string[] {
  const out: string[] = [];
  const re = new RegExp(String.raw`\b(?:t\(\s*|gtx\([^,()]+,\s*)` + STR, "g");
  for (const m of src.matchAll(re)) {
    if (m[1] === "`" && m[2].includes("${")) continue;
    out.push(unescape(m[2]));
  }
  return out;
}

export function allGtmKeys(): Set<string> {
  return new Set([...ROOTS.flatMap((r) => files(r)).flatMap((f) => collectGtmKeys(readFileSync(f, "utf8"))), ...gtmDynamicKeys()]);
}

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("przekład Menedżera tagów", () => {
  const keys = allGtmKeys();

  it("zbieranie kluczy widzi t() i gtx()", () => {
    expect(collectGtmKeys(`t("Zapisz"); gtx(s.lang, "Ma {n} tagów", { n }); t(\`a\${x}\`); t(label)`)).toEqual(["Zapisz", "Ma {n} tagów"]);
    expect(gtx("uk", "nieznany tekst {x}", { x: 1 })).toBe("nieznany tekst 1");
  });

  it("żaden literał t() nie składa tekstu z ${…}", () => {
    const bad = ROOTS.flatMap((r) => files(r)).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/\bt\(\s*`[^`]*\$\{/g)].map(() => f));
    expect(bad).toEqual([]);
  });

  for (const lang of ["uk", "ru"] as const) {
    const dict = GTM_DICT[lang];
    it(`${lang}: każdy tekst ma przekład`, () => {
      expect([...keys].filter((k) => !(k in dict))).toEqual([]);
    });
    it(`${lang}: przekłady mają te same zmienne {x}`, () => {
      expect(Object.entries(dict).filter(([pl, t]) => vars(pl) !== vars(t)).map(([pl]) => pl)).toEqual([]);
    });
    it(`${lang}: słownik nie ma martwych wpisów`, () => {
      expect(Object.keys(dict).filter((k) => !keys.has(k))).toEqual([]);
    });
  }
});
