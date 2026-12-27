import { describe, expect, it } from "vitest";
import { applyClock, effectiveClock, formatClock, randomCode, CODE_RE, type ClockFields } from "./clock";
import { buildFeedback } from "./feedback";
import type { QuizTask } from "./types";

const t0 = new Date("2026-11-10T10:00:00Z");
const at = (s: number) => new Date(t0.getTime() + s * 1000);
const lobby: ClockFields = { status: "lobby", durationMin: 90, startedAt: null, endsAt: null, pausedRemainingS: null };

describe("zegar gry", () => {
  it("przechodzi start → pauza → wznowienie → dogrywka → koniec", () => {
    const started = { ...lobby, ...applyClock(lobby, "start", t0)! };
    expect(effectiveClock(started, at(60))).toEqual({ status: "running", remainingS: 5340 });
    const paused = { ...started, ...applyClock(started, "pause", at(600))! };
    expect(effectiveClock(paused, at(9999))).toEqual({ status: "paused", remainingS: 4800 });
    const resumed = { ...paused, ...applyClock(paused, "resume", at(1000))! };
    expect(effectiveClock(resumed, at(1000))).toEqual({ status: "running", remainingS: 4800 });
    const extended = { ...resumed, ...applyClock(resumed, "extend", at(1000))! };
    expect(effectiveClock(extended, at(1000)).remainingS).toBe(5400);
    const done = { ...extended, ...applyClock(extended, "finish", at(1100))! };
    expect(effectiveClock(done, at(1100)).status).toBe("finished");
  });

  it("nie kończy gry, gdy minie czas (tempo rund): zostaje 0 s i można przedłużyć", () => {
    const started = { ...lobby, ...applyClock(lobby, "start", t0)! };
    expect(effectiveClock(started, at(5400))).toEqual({ status: "running", remainingS: 0 });
    expect(effectiveClock(started, at(999999)).status).toBe("running");
    const overtime = { ...started, ...applyClock(started, "extend", at(6000))! };
    expect(effectiveClock(overtime, at(6000))).toEqual({ status: "running", remainingS: 600 });
  });

  it("zakończoną grę da się otworzyć ponownie", () => {
    const free = { ...lobby, durationMin: 0 };
    const started = { ...free, ...applyClock(free, "start", t0)! };
    const done = { ...started, ...applyClock(started, "finish", at(60))! };
    expect(applyClock(started, "reopen", at(61))).toBeNull();
    const again = { ...done, ...applyClock(done, "reopen", at(120))! };
    expect(effectiveClock(again, at(999999)).status).toBe("running");
    expect(formatClock(effectiveClock(again, at(130)).remainingS)).toBe("∞");
    expect(again.startedAt).toEqual(t0);
    // Z tempem rund („Wojna agencji”): po ponownym otwarciu od razu finał, zegar 0.
    const timed = { ...lobby, ...applyClock(lobby, "start", t0)! };
    const timedDone = { ...timed, ...applyClock(timed, "finish", at(60))! };
    const timedAgain = { ...timedDone, ...applyClock(timedDone, "reopen", at(120))! };
    expect(effectiveClock(timedAgain, at(121))).toEqual({ status: "running", remainingS: 0 });
  });

  it("gra bez limitu: zegar pokazuje ∞ i nie kończy się sam", () => {
    const free = { ...lobby, durationMin: 0 };
    expect(formatClock(effectiveClock(free, t0).remainingS)).toBe("∞");
    const started = { ...free, ...applyClock(free, "start", t0)! };
    expect(effectiveClock(started, at(365 * 24 * 3600)).status).toBe("running");
    const paused = { ...started, ...applyClock(started, "pause", at(60))! };
    expect(formatClock(effectiveClock(paused, at(99)).remainingS)).toBe("∞");
  });

  it("zdejmuje limit w trakcie gry, także po upływie czasu", () => {
    const started = { ...lobby, ...applyClock(lobby, "start", t0)! };
    const late = { ...started, ...applyClock(started, "unlimit", at(6000))! };
    expect(late.durationMin).toBe(0);
    expect(effectiveClock(late, at(100000)).status).toBe("running");
    expect(applyClock(late, "unlimit", at(6001))).toBeNull();
    expect(applyClock({ ...lobby, status: "finished" }, "unlimit", t0)).toBeNull();
    expect(applyClock(lobby, "unlimit", t0)).toEqual({ durationMin: 0 });
  });

  it("odrzuca akcje bez sensu w danym stanie", () => {
    expect(applyClock(lobby, "pause", t0)).toBeNull();
    expect(applyClock(lobby, "resume", t0)).toBeNull();
    expect(applyClock({ ...lobby, status: "finished" }, "finish", t0)).toBeNull();
  });

  it("losuje czytelne kody i formatuje czas", () => {
    for (let i = 0; i < 50; i++) expect(randomCode()).toMatch(CODE_RE);
    expect(formatClock(5399.4)).toBe("89:59");
    expect(formatClock(-3)).toBe("0:00");
  });
});

describe("informacja zwrotna", () => {
  const task: QuizTask = {
    id: "q",
    world: 1,
    type: "quiz",
    difficulty: 1,
    minutes: 1,
    prompt: "?",
    concepts: ["x"],
    explain: "Bo HTML opisuje treść.",
    slide: { deck: "html-cw-1", index: 3 },
    options: ["HTML", "CSS"],
    answer: 0,
    whyWrong: { 1: "CSS to wygląd." },
  };
  const ctx = { attempts: 1, points: 0, streak: 0, card: null, rematchScheduled: true, solutionShown: false };

  it("po błędzie mówi, dlaczego wybrana opcja jest zła, i odsyła do slajdu", () => {
    const f = buildFeedback(task, { correct: false }, { ...ctx, finished: true, chosen: 1 });
    expect(f.why).toEqual(["CSS to wygląd."]);
    expect(f.explain).toContain("HTML");
    expect(f.slide).toEqual({ deck: "html-cw-1", index: 3 });
    expect(f.reveal).toMatchObject({ type: "choice", answer: 0, options: ["HTML", "CSS"] });
    expect(f.rematchScheduled).toBe(true);
  });

  it("w trakcie prób nie zdradza odpowiedzi, a od 2. próby wskazuje, co jest źle", () => {
    const first = buildFeedback({ ...task, type: "cloze", code: "", gaps: [] } as never, { correct: false, wrong: [1] }, { ...ctx, finished: false });
    expect(first.reveal).toBeUndefined();
    expect(first.wrong).toBeUndefined();
    const second = buildFeedback({ ...task, type: "cloze", code: "", gaps: [] } as never, { correct: false, wrong: [1] }, { ...ctx, finished: false, attempts: 2 });
    expect(second.wrong).toEqual([1]);
    expect(second.explain).toBeUndefined();
  });
});
