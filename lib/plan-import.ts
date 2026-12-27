/**
 * Import planu zajęć z eksportu „Plan dla prowadzącego” (CSV, średniki) — format DSW.
 * Czyste funkcje: parsowanie i porównanie z bazą (diff) są testowalne bez DB.
 *
 * Format: wiersz „Data Zajec: 2026.09.19 sobota”, pod nim wiersze zajęć:
 * ;od;do;liczba godzin (np. 2h00m);grupa;przedmiot;sala;forma zaliczenia;uwagi;
 */
import { warsawLocalToUtc } from "./time";

export type PlanRow = {
  line: number;
  startsAt: Date; // UTC
  endsAt: Date; // UTC
  hours: number; // godziny dydaktyczne (45 min)
  groupName: string;
  courseName: string;
  mode: "stacjonarne" | "niestacjonarne" | "online";
  room: string | null; // null = zajęcia zdalne / brak sali
  notes: string | null;
};

export type ParsedPlan = { lecturer: string | null; rows: PlanRow[]; errors: string[] };

const DATE_LINE = /^Data Zaj(?:e|ę)(?:c|ć):\s*(\d{4})\.(\d{2})\.(\d{2})/i;
const TIME = /^(\d{1,2}):(\d{2})$/;
const HOURS = /^(\d+)h(\d{2})m$/;

const clean = (v: string | undefined) => (v ?? "").trim();
const hhmm = (m: RegExpExecArray) => `${m[1].padStart(2, "0")}:${m[2]}`;

/** „CMzEAI 1st 5sem CwS” → nazwa grupy bez sufiksu formy i tryb (CwS = stacjonarne, CwN = niestacjonarne). */
export function splitGroup(raw: string): { name: string; mode: "stacjonarne" | "niestacjonarne" | null } {
  const m = /^(.*?)\s+Cw([SN])$/.exec(raw.trim());
  if (!m) return { name: raw.trim(), mode: null };
  return { name: raw.trim(), mode: m[2] === "S" ? "stacjonarne" : "niestacjonarne" };
}

/**
 * Eksporty z systemów uczelni bywają w Windows-1250. Gdy bajty nie są poprawnym UTF-8,
 * dekodujemy jako Windows-1250 (polskie znaki).
 */
export function decodePlanFile(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1250").decode(bytes);
  }
}

export function parseDswPlan(text: string): ParsedPlan {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const rows: PlanRow[] = [];
  const errors: string[] = [];
  let lecturer: string | null = null;
  let date: string | null = null;

  lines.forEach((raw, i) => {
    const line = i + 1;
    if (!raw.trim()) return;
    const cols = raw.split(";");
    const first = clean(cols[0]);

    const lect = /^Plan dla prowadz(?:a|ą)cego:\s*(.+)$/i.exec(first);
    if (lect) {
      lecturer = lect[1].trim();
      return;
    }
    const d = DATE_LINE.exec(first);
    if (d) {
      date = `${d[1]}-${d[2]}-${d[3]}`;
      return;
    }
    if (first !== "" || !TIME.test(clean(cols[1]))) return; // nagłówki i wiersze informacyjne

    if (!date) {
      errors.push(`Linia ${line}: zajęcia przed pierwszą datą.`);
      return;
    }
    const from = TIME.exec(clean(cols[1]));
    const to = TIME.exec(clean(cols[2]));
    const h = HOURS.exec(clean(cols[3]));
    const group = clean(cols[4]);
    const course = clean(cols[5]);
    if (!from || !to || !h || !group || !course) {
      errors.push(`Linia ${line}: niepełny wiersz zajęć („${raw.slice(0, 60)}”).`);
      return;
    }
    const hours = Number(h[1]) + Number(h[2]) / 60;
    if (!Number.isInteger(hours) || hours <= 0) {
      errors.push(`Linia ${line}: liczba godzin „${clean(cols[3])}” nie jest całkowitą liczbą godzin dydaktycznych.`);
      return;
    }
    const room = clean(cols[6]) || null;
    const notes = clean(cols[8]) || null;
    const remote = !room && /distance|zdaln|online/i.test(notes ?? "");
    const startsAt = warsawLocalToUtc(`${date}T${hhmm(from)}`);
    const { name, mode } = splitGroup(group);
    const duplicate = rows.find((r) => r.groupName === name && r.courseName === course && r.startsAt.getTime() === startsAt.getTime());
    if (duplicate) {
      errors.push(`Linia ${line}: powtórzenie zajęć z linii ${duplicate.line} (pominięte).`);
      return;
    }
    rows.push({
      line,
      startsAt,
      endsAt: warsawLocalToUtc(`${date}T${hhmm(to)}`),
      hours,
      groupName: name,
      courseName: course,
      mode: remote && mode === null ? "online" : (mode ?? "niestacjonarne"),
      room: room ?? (remote ? "online" : null),
      notes: notes && !/^distance learning$/i.test(notes) ? notes : null,
    });
  });

  return { lecturer, rows, errors };
}

// ---- Porównanie z bazą ------------------------------------------------------

export type ExistingGroup = { id: number; name: string; courseName: string; universityCode: string; semester: string };
export type ExistingSession = { id: number; groupId: number; startsAt: Date; hours: number; room: string | null; notes: string | null; status: string };

export type PlanDiff = {
  newCourses: string[];
  newGroups: { name: string; courseName: string; mode: string }[];
  newSessions: PlanRow[];
  /** `notes`: notatka po imporcie (własna prowadzącego zostaje, uwagi z planu są dopisane). */
  updatedSessions: { id: number; row: PlanRow; notes: string | null; changes: string[] }[];
  unchanged: number;
  /** Zaplanowane zajęcia tych grup w systemie, których nie ma już w planie (nie są usuwane). */
  missingFromPlan: ExistingSession[];
};

/** Uwagi z planu dopisują się pod własną notatką: import nigdy nie kasuje tego, co wpisał prowadzący. */
export function mergeNotes(own: string | null, fromPlan: string | null): string | null {
  if (!fromPlan) return own;
  if (!own?.trim()) return fromPlan;
  return own.includes(fromPlan) ? own : `${own.trimEnd()}\n${fromPlan}`;
}

export const groupKey = (name: string, courseName: string) => `${name}|${courseName}`;

export function diffPlan(
  rows: PlanRow[],
  ctx: {
    universityCode: string;
    semester: string;
    courseNames: string[];
    groups: ExistingGroup[];
    sessions: ExistingSession[];
    now: Date;
  },
): PlanDiff {
  const knownCourses = new Set(ctx.courseNames.map((c) => c.toLowerCase()));
  const groupsByKey = new Map(
    ctx.groups
      .filter((g) => g.universityCode === ctx.universityCode && g.semester === ctx.semester)
      .map((g) => [groupKey(g.name, g.courseName).toLowerCase(), g]),
  );

  const newCourses = [...new Set(rows.map((r) => r.courseName))].filter((c) => !knownCourses.has(c.toLowerCase()));
  const newGroups = new Map<string, { name: string; courseName: string; mode: string }>();
  const newSessions: PlanRow[] = [];
  const updatedSessions: PlanDiff["updatedSessions"] = [];
  let unchanged = 0;
  const matchedSessionIds = new Set<number>();

  for (const row of rows) {
    const key = groupKey(row.groupName, row.courseName).toLowerCase();
    const group = groupsByKey.get(key);
    if (!group) {
      if (!newGroups.has(key)) newGroups.set(key, { name: row.groupName, courseName: row.courseName, mode: row.mode });
      newSessions.push(row);
      continue;
    }
    const existing = ctx.sessions.find((s) => s.groupId === group.id && s.startsAt.getTime() === row.startsAt.getTime());
    if (!existing) {
      newSessions.push(row);
      continue;
    }
    matchedSessionIds.add(existing.id);
    const changes: string[] = [];
    if (existing.hours !== row.hours) changes.push(`godziny ${existing.hours} → ${row.hours}`);
    if ((existing.room ?? null) !== row.room) changes.push(`sala ${existing.room ?? "—"} → ${row.room ?? "—"}`);
    const notes = mergeNotes(existing.notes, row.notes);
    if (notes !== existing.notes) changes.push(`${existing.notes?.trim() ? "dopisane uwagi" : "uwagi"}: ${row.notes}`);
    if (changes.length) updatedSessions.push({ id: existing.id, row, notes, changes });
    else unchanged++;
  }

  const plannedGroupIds = new Set(
    rows.map((r) => groupsByKey.get(groupKey(r.groupName, r.courseName).toLowerCase())?.id).filter((id): id is number => id !== undefined),
  );
  const missingFromPlan = ctx.sessions.filter(
    (s) => plannedGroupIds.has(s.groupId) && !matchedSessionIds.has(s.id) && s.status === "planned" && s.startsAt >= ctx.now,
  );

  return { newCourses, newGroups: [...newGroups.values()], newSessions, updatedSessions, unchanged, missingFromPlan };
}
