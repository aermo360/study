import { describe, expect, it } from "vitest";
import { CARDS, CARD_KINDS, cooldownLeft, drawCard, earnsCard } from "./cards";
import { accepts, judge, normalize } from "./judge";
import { conceptMastery, nextTaskId, pickRematch, rematchDue, rematchDueAfter, worldProgress, type AnswerLite } from "./progress";
import { extractTargets, publicTask, shuffled } from "./public";
import { attemptFactor, computePoints, currentStreak, isClean, longestStreak, streakMultiplier } from "./scoring";
import { classInsights, computeAwards, computeStandings, type SessionAnswer } from "./standings";
import type { QuizTask, Task } from "./types";

const t0 = new Date("2026-11-10T10:00:00Z");
const at = (min: number) => new Date(t0.getTime() + min * 60_000);

function quiz(id: string, world: Task["world"], extra: Partial<QuizTask> = {}): QuizTask {
  return {
    id,
    world,
    type: "quiz",
    difficulty: 1,
    minutes: 1,
    prompt: `pytanie ${id}`,
    concepts: ["c-" + id],
    explain: "bo tak",
    slide: { deck: "html-cw-1", index: 1 },
    options: ["a", "b"],
    answer: 1,
    whyWrong: { 0: "nie a" },
    ...extra,
  };
}

function ans(taskId: string, over: Partial<AnswerLite> = {}): AnswerLite {
  return {
    taskId,
    status: "solved",
    isRematch: false,
    attempts: 1,
    hintsUsed: 0,
    solutionShown: false,
    score: null,
    dueAfter: null,
    skippedAt: null,
    finishedAt: at(1),
    createdAt: at(0),
    ...over,
  };
}

describe("scoring", () => {
  const q = { type: "quiz", difficulty: 1 } as const;
  const base = { correct: true, attempts: 1, hintsUsed: 0, solutionShown: false, isRematch: false, streak: 1, boost: false };

  it("daje pełne punkty za pierwszą próbę i zero za błąd w zadaniu jednokrotnym", () => {
    expect(computePoints(q, base)).toBe(100);
    expect(computePoints(q, { ...base, correct: false, streak: 0 })).toBe(0);
  });

  it("odejmuje 30% za każdą błędną próbę w zadaniach zamkniętych, minimum 30%", () => {
    const m = { type: "match" } as const;
    expect(attemptFactor(m, { ...base, attempts: 2 })).toBeCloseTo(0.7);
    expect(attemptFactor(m, { ...base, attempts: 9 })).toBeCloseTo(0.3);
  });

  it("w zadaniach z kodem odejmuje 10% za nieudane sprawdzenie (min. 50%) i liczy podpowiedzi", () => {
    const c = { type: "code" } as const;
    expect(attemptFactor(c, { ...base, attempts: 3 })).toBeCloseTo(0.8);
    expect(attemptFactor(c, { ...base, attempts: 20 })).toBeCloseTo(0.5);
    expect(attemptFactor(c, { ...base, hintsUsed: 1 })).toBeCloseTo(0.75);
    expect(attemptFactor(c, { ...base, hintsUsed: 2 })).toBeCloseTo(0.5);
    expect(attemptFactor(c, { ...base, solutionShown: true })).toBe(0);
  });

  it("swipe płaci proporcjonalnie do trafień", () => {
    expect(computePoints({ type: "swipe", difficulty: 2 }, { ...base, correct: false, fraction: 0.5 })).toBe(75);
  });

  it("mnoży za serię, rewanż, kartę i bossa", () => {
    expect(streakMultiplier(2)).toBe(1);
    expect(streakMultiplier(3)).toBe(1.2);
    expect(streakMultiplier(7)).toBe(1.5);
    expect(computePoints(q, { ...base, streak: 5 })).toBe(150);
    expect(computePoints(q, { ...base, isRematch: true })).toBe(50);
    expect(computePoints(q, { ...base, boost: true })).toBe(200);
    expect(computePoints({ type: "code", difficulty: 3, boss: true }, base)).toBe(1000);
  });

  it("rozpoznaje czyste rozwiązanie", () => {
    expect(isClean({ type: "quiz" }, base)).toBe(true);
    expect(isClean({ type: "match" }, { ...base, attempts: 2 })).toBe(false);
    expect(isClean({ type: "code" }, { ...base, attempts: 2 })).toBe(true);
    expect(isClean({ type: "code" }, { ...base, hintsUsed: 1 })).toBe(false);
  });

  it("liczy serię od najnowszej odpowiedzi i najdłuższą serię", () => {
    const h = [true, true, false, true, true, true].map((correct, i) => ({ correct, finishedAt: at(i) }));
    expect(currentStreak(h)).toBe(3);
    expect(longestStreak(h)).toBe(3);
    expect(currentStreak([...h, { correct: false, finishedAt: at(9) }])).toBe(0);
  });
});

describe("progress", () => {
  const tasks: Task[] = [
    quiz("a", 1, { concepts: ["x"] }),
    quiz("b", 1, { concepts: ["y"] }),
    quiz("c", 1, { concepts: ["z"] }),
    quiz("r1", 1, { concepts: ["x"], rematch: true }),
    quiz("d", 2),
  ];

  it("podaje zadania w kolejności, pominięte na końcu", () => {
    const m = new Map([["a", ans("a", { status: "open", skippedAt: at(2) })]]);
    expect(nextTaskId(tasks, m, 1)).toBe("b");
    m.set("b", ans("b"));
    m.set("c", ans("c"));
    expect(nextTaskId(tasks, m, 1)).toBe("a");
  });

  it("wstawia rewanż, gdy minie jego termin", () => {
    const m = new Map([
      ["a", ans("a", { status: "failed" })],
      ["r1", ans("r1", { status: "open", isRematch: true, dueAfter: 2 })],
    ]);
    expect(nextTaskId(tasks, m, 1)).toBe("b");
    m.set("b", ans("b"));
    expect(nextTaskId(tasks, m, 1)).toBe("r1");
  });

  it("zwraca pozostały rewanż po zadaniach głównych, a potem null", () => {
    const m = new Map([
      ["a", ans("a")],
      ["b", ans("b")],
      ["c", ans("c")],
      ["r1", ans("r1", { status: "open", isRematch: true, dueAfter: 99 })],
    ]);
    expect(nextTaskId(tasks, m, 1)).toBe("r1");
    m.set("r1", ans("r1", { isRematch: true }));
    expect(nextTaskId(tasks, m, 1)).toBeNull();
  });

  it("odblokowuje świat po 70% poprzedniego", () => {
    const m = new Map([["a", ans("a")]]);
    expect(worldProgress(tasks, m)[1].unlocked).toBe(false);
    m.set("b", ans("b", { status: "failed" }));
    expect(worldProgress(tasks, m)[0]).toMatchObject({ total: 3, done: 2, solved: 1 });
    expect(worldProgress(tasks, m)[1].unlocked).toBe(false); // 2 z 3 to mniej niż 67%
    m.set("c", ans("c"));
    expect(worldProgress(tasks, m)[1].unlocked).toBe(true);
  });

  it("dobiera rewanż ze wspólnym pojęciem i nie powtarza go", () => {
    expect(pickRematch(tasks[0], tasks, new Set())?.id).toBe("r1");
    expect(pickRematch(tasks[0], tasks, new Set(["r1"]))).toBeNull();
    expect(pickRematch(tasks[1], tasks, new Set())).toBeNull();
    expect(pickRematch(tasks[3], tasks, new Set())).toBeNull();
    expect([2, 3]).toContain(rematchDueAfter(0, "a"));
  });

  it("liczy opanowanie pojęć: czerwone po błędzie, żółte po wygranym rewanżu", () => {
    const m = new Map([
      ["a", ans("a", { status: "failed", finishedAt: at(1) })],
      ["b", ans("b", { finishedAt: at(2) })],
    ]);
    expect(conceptMastery(tasks, m).get("x")).toBe("red");
    expect(conceptMastery(tasks, m).get("y")).toBe("green");
    m.set("r1", ans("r1", { isRematch: true, finishedAt: at(3) }));
    expect(conceptMastery(tasks, m).get("x")).toBe("yellow");
  });
});

describe("rematchDue", () => {
  // Krótki świat (jak świat bossa w grze SEO): 3 zadania główne i rewanż za pierwsze.
  const tasks: Task[] = [quiz("a", 6), quiz("b", 6), quiz("c", 6), quiz("ra", 6, { rematch: true })];
  it("odradza się po N ukończonych zadaniach świata", () => {
    const answers = new Map([["a", ans("a", { status: "failed" })], ["ra", ans("ra", { status: "open", isRematch: true, dueAfter: 2 })], ["b", ans("b")]]);
    expect(rematchDue(tasks, answers, 6, 2)).toBe(true);
    expect(rematchDue(tasks, answers, 6, 3)).toBe(false);
  });
  it("odradza się, gdy zadania główne świata się skończyły, nawet przed terminem", () => {
    const answers = new Map([["a", ans("a", { status: "failed" })], ["b", ans("b")], ["c", ans("c")], ["ra", ans("ra", { status: "open", isRematch: true, dueAfter: 6 })]]);
    expect(rematchDue(tasks, answers, 6, 6)).toBe(true);
  });
});

describe("cards", () => {
  it("daje kartę co 5 poprawnych z rzędu", () => {
    expect(earnsCard(4)).toBe(false);
    expect(earnsCard(5)).toBe(true);
    expect(earnsCard(10)).toBe(true);
  });

  it("losuje każdą kartę w zakresie wag", () => {
    const seen = new Set(Array.from({ length: 100 }, (_, i) => drawCard(i / 100)));
    expect([...seen].sort()).toEqual([...CARD_KINDS].sort());
    expect(drawCard(0.9999)).toBe("shield");
  });

  it("chroni drużynę przez 2 minuty po trafieniu", () => {
    expect(cooldownLeft(null, at(0))).toBe(0);
    expect(cooldownLeft(at(0), at(1))).toBe(60);
    expect(cooldownLeft(at(0), at(3))).toBe(0);
    expect(CARDS.comic.target).toBe("enemy");
  });
});

describe("judge", () => {
  it("normalizuje wpisy", () => {
    expect(normalize("  <STRONG> ")).toBe("strong");
    expect(normalize("justify-content : center;")).toBe("justify-content:center");
    expect(accepts(["alt"], "</alt>")).toBe(true);
    expect(accepts(["alt"], "")).toBe(false);
  });

  it("ocenia quiz, kolejność i luki", () => {
    expect(judge(quiz("q", 1), { kind: "choice", choice: 1 }).correct).toBe(true);
    const order: Task = { ...quiz("o", 1), type: "order", lines: ["1", "2", "3"] } as Task;
    expect(judge(order, { kind: "order", order: [0, 2, 1] })).toEqual({ correct: false, wrong: [1, 2] });
    const cloze: Task = { ...quiz("z", 1), type: "cloze", code: "[[0]] [[1]]", gaps: [{ accept: ["alt"], why: "" }, { accept: ["src"], why: "" }] } as Task;
    expect(judge(cloze, { kind: "values", values: ["ALT", "href"] })).toEqual({ correct: false, wrong: [1] });
  });

  it("ocenia swipe i hotspot", () => {
    const swipe = {
      ...quiz("s", 1),
      type: "swipe",
      seconds: 60,
      statements: [true, false, true, true].map((fact) => ({ text: "", fact, why: "" })),
    } as Task;
    expect(judge(swipe, { kind: "swipe", answers: [true, false, false, true] })).toMatchObject({ correct: true, score: 3 });
    const hot = { ...quiz("h", 1), type: "hotspot", page: { html: "" }, spots: { a: "", b: "" }, decoys: { c: "" } } as Task;
    expect(judge(hot, { kind: "picks", picks: ["a", "c"] })).toEqual({ correct: false, wrong: ["c"], missing: 1 });
  });

  it("nie przyjmuje złego rodzaju odpowiedzi", () => {
    expect(judge(quiz("q", 1), { kind: "text", text: "1" }).correct).toBe(false);
  });
});

describe("public", () => {
  it("tasuje deterministycznie i nigdy nie zostawia kolejności wyjściowej", () => {
    const items = [1, 2, 3, 4];
    expect(shuffled(items, "x")).toEqual(shuffled(items, "x"));
    expect(shuffled(items, "x")).not.toEqual(items);
    expect(shuffled([1, 2], "y")).toEqual([2, 1]);
  });

  it("usuwa znaczniki celów i podaje ich indeksy", () => {
    const r = extractTargets(`<ul><li data-t>a</li><li>b</li><li class="x" data-t>c</li></ul><img src="x.png" data-t>`);
    expect(r.targets).toEqual([1, 3, 4]);
    expect(r.html).not.toContain("data-t");
    expect(r.html).toContain(`<li class="x">`);
  });

  it("nie wysyła klucza ani wyjaśnień", () => {
    const p = publicTask(quiz("q", 1)) as unknown as Record<string, unknown>;
    expect(p.answer).toBeUndefined();
    expect(p.explain).toBeUndefined();
    expect(p.whyWrong).toBeUndefined();
  });
});

describe("standings", () => {
  const tasks: Task[] = [quiz("a", 1), quiz("b", 1), quiz("boss", 7, { boss: true })];
  const teams = [
    { id: 1, name: "A", emoji: "🅰️", position: 0 },
    { id: 2, name: "B", emoji: "🅱️", position: 1 },
  ];
  const players = [
    { id: 1, teamId: 1, nickname: "Ola", emoji: "🦊", kicked: false },
    { id: 2, teamId: 1, nickname: "Jan", emoji: "🐸", kicked: false },
    { id: 3, teamId: 2, nickname: "Ewa", emoji: "🐙", kicked: false },
    { id: 4, teamId: 2, nickname: "Zbanowany", emoji: "👻", kicked: true },
  ];
  const a = (playerId: number, taskId: string, points: number, min: number, over: Partial<AnswerLite> = {}): SessionAnswer => ({
    ...ans(taskId, { finishedAt: at(min), ...over }),
    playerId,
    points,
  });
  const answers = [
    a(1, "a", 100, 1),
    a(1, "b", 100, 2),
    a(2, "a", 100, 1),
    a(2, "b", 0, 5, { status: "failed" }),
    a(3, "a", 100, 1),
    a(3, "b", 100, 3),
    a(3, "boss", 1000, 4),
    a(4, "a", 5000, 1),
  ];

  it("liczy średnią drużyny, bonus za pierwszy ukończony świat i za bossa", () => {
    const { teams: t, players: p } = computeStandings(tasks, teams, players, answers);
    const b = t.find((x) => x.id === 2)!;
    expect(b).toMatchObject({ members: 1, average: 1200, firstIn: [1], bossBonus: true, score: 1200 + 300 + 1000 });
    expect(t.find((x) => x.id === 1)).toMatchObject({ average: 150, bonus: 0 });
    expect(p.map((x) => x.nickname)).toEqual(["Ewa", "Ola", "Jan"]);
  });

  it("bonus zależy od osób obecnych przy ukończeniu świata i nie znika po dołączeniu spóźnionych", () => {
    const joined = (id: number, min: number) => ({ id, teamId: 1, nickname: `g${id}`, emoji: "🦊", kicked: false, createdAt: at(min) });
    const done = [a(1, "a", 100, 1), a(1, "b", 100, 5)];
    const of = (list: ReturnType<typeof joined>[], more: SessionAnswer[] = []) => computeStandings(tasks, teams, list, [...done, ...more]).teams.find((t) => t.id === 1)!;
    expect(of([joined(1, 0)]).firstIn).toEqual([1]);
    expect(of([joined(1, 0), joined(2, 30)]).firstIn).toEqual([1]); // spóźniony po ukończeniu
    expect(of([joined(1, 0), joined(2, 3)]).firstIn).toEqual([]); // był już w grze: jedna osoba nie wystarczy
    expect(of([joined(1, 0), joined(2, 3)], [a(2, "a", 100, 6), a(2, "b", 100, 7)]).firstIn).toEqual([1]);
    const boss = [a(1, "boss", 1000, 8)];
    expect(of([joined(1, 0), joined(2, 30), joined(3, 31)], boss).bossBonus).toBe(true);
    expect(of([joined(1, 0), joined(2, 3), joined(3, 3)], boss).bossBonus).toBe(false);
  });

  it("przyznaje nagrody i liczy trudne pojęcia", () => {
    const awards = computeAwards(tasks, players, answers, [{ playedBy: 2 }]);
    expect(awards.find((x) => x.key === "mvp")?.nickname).toBe("Ewa");
    expect(awards.find((x) => x.key === "kamikaze")?.nickname).toBe("Jan");
    expect(awards.find((x) => x.key === "sniper")).toBeUndefined();
    const ins = classInsights(tasks, answers);
    expect(ins.concepts[0]).toMatchObject({ concept: "c-b", problems: 1, attempts: 3 });
  });
});
