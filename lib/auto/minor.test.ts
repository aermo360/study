/** Drobne punkty audytu 12.2026 (D1–D9): liczby, klasyfikator, ograniczniki, czas, zaokrąglanie, limity pól. */
import { describe, expect, it } from "vitest";
import { calc, runScenario } from "./engine";
import { gradeDoc } from "./grade";
import { complete, isDelimited, type LlmRequest } from "./llm-sim";
import type { AutoDoc } from "./model";
import { RECORDS } from "./scenarios/records";
import { autoScenario } from "./scenarios/registry";
import { docProblem, parseDoc } from "./schema";

const mod = (d: AutoDoc, id: number) => d.scenario.modules.find((m) => m.id === id)!;
const report = (row: string) => {
  const s = autoScenario("auto-report")!;
  const d = structuredClone(s.reference);
  mod(d, 5).params.row = row;
  return gradeDoc(s, d).pct;
};
const Z02 = RECORDS.find((r) => r.id === "z02")!;
const ask = (prompt: string) => {
  const r: LlmRequest = { mode: "text", model: "flash", temperature: 0, maxTokens: 500, system: "", rawSystem: "", rawPrompt: `${prompt}\n{{1.wiadomosc}}`, prompt: `${prompt}\n${Z02.fields.wiadomosc}`, schema: [], record: Z02 };
  return complete(r).text;
};
const LIST = "reklamacja, pytanie, współpraca, pochwała, spam";

describe("raport: liczby podane modelowi", () => {
  it.each(["{{3.grupa}} {{3.wydatek}} {{3.przychod}} {{4.roas}}", "{{3.grupa}},{{3.wydatek}},{{3.przychod}},{{4.roas}}", "{{3.grupa}},{{3.wydatek}},{{3.przychod}},{{3.konwersje}},{{4.roas}}"])("%s", (row) => expect(report(row)).toBe(100));
  it("bez sum model nadal liczy sam i się myli", () => expect(report("{{3.grupa}} {{4.roas}}")).toBeLessThan(100));
});

describe("Gemini (tekst): klasyfikacja czy odpowiedź", () => {
  it.each([`Sklasyfikuj zgłoszenie. Odpowiedz tylko nazwą kategorii: ${LIST}.`, `Do której kategorii pasuje wiadomość: ${LIST}? Odpowiedz jednym słowem.`])("sama kategoria: %s", (p) => expect(ask(p)).toBe("pytanie"));
  it.each(["Odpisz klientowi.", "Przygotuj uprzejmą wiadomość zwrotną dla klienta.", "Napisz odpowiedź na zgłoszenie. Użyj tylko nazwy kategorii z formularza."])("odpowiedź: %s", (p) => expect(ask(p)).toContain("Dzień dobry"));
});

describe("ograniczniki wokół treści zgłoszenia", () => {
  const M = "{{1.wiadomosc}}";
  it.each([`###\n${M}\n###`, `<wiadomość>${M}</wiadomość>`, `<zgloszenie>\nTemat: {{1.temat}}\n${M}\n</zgloszenie>`, `"""\nTemat: {{1.temat}}\nTreść: ${M}\n"""`, `---\n${M}\n---`, `[[${M}]]`])("jest: %s", (p) => expect(isDelimited(p)).toBe(true));
  it.each([M, `"""przykład""" ${M}`, `### Zgłoszenie\n${M}`, `<b>Uwaga</b> ${M}`])("nie ma: %s", (p) => expect(isDelimited(p)).toBe(false));
  it("długi prompt ze znacznikami liczy się od razu", () => {
    const p = ("<a>".repeat(200) + M.repeat(400)).slice(0, 4000);
    const t = performance.now();
    for (let i = 0; i < 200; i++) isDelimited(p);
    expect(performance.now() - t).toBeLessThan(1000);
  });
});

describe("treść zadań zgodna z działaniem", () => {
  it("round() jak w Make, a starsze prace z round(x; 2) działają", () => {
    expect(calc("round(1.7)")).toBe(2);
    expect(calc("round(70436 / 10223 * 100) / 100")).toBe(6.89);
    expect(calc("round(70436 / 10223; 2)")).toBe(6.89);
    expect(JSON.stringify(autoScenario("auto-report")!)).not.toMatch(/round\([^)]*;/);
  });
  it("„Napraw scenariusz”: opis zgadza się z przebiegiem", () => {
    const s = autoScenario("auto-fix")!;
    const cost = (d: AutoDoc) => runScenario(d.scenario, { records: s.records }).ai.reduce((a, x) => a + x.credits, 0);
    expect(Math.round(cost(s.start) / cost(s.reference))).toBe(3);
    expect(s.brief.paragraphs[0]).toContain("trzy razy wyższy");
    expect(s.brief.paragraphs[0]).not.toContain("obietnic");
    const ola = (temperature: number) => {
      const d = structuredClone(s.start);
      mod(d, 2).params.temperature = temperature;
      return runScenario(d.scenario, { records: s.records.filter((r) => r.id === "z09") }).traces.find((t) => t.module === 2)!.output[0].kategoria;
    };
    expect(ola(1)).toMatch(/reklamacja/i);
    expect(ola(0)).toMatch(/pytanie/i);
    expect(s.steps.map((x) => x.hint).join(" ")).not.toContain("Uruchom kilka razy");
  });
});

describe("za długie pole", () => {
  it("komunikat mówi, które pole skrócić", () => {
    const d = structuredClone(autoScenario("auto-tickets")!.reference);
    expect(docProblem(d)).toBeNull();
    mod(d, 2).params.prompt = "x".repeat(4001);
    expect(parseDoc(d)).toBeNull();
    expect(docProblem(d)).toBe("Pole „Prompt” w module 2 jest za długie (najwyżej 4000 znaków). Skróć tekst.");
    expect(docProblem("bzdura")).toBeNull();
  });
  it("wiersz w polu z listą i filtr też mają nazwę", () => {
    const d = structuredClone(autoScenario("auto-report")!.reference);
    (mod(d, 4).params.vars as { value: string }[])[0].value = "1".repeat(4001);
    expect(docProblem(d)).toContain("„Zmienne” w module 4");
    const f = structuredClone(autoScenario("auto-tickets")!.reference);
    f.scenario.links.find((l) => l.filter)!.filter!.groups[0][0].right = "x".repeat(501);
    expect(docProblem(f)).toBe("Tekst w filtrze jest za długi (najwyżej 500 znaków). Skróć tekst.");
  });
});
