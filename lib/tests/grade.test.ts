import { describe, expect, it } from "vitest";
import { answerBuckets, autoShare, formatDuration, gradeSubmission, keyLabel, matchesVariant, parsePoints, normalize, numericSummary, parseDuration, parseNumber, variants } from "./grade";
import { hasKey, questionsSchema, type Question } from "./model";
import { TEST_TEMPLATES, ga4DemoQuestions } from "./templates";

const base = { count: 1, points: 1, note: "", hint: null };
const key = (k: Partial<Question["key"]>) => ({ min: null, max: null, accept: [], items: [], ...k });

describe("rozpoznawanie odpowiedzi", () => {
  it("liczby w różnych zapisach", () => {
    expect(parseNumber("1 234")).toBe(1234);
    expect(parseNumber("1\u00a0234,5 zł")).toBe(1234.5);
    expect(parseNumber("$12,345.67")).toBe(12345.67);
    expect(parseNumber("12.345,67 USD")).toBe(12345.67);
    expect(parseNumber("12,345")).toBe(12345);
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("0,75")).toBe(0.75);
    expect(parseNumber("45%")).toBe(45);
    expect(parseNumber("ok. 12 tys.")).toBe(12000);
    expect(parseNumber("1,2 mln")).toBe(1200000);
    expect(parseNumber("1.5k")).toBe(1500);
    expect(parseNumber("1.234.567")).toBe(1234567);
    expect(parseNumber("około 87.")).toBe(87);
    expect(parseNumber("brak")).toBeNull();
  });

  it("czas w różnych zapisach (sekundy)", () => {
    expect(parseDuration("1 min 20 s")).toBe(80);
    expect(parseDuration("1m 20s")).toBe(80);
    expect(parseDuration("1:20")).toBe(80);
    expect(parseDuration("00:01:20")).toBe(80);
    expect(parseDuration("80 s")).toBe(80);
    expect(parseDuration("2,5 min")).toBe(150);
    expect(parseDuration("1 h 5 min")).toBe(3900);
    expect(parseDuration("45 sek.")).toBe(45);
    expect(parseDuration("80")).toBe(80);
    expect(formatDuration(80)).toBe("1 min 20 s");
    expect(formatDuration(45)).toBe("45 s");
  });

  it("tekst bez wielkości liter, polskich znaków i z dopiskami", () => {
    expect(normalize("  Chróme! ")).toBe("chrome");
    expect(matchesVariant("Google Chrome", "chrome")).toBe(true);
    expect(matchesVariant("chromebook", "chrome")).toBe(false);
    for (const no of ["nie chrome", "To nie jest Chrome", "bez chrome", "not chrome"]) expect(matchesVariant(no, "chrome"), no).toBe(false);
    for (const yes of ["Nie wiem, chyba Chrome", "to chrome", "Google Chrome, nie Safari"]) expect(matchesVariant(yes, "chrome"), yes).toBe(true);
    expect(matchesVariant("nie ustawiono", "nie ustawiono")).toBe(true);
    expect(matchesVariant("tu nie ustawiono", "nie ustawiono")).toBe(true);
  });

  it("wpisane 0 punktów zostaje zerem", () => {
    expect([parsePoints("0"), parsePoints("0,5"), parsePoints(""), parsePoints("abc"), parsePoints("99")]).toEqual([0, 0.5, 1, 1, 10]);
    expect(matchesVariant("Łódź", "lodz")).toBe(true);
    expect(matchesVariant("(none)", "(none)")).toBe(true);
    expect(matchesVariant("page_view", "page_view")).toBe(true);
  });
});

describe("ocena", () => {
  const num: Question = { ...base, id: "a", text: "?", kind: "number", key: key({ min: 100, max: 120 }) };
  const dur: Question = { ...base, id: "b", text: "?", kind: "duration", key: key({ min: 60, max: 90 }) };
  const txt: Question = { ...base, id: "c", text: "?", kind: "text", key: key({ accept: ["desktop", "komputer"] }) };
  const list: Question = { ...base, id: "d", text: "?", kind: "list", count: 3, key: key({ items: [["page_view"], ["user_engagement"], ["session_start"], ["scroll"]] }) };
  const open: Question = { ...base, id: "e", text: "?", kind: "open", key: key({}) };
  const nokey: Question = { ...base, id: "f", text: "?", kind: "text", key: key({}) };

  it("zakresy liczb i czasu", () => {
    expect(autoShare(num, "110")).toBe(1);
    expect(autoShare(num, "1 200")).toBe(0);
    expect(autoShare(dur, "1 min 10 s")).toBe(1);
    expect(autoShare(dur, "2 min")).toBe(0);
    expect(autoShare({ ...num, key: key({ min: 50 }) }, "1000")).toBe(1);
  });

  it("lista: częściowe punkty, każda pozycja liczy się raz, nadmiarowe pola ignorowane", () => {
    expect(autoShare(list, ["page_view", "scroll", "session_start"])).toBe(1);
    expect(autoShare(list, ["page_view", "page_view", "purchase"])).toBeCloseTo(1 / 3);
    expect(autoShare(list, ["Page View", "", ""])).toBe(0);
    expect(autoShare(list, "page_view; user_engagement")).toBeCloseTo(2 / 3);
  });

  it("bez klucza i pytania otwarte czekają na ocenę, ręczna ocena wygrywa", () => {
    const g = gradeSubmission([num, txt, open, nokey], { a: "110", c: "Desktop", e: "25–34, mężczyźni", f: "coś" });
    expect(g.items.map((i) => i.verdict)).toEqual(["ok", "ok", "pending", "pending"]);
    expect(g.pending).toBe(2);
    expect(g.max).toBe(2);
    expect(g.pct).toBe(100);
    const h = gradeSubmission([num, txt, open], { a: "5", c: "mobile", e: "x" }, { e: 0.5, a: 1 });
    expect(h.items.map((i) => i.verdict)).toEqual(["ok", "wrong", "partial"]);
    expect(h.earned).toBe(1.5);
    expect(h.max).toBe(3);
  });

  it("puste odpowiedzi to 0 punktów, także w pytaniu otwartym", () => {
    const g = gradeSubmission([num, open], {});
    expect(g.items.map((i) => i.verdict)).toEqual(["empty", "empty"]);
    expect(g.pending).toBe(0);
    expect(g.max).toBe(2);
  });

  it("statystyki odpowiedzi do ustawiania klucza", () => {
    const b = answerBuckets(txt, ["Desktop", "desktop ", "Mobile", undefined, ""]);
    expect(b).toEqual([
      { label: "Desktop", count: 2, accepted: true },
      { label: "Mobile", count: 1, accepted: false },
    ]);
    const lb = answerBuckets(list, [["page_view", "scroll"], ["Page_View"]]);
    expect(lb[0]).toMatchObject({ count: 2, accepted: true });
    const s = numericSummary(dur, ["1:00", "2 min", "90 s", "x"]);
    expect(s).toMatchObject({ n: 3, min: 60, median: 90, max: 120 });
    expect(keyLabel(dur)).toBe("1 min – 1 min 30 s");
    expect(keyLabel(num)).toBe("100 – 120");
    expect(keyLabel(open)).toBe("ocena prowadzącego");
  });
});

describe("szablon GA4", () => {
  it("22 pytania bez powtórek i bez pytania o słowo kluczowe, każde z podpowiedzią, zgodne ze schematem", () => {
    const qs = ga4DemoQuestions();
    expect(qs).toHaveLength(22);
    expect(questionsSchema.safeParse(qs).success).toBe(true);
    expect(new Set(qs.map((q) => q.id)).size).toBe(22);
    expect(new Set(qs.map((q) => q.text)).size).toBe(22);
    expect(qs.some((q) => /słow\w* kluczow/i.test(q.text))).toBe(false);
    expect(qs.every((q) => q.hint && q.hint.path.length > 0 && q.hint.tip.length > 20)).toBe(true);
    expect(qs.filter(hasKey).map((q) => q.id)).toEqual(["ga-21"]);
    expect(TEST_TEMPLATES[0].questions()).toHaveLength(22);
  });
});

describe("statystyki testu", () => {
  it("średnia, pytania bez klucza, udział poprawnych i ocena ręczna", async () => {
    const { testStats } = await import("./stats");
    const qs: Question[] = [
      { ...base, id: "a", text: "A", kind: "number", key: key({ min: 10, max: 20 }) },
      { ...base, id: "b", text: "B", kind: "text", key: key({}) },
      { ...base, id: "c", text: "C", kind: "open", key: key({}) },
    ];
    const at = new Date("2026-12-20T10:00:00Z");
    const s = testStats(qs, [
      { id: 1, name: "Ola", answers: { a: "15", b: "x", c: "opis" }, overrides: { c: 1 }, hintsUsed: ["a"], createdAt: at },
      { id: 2, name: "Jan", answers: { a: "50" }, overrides: {}, hintsUsed: [], createdAt: at },
    ]);
    expect(s.noKey).toBe(1); // b; pytanie otwarte nie potrzebuje klucza
    expect(s.pending).toBe(1); // b u Oli czeka na ocenę
    expect(s.questions[0].correct).toBe(0.5);
    expect(s.questions[0].hints).toBe(1);
    expect(s.submissions[0].grade.earned).toBe(2); // a z klucza + c ręcznie
    expect(s.avgPct).not.toBeNull();
  });
});

describe("audyt 12.2026: ukośnik i czasy", () => {
  it("ukośnik jest częścią odpowiedzi, warianty rozdziela |", () => {
    expect(variants("google / organic")).toEqual(["google / organic"]);
    expect(variants("United States | USA|Stany Zjednoczone")).toEqual(["United States", "USA", "Stany Zjednoczone"]);
    expect(matchesVariant("google/organic", "google / organic")).toBe(true);
    expect(matchesVariant("Google / Organic", "google/organic")).toBe(true);
    expect(matchesVariant("bing / organic", "google / organic")).toBe(false);
    expect(matchesVariant("google", "google / organic")).toBe(false);
  });

  it.each([["1min20s", 80], ["1m20s", 80], ["1h5min", 3900], ["1'20\"", 80], ["1′20″", 80], ["1 min 20", 80], ["1 h 5", 3900], ["1 minuta 20 sekund", 80], ["1 min. 20 s.", 80], ["2,5 min", 150], ["45s", 45], ["1min 20sek", 80], ["80", 80]])("czas %s = %d s", (raw, sec) => {
    expect(parseDuration(raw)).toBe(sec);
  });
});
