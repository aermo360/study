import "server-only";
import { and, asc, eq, gte, inArray, isNull, lt, ne, or } from "drizzle-orm";
import { courses, groups, rates, sessions, topics, universities } from "@/db/schema";
import { db } from "./db";
import type { Group, Rate, Session, Topic } from "./teaching";

export type SessionRow = typeof sessions.$inferSelect;
export type TopicRow = typeof topics.$inferSelect;
export type GroupRow = typeof groups.$inferSelect;

// Mapowanie na typy domenowe z lib/teaching.ts (id jako string).
export const toRate = (r: typeof rates.$inferSelect): Rate => ({
  universityId: r.universityCode,
  ratePerHour: r.rateGrosze,
  validFrom: new Date(`${r.validFrom}T00:00:00Z`),
});
export const toGroup = (g: GroupRow): Group => ({
  id: String(g.id),
  universityId: g.universityCode,
  courseId: String(g.courseId),
});
export const toTopic = (t: TopicRow): Topic => ({
  id: String(t.id),
  courseId: String(t.courseId),
  order: t.position,
  title: t.title,
});
export const toSession = (s: SessionRow): Session => ({
  groupId: String(s.groupId),
  startsAt: s.startsAt,
  hours: s.hours,
  status: s.status,
  topicId: s.topicId === null ? null : String(s.topicId),
});

export async function listUniversities() {
  return db.select().from(universities).orderBy(asc(universities.code));
}

export async function listRates(ownerId: number) {
  return db.select().from(rates).where(eq(rates.ownerId, ownerId)).orderBy(asc(rates.universityCode), asc(rates.validFrom));
}

export async function listCourses(ownerId: number) {
  return db
    .select()
    .from(courses)
    .where(and(eq(courses.ownerId, ownerId), eq(courses.isActive, true)))
    .orderBy(asc(courses.name));
}

export async function getCourse(ownerId: number, id: number) {
  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, id), eq(courses.ownerId, ownerId)));
  if (!course) return null;
  const courseTopics = await db
    .select()
    .from(topics)
    .where(and(eq(topics.courseId, id), eq(topics.isActive, true)))
    .orderBy(asc(topics.position), asc(topics.id));
  return { course, topics: courseTopics };
}

export async function listGroups(ownerId: number) {
  return db
    .select({ group: groups, courseName: courses.name })
    .from(groups)
    .innerJoin(courses, eq(courses.id, groups.courseId))
    .where(and(eq(groups.ownerId, ownerId), eq(groups.isActive, true)))
    .orderBy(asc(groups.universityCode), asc(groups.name));
}

async function loadGroupDetails(group: GroupRow) {
  const [course] = await db.select().from(courses).where(eq(courses.id, group.courseId));
  const courseTopics = await db
    .select()
    .from(topics)
    .where(and(eq(topics.courseId, group.courseId), eq(topics.isActive, true)))
    .orderBy(asc(topics.position), asc(topics.id));
  const groupSessions = await db
    .select()
    .from(sessions)
    .where(eq(sessions.groupId, group.id))
    .orderBy(asc(sessions.startsAt));
  return { group, course, topics: courseTopics, sessions: groupSessions };
}

export async function getGroup(ownerId: number, id: number) {
  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.id, id), eq(groups.ownerId, ownerId)));
  return group ? loadGroupDetails(group) : null;
}

export async function getGroupByShareId(shareId: string) {
  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.shareId, shareId), eq(groups.isActive, true)));
  return group ? loadGroupDetails(group) : null;
}

/** Zajęcia z danymi do wyświetlenia na pulpicie. */
export async function sessionsBetween(ownerId: number, from: Date, to: Date) {
  return db
    .select({ session: sessions, group: groups, courseName: courses.name, topic: topics })
    .from(sessions)
    .innerJoin(groups, eq(groups.id, sessions.groupId))
    .innerJoin(courses, eq(courses.id, groups.courseId))
    .leftJoin(topics, eq(topics.id, sessions.topicId))
    .where(
      and(
        gte(sessions.startsAt, from),
        lt(sessions.startsAt, to),
        ne(sessions.status, "cancelled"),
        eq(groups.ownerId, ownerId),
        eq(groups.isActive, true),
      ),
    )
    .orderBy(asc(sessions.startsAt));
}

/** Zaplanowane zajęcia z przeszłości, jeszcze nieoznaczone jako przeprowadzone. */
export async function overdueSessions(ownerId: number, now: Date) {
  return db
    .select({ session: sessions, group: groups, courseName: courses.name, topic: topics })
    .from(sessions)
    .innerJoin(groups, eq(groups.id, sessions.groupId))
    .innerJoin(courses, eq(courses.id, groups.courseId))
    .leftJoin(topics, eq(topics.id, sessions.topicId))
    .where(
      and(lt(sessions.startsAt, now), eq(sessions.status, "planned"), eq(groups.ownerId, ownerId), eq(groups.isActive, true)),
    )
    .orderBy(asc(sessions.startsAt));
}

export async function earningsInputs(ownerId: number) {
  const [allSessions, allGroups, allRates] = await Promise.all([
    db
      .select({ session: sessions })
      .from(sessions)
      .innerJoin(groups, eq(groups.id, sessions.groupId))
      .where(eq(groups.ownerId, ownerId))
      .then((rows) => rows.map((r) => r.session)),
    db.select().from(groups).where(eq(groups.ownerId, ownerId)),
    db.select().from(rates).where(eq(rates.ownerId, ownerId)),
  ]);
  return {
    sessions: allSessions.map(toSession),
    groups: allGroups.map(toGroup),
    rates: allRates.map(toRate),
  };
}

/** Grupy z postępem programu i najbliższym terminem (do listy grup). */
export async function listGroupsOverview(ownerId: number, now: Date) {
  const [rows, allTopics, allSessions] = await Promise.all([
    listGroups(ownerId),
    db
      .select({ topic: topics })
      .from(topics)
      .innerJoin(courses, eq(courses.id, topics.courseId))
      .where(and(eq(courses.ownerId, ownerId), eq(topics.isActive, true)))
      .then((r) => r.map((x) => x.topic)),
    db
      .select({ session: sessions })
      .from(sessions)
      .innerJoin(groups, eq(groups.id, sessions.groupId))
      .where(eq(groups.ownerId, ownerId))
      .then((r) => r.map((x) => x.session)),
  ]);
  return rows.map(({ group, courseName }) => {
    const courseTopics = allTopics.filter((t) => t.courseId === group.courseId);
    const groupSessions = allSessions.filter((s) => s.groupId === group.id);
    const doneTopicIds = new Set(groupSessions.filter((s) => s.status === "done" && s.topicId).map((s) => s.topicId));
    const nextSession = groupSessions
      .filter((s) => s.status === "planned" && s.startsAt >= now)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
    return {
      group,
      courseName,
      topicsTotal: courseTopics.length,
      topicsDone: courseTopics.filter((t) => doneTopicIds.has(t.id)).length,
      doneHours: groupSessions.filter((s) => s.status === "done").reduce((sum, s) => sum + s.hours, 0),
      nextSession: nextSession ?? null,
    };
  });
}

/** Dane do porównania importowanego planu z bazą (lib/plan-import.ts). */
export async function planImportContext(ownerId: number, universityCode: string, semester: string) {
  const [allCourses, groupRows] = await Promise.all([
    db
      .select({ id: courses.id, name: courses.name })
      .from(courses)
      .where(
        and(
          eq(courses.ownerId, ownerId),
          eq(courses.isActive, true),
          or(eq(courses.universityCode, universityCode), isNull(courses.universityCode)),
        ),
      ),
    db
      .select({ group: groups, courseName: courses.name })
      .from(groups)
      .innerJoin(courses, eq(courses.id, groups.courseId))
      .where(
          and(
            eq(groups.ownerId, ownerId),
            eq(groups.universityCode, universityCode),
            eq(groups.semester, semester),
            eq(groups.isActive, true),
          ),
        ),
  ]);
  const groupIds = groupRows.map((g) => g.group.id);
  const groupSessions = groupIds.length
    ? await db.select().from(sessions).where(inArray(sessions.groupId, groupIds))
    : [];
  return {
    courses: allCourses,
    groups: groupRows.map(({ group, courseName }) => ({
      id: group.id,
      name: group.name,
      courseName,
      universityCode: group.universityCode,
      semester: group.semester,
    })),
    sessions: groupSessions,
  };
}

/** Zarchiwizowane grupy i przedmioty (do przywracania w panelu). */
export async function listArchived(ownerId: number) {
  const [archivedGroups, archivedCourses] = await Promise.all([
    db
      .select({ id: groups.id, name: groups.name, universityCode: groups.universityCode, courseName: courses.name })
      .from(groups)
      .innerJoin(courses, eq(courses.id, groups.courseId))
      .where(and(eq(groups.ownerId, ownerId), eq(groups.isActive, false)))
      .orderBy(asc(groups.name)),
    db
      .select({ id: courses.id, name: courses.name })
      .from(courses)
      .where(and(eq(courses.ownerId, ownerId), eq(courses.isActive, false)))
      .orderBy(asc(courses.name)),
  ]);
  return { groups: archivedGroups, courses: archivedCourses };
}

/** Przedmioty do wyboru przy otwieraniu prezentacji: dla każdej uczelni jej przedmioty + wspólne (bez uczelni). */
export async function coursesByUniversity(ownerId: number) {
  const rows = await db
    .select({ id: courses.id, name: courses.name, universityCode: courses.universityCode })
    .from(courses)
    .where(and(eq(courses.ownerId, ownerId), eq(courses.isActive, true)))
    .orderBy(asc(courses.name));
  const result: Record<string, { id: number; name: string }[]> = {};
  for (const code of ["wsb", "dsw", "pwr"]) {
    result[code] = rows.filter((c) => c.universityCode === code || c.universityCode === null).map(({ id, name }) => ({ id, name }));
  }
  return result;
}

/** Nazwa przedmiotu do publicznej prezentacji (tylko aktywne przedmioty). */
export async function courseName(id: number): Promise<string | null> {
  const [row] = await db
    .select({ name: courses.name })
    .from(courses)
    .where(and(eq(courses.id, id), eq(courses.isActive, true)));
  return row?.name ?? null;
}
