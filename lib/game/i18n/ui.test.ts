/**
 * Interfejs gry: każdy tekst przekazany do `t("…")` / `tr(lang, "…")` ma przekład UA i RU
 * z tymi samymi zmiennymi `{x}`. Teksty zbiera się ze źródeł, więc nowy przycisk bez przekładu = czerwony test.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dynamicKeys } from "./dynamic";
import { dictionary } from "./ui";

const ROOTS = ["components/game", "app/gra", "app/api/gra", "lib/game"];
const SKIP = /\.test\.tsx?$|\/i18n\/ui-(uk|ru)\.ts$|\/seo\/|\/tasks\/|\/adventure\/regions\//;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) && !SKIP.test(p) ? [p] : [];
  });
}

/** Literały z `t("…")`, `t('…')`, ``t(`…`)`` (bez `${}`) i `tr(x, "…")`. */
export function collectKeys(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/\b(?:t\(|tr\([^,()]+,\s*)(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    if (m[1] === "`" && m[2].includes("${")) continue;
    out.push(m[2].replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n"));
  }
  return out;
}

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("przekład interfejsu gry", () => {
  const keys = new Set([...ROOTS.flatMap((r) => files(r)).flatMap((f) => collectKeys(readFileSync(f, "utf8"))), ...dynamicKeys()]);

  for (const lang of ["uk", "ru"] as const) {
    const dict = dictionary(lang);
    it(`${lang}: każdy tekst interfejsu ma przekład`, () => {
      const missing = [...keys].filter((k) => !(k in dict));
      expect(missing).toEqual([]);
    });
    it(`${lang}: przekłady mają te same zmienne {x}`, () => {
      const bad = Object.entries(dict).filter(([pl, t]) => vars(pl) !== vars(t)).map(([pl]) => pl);
      expect(bad).toEqual([]);
    });
    it(`${lang}: słownik nie ma martwych wpisów`, () => {
      const dead = Object.keys(dict).filter((k) => !keys.has(k));
      expect(dead).toEqual([]);
    });
  }
});
