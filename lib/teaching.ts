import { addWarsawDays, warsawMonth } from "./time";

/**
 * Pure domain logic for the teaching panel. DB-agnostic so it can be tested
 * before the Supabase/Drizzle layer exists. All dates are UTC.
 *
 * Rates and amounts are in grosze (integers).
 *
 * `hours` are teaching hours (godziny dydaktyczne, 45 min), the unit universities
 * pay for (confirmed by the user 2026-09-18).
 */

export type Rate = { universityId: string; ratePerHour: number; validFrom: Date };
export type Group = { id: string; universityId: string; courseId: string };
export type Topic = { id: string; courseId: string; order: number; title: string };
export type SessionStatus = "planned" | "done" | "cancelled";
export type Session = {
  groupId: string;
  startsAt: Date;
  hours: number;
  status: SessionStatus;
  topicId?: string | null;
};

/** Rate in force on `date`: the latest rate with validFrom <= date. */
export function rateAt(rates: Rate[], universityId: string, date: Date): number | null {
  let best: Rate | null = null;
  for (const r of rates) {
    if (r.universityId !== universityId || r.validFrom > date) continue;
    if (!best || r.validFrom > best.validFrom) best = r;
  }
  return best?.ratePerHour ?? null;
}

/** First topic of the group's course (by order) not yet covered by a done session. */
export function nextTopic(group: Group, topics: Topic[], sessions: Session[]): Topic | null {
  const covered = new Set(
    sessions.filter((s) => s.groupId === group.id && s.status === "done" && s.topicId).map((s) => s.topicId),
  );
  return (
    topics
      .filter((t) => t.courseId === group.courseId)
      .sort((a, b) => a.order - b.order)
      .find((t) => !covered.has(t.id)) ?? null
  );
}

export type EarningsRow = {
  universityId: string;
  month: string; // YYYY-MM (Europe/Warsaw)
  doneHours: number;
  doneAmount: number;
  plannedHours: number;
  plannedAmount: number;
};

export type EarningsResult = {
  rows: EarningsRow[];
  /** Sessions skipped because no rate was in force on their date. */
  missingRate: Session[];
};

export function computeEarnings(sessions: Session[], groups: Group[], rates: Rate[]): EarningsResult {
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const rows = new Map<string, EarningsRow>();
  const missingRate: Session[] = [];

  for (const s of sessions) {
    if (s.status === "cancelled") continue;
    const group = groupById.get(s.groupId);
    if (!group) continue;
    const rate = rateAt(rates, group.universityId, s.startsAt);
    if (rate === null) {
      missingRate.push(s);
      continue;
    }
    const month = warsawMonth(s.startsAt);
    const key = `${group.universityId}|${month}`;
    const row = rows.get(key) ?? {
      universityId: group.universityId,
      month,
      doneHours: 0,
      doneAmount: 0,
      plannedHours: 0,
      plannedAmount: 0,
    };
    if (s.status === "done") {
      row.doneHours += s.hours;
      row.doneAmount += s.hours * rate;
    } else {
      row.plannedHours += s.hours;
      row.plannedAmount += s.hours * rate;
    }
    rows.set(key, row);
  }

  return {
    rows: [...rows.values()].sort((a, b) => a.month.localeCompare(b.month) || a.universityId.localeCompare(b.universityId)),
    missingRate,
  };
}

export type SeriesInput = {
  groupId: string;
  firstStartsAt: Date;
  intervalDays: number;
  count: number;
  hours: number;
  room?: string | null;
};

/**
 * Plans a series of sessions (e.g. every 14 days, 8 meetings) keeping the Warsaw
 * wall-clock time. If `topics` is given, consecutive topics are assigned in order.
 */
export function planSeries(input: SeriesInput, topics: Topic[] = []): Session[] {
  const ordered = [...topics].sort((a, b) => a.order - b.order);
  return Array.from({ length: input.count }, (_, i) => ({
    groupId: input.groupId,
    startsAt: addWarsawDays(input.firstStartsAt, i * input.intervalDays),
    hours: input.hours,
    status: "planned" as const,
    topicId: ordered[i]?.id ?? null,
  }));
}

/** Topics of the group's course not yet attached to any non-cancelled session. */
export function unscheduledTopics(group: Group, topics: Topic[], sessions: Session[]): Topic[] {
  const used = new Set(
    sessions.filter((s) => s.groupId === group.id && s.status !== "cancelled" && s.topicId).map((s) => s.topicId),
  );
  return topics
    .filter((t) => t.courseId === group.courseId && !used.has(t.id))
    .sort((a, b) => a.order - b.order);
}
