import { describe, expect, it } from "vitest";
import { computeEarnings, nextTopic, planSeries, rateAt, unscheduledTopics, type Group, type Rate, type Session, type Topic } from "./teaching";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

const rates: Rate[] = [
  { universityId: "wsb", ratePerHour: 100, validFrom: d("2026-01-01") },
  { universityId: "wsb", ratePerHour: 120, validFrom: d("2026-10-01") },
  { universityId: "pwr", ratePerHour: 90, validFrom: d("2026-01-01") },
];
const groups: Group[] = [
  { id: "g1", universityId: "wsb", courseId: "c1" },
  { id: "g2", universityId: "pwr", courseId: "c1" },
  { id: "g3", universityId: "dsw", courseId: "c1" },
];

describe("rateAt", () => {
  it("picks the latest rate in force", () => {
    expect(rateAt(rates, "wsb", d("2026-09-30"))).toBe(100);
    expect(rateAt(rates, "wsb", d("2026-10-01"))).toBe(120);
  });
  it("returns null before any rate or for unknown university", () => {
    expect(rateAt(rates, "wsb", d("2025-12-31"))).toBeNull();
    expect(rateAt(rates, "dsw", d("2026-05-01"))).toBeNull();
  });
});

describe("computeEarnings", () => {
  it("splits done/planned, applies rate change mid-semester, skips cancelled", () => {
    const sessions: Session[] = [
      { groupId: "g1", startsAt: d("2026-09-20"), hours: 4, status: "done" },
      { groupId: "g1", startsAt: d("2026-10-04"), hours: 4, status: "done" },
      { groupId: "g1", startsAt: d("2026-10-18"), hours: 4, status: "planned" },
      { groupId: "g1", startsAt: d("2026-10-25"), hours: 4, status: "cancelled" },
      { groupId: "g2", startsAt: d("2026-10-05"), hours: 2, status: "done" },
    ];
    const { rows, missingRate } = computeEarnings(sessions, groups, rates);
    expect(missingRate).toEqual([]);
    expect(rows).toEqual([
      { universityId: "wsb", month: "2026-09", doneHours: 4, doneAmount: 400, plannedHours: 0, plannedAmount: 0 },
      { universityId: "pwr", month: "2026-10", doneHours: 2, doneAmount: 180, plannedHours: 0, plannedAmount: 0 },
      { universityId: "wsb", month: "2026-10", doneHours: 4, doneAmount: 480, plannedHours: 4, plannedAmount: 480 },
    ]);
  });
  it("reports sessions without a rate instead of counting them as zero", () => {
    const s: Session = { groupId: "g3", startsAt: d("2026-10-01"), hours: 2, status: "done" };
    const { rows, missingRate } = computeEarnings([s], groups, rates);
    expect(rows).toEqual([]);
    expect(missingRate).toEqual([s]);
  });
});

describe("nextTopic", () => {
  const topics: Topic[] = [
    { id: "t2", courseId: "c1", order: 2, title: "Pętle" },
    { id: "t1", courseId: "c1", order: 1, title: "Zmienne" },
    { id: "t3", courseId: "c1", order: 3, title: "Funkcje" },
    { id: "x1", courseId: "c2", order: 1, title: "Inny przedmiot" },
  ];
  it("returns the first uncovered topic of the group's course", () => {
    const sessions: Session[] = [
      { groupId: "g1", startsAt: d("2026-10-01"), hours: 2, status: "done", topicId: "t1" },
      { groupId: "g1", startsAt: d("2026-10-08"), hours: 2, status: "planned", topicId: "t2" },
      { groupId: "g2", startsAt: d("2026-10-01"), hours: 2, status: "done", topicId: "t2" },
    ];
    expect(nextTopic(groups[0], topics, sessions)?.id).toBe("t2");
    expect(nextTopic(groups[1], topics, sessions)?.id).toBe("t1");
  });
  it("returns null when the course is finished", () => {
    const sessions: Session[] = ["t1", "t2", "t3"].map((topicId) => ({
      groupId: "g1",
      startsAt: d("2026-10-01"),
      hours: 2,
      status: "done" as const,
      topicId,
    }));
    expect(nextTopic(groups[0], topics, sessions)).toBeNull();
  });
});

describe("planSeries", () => {
  it("plans every-2-weeks series keeping 08:00 Warsaw across DST and assigns topics", () => {
    const topics: Topic[] = [
      { id: "b", courseId: "c1", order: 2, title: "B" },
      { id: "a", courseId: "c1", order: 1, title: "A" },
    ];
    const series = planSeries(
      { groupId: "g1", firstStartsAt: new Date("2026-10-17T06:00:00Z"), intervalDays: 14, count: 3, hours: 4 },
      topics,
    );
    expect(series.map((s) => s.startsAt.toISOString())).toEqual([
      "2026-10-17T06:00:00.000Z",
      "2026-10-31T07:00:00.000Z",
      "2026-11-14T07:00:00.000Z",
    ]);
    expect(series.map((s) => s.topicId)).toEqual(["a", "b", null]);
    expect(series.every((s) => s.status === "planned" && s.hours === 4)).toBe(true);
  });
});

describe("unscheduledTopics", () => {
  it("skips topics already planned or done, but not cancelled ones", () => {
    const topics: Topic[] = [
      { id: "t1", courseId: "c1", order: 1, title: "1" },
      { id: "t2", courseId: "c1", order: 2, title: "2" },
      { id: "t3", courseId: "c1", order: 3, title: "3" },
    ];
    const sessions: Session[] = [
      { groupId: "g1", startsAt: d("2026-10-01"), hours: 2, status: "done", topicId: "t1" },
      { groupId: "g1", startsAt: d("2026-10-08"), hours: 2, status: "cancelled", topicId: "t2" },
    ];
    expect(unscheduledTopics(groups[0], topics, sessions).map((t) => t.id)).toEqual(["t2", "t3"]);
  });
});
