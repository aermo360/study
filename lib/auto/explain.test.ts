/** Każdy komunikat silnika ma wyjaśnienie po ludzku (nowy błąd bez wyjaśnienia = czerwony test). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { explainError, hasExplanation } from "./explain";

const SRC = readFileSync("lib/auto/engine.ts", "utf8");

function messages(): string[] {
  const out: string[] = [];
  const re = /(?:new (?:Error|StopRecord)\(|message: )(["`])((?:\\.|(?!\1)[^\\])*)\1/g;
  for (const m of SRC.matchAll(re)) {
    const text = m[2].replace(/\$\{[^}]*\}/g, "X");
    if (text === "nawias" || text === "liczba" || text === "X") continue;
    out.push(text);
  }
  return out;
}

describe("wyjaśnienia błędów", () => {
  it("silnik ma komunikaty do sprawdzenia", () => {
    expect(messages().length).toBeGreaterThan(15);
  });
  it("każdy komunikat silnika ma wyjaśnienie", () => {
    expect(messages().filter((m) => !hasExplanation(m))).toEqual([]);
  });
  it("odwołanie do modułu za bieżącym: nazwa pola i numer modułu w wyjaśnieniu", () => {
    const e = explainError("Pole „prompt” odwołuje się do {{7.text}}, a moduł 7 nie jest przed tym modułem.");
    expect(e.title).toContain("7");
    expect(e.what).toContain("prompt");
  });
});
