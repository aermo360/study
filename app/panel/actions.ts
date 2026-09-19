"use server";

import { randomBytes } from "node:crypto";
import { and, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { courses, groups, rates, sessions, topics } from "@/db/schema";
import { requireAuth } from "@/lib/auth-guard";
import { toSession, toTopic } from "@/lib/data";
import { db } from "@/lib/db";
import { UNIVERSITY_CODES } from "@/lib/universities";
import { planSeries, unscheduledTopics } from "@/lib/teaching";
import { warsawLocalToUtc } from "@/lib/time";

const id = z.coerce.number().int().positive();
const text = (maxLen = 200) => z.string().trim().min(1).max(maxLen);
const optionalText = (maxLen = 200) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .transform((v) => v || null);
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const deckSlug = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]*$/)
  .transform((v) => v || null);

function parse<T extends z.ZodType>(schema: T, form: FormData): z.infer<T> {
  return schema.parse(Object.fromEntries(form));
}

function done(path = "/panel") {
  revalidatePath("/panel", "layout");
  revalidatePath("/g", "layout");
  if (path) redirect(path);
}

// ---- Stawki ----------------------------------------------------------------

export async function createRate(form: FormData) {
  await requireAuth();
  const input = parse(
    z.object({
      universityCode: z.enum(UNIVERSITY_CODES),
      rate: z.string().trim().regex(/^\d+([.,]\d{1,2})?$/),
      validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    form,
  );
  const rateGrosze = Math.round(Number(input.rate.replace(",", ".")) * 100);
  await db
    .insert(rates)
    .values({ universityCode: input.universityCode, rateGrosze, validFrom: input.validFrom })
    .onConflictDoUpdate({ target: [rates.universityCode, rates.validFrom], set: { rateGrosze } });
  done("/panel/rates");
}

// ---- Przedmioty i tematy ---------------------------------------------------

// Pusta wartość = przedmiot wspólny dla wszystkich uczelni.
const optionalUniversity = z
  .union([z.enum(UNIVERSITY_CODES), z.literal("")])
  .transform((v) => (v === "" ? null : v));

export async function createCourse(form: FormData) {
  await requireAuth();
  const input = parse(z.object({ name: text(), universityCode: optionalUniversity }), form);
  const [course] = await db.insert(courses).values(input).returning({ id: courses.id });
  done(`/panel/courses/${course.id}`);
}

export async function renameCourse(courseId: number, form: FormData) {
  await requireAuth();
  const input = parse(z.object({ name: text(), universityCode: optionalUniversity }), form);
  await db.update(courses).set(input).where(eq(courses.id, id.parse(courseId)));
  done(`/panel/courses/${courseId}`);
}

export async function archiveCourse(courseId: number) {
  await requireAuth();
  await db.update(courses).set({ isActive: false }).where(eq(courses.id, id.parse(courseId)));
  done("/panel/courses");
}

export async function addTopics(courseId: number, form: FormData) {
  await requireAuth();
  const cid = id.parse(courseId);
  // Jedna linia = jeden temat; pozwala wkleić cały program przedmiotu naraz.
  const { titles } = parse(z.object({ titles: z.string().max(20_000) }), form);
  const lines = titles
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return done(`/panel/courses/${cid}`);
  const [{ last }] = await db
    .select({ last: max(topics.position) })
    .from(topics)
    .where(eq(topics.courseId, cid));
  const start = (last ?? 0) + 1;
  await db.insert(topics).values(lines.map((title, i) => ({ courseId: cid, title, position: start + i })));
  done(`/panel/courses/${cid}`);
}

export async function updateTopic(topicId: number, form: FormData) {
  await requireAuth();
  const input = parse(z.object({ title: text(), position: z.coerce.number().int().min(0), deckSlug }), form);
  const [topic] = await db.update(topics).set(input).where(eq(topics.id, id.parse(topicId))).returning();
  if (!topic) notFound();
  done(`/panel/courses/${topic.courseId}`);
}

export async function archiveTopic(topicId: number) {
  await requireAuth();
  const [topic] = await db
    .update(topics)
    .set({ isActive: false })
    .where(eq(topics.id, id.parse(topicId)))
    .returning();
  if (!topic) notFound();
  done(`/panel/courses/${topic.courseId}`);
}

// ---- Grupy -----------------------------------------------------------------

export async function createGroup(form: FormData) {
  await requireAuth();
  const input = parse(
    z.object({
      name: text(),
      universityCode: z.enum(UNIVERSITY_CODES),
      courseId: id,
      semester: text(50),
      mode: z.enum(["stacjonarne", "niestacjonarne", "online"]),
    }),
    form,
  );
  const shareId = randomBytes(9).toString("base64url");
  const [group] = await db
    .insert(groups)
    .values({ ...input, shareId })
    .returning({ id: groups.id });
  done(`/panel/groups/${group.id}`);
}

export async function archiveGroup(groupId: number) {
  await requireAuth();
  await db.update(groups).set({ isActive: false }).where(eq(groups.id, id.parse(groupId)));
  done("/panel/groups");
}

export async function restoreGroup(groupId: number) {
  await requireAuth();
  await db.update(groups).set({ isActive: true }).where(eq(groups.id, id.parse(groupId)));
  done(`/panel/groups/${groupId}`);
}

export async function restoreCourse(courseId: number) {
  await requireAuth();
  await db.update(courses).set({ isActive: true }).where(eq(courses.id, id.parse(courseId)));
  done(`/panel/courses/${courseId}`);
}

// ---- Zajęcia ---------------------------------------------------------------

export async function addSessionSeries(groupId: number, form: FormData) {
  await requireAuth();
  const gid = id.parse(groupId);
  const input = parse(
    z.object({
      firstStartsAt: localDateTime,
      intervalDays: z.coerce.number().int().min(1).max(60),
      count: z.coerce.number().int().min(1).max(40),
      hours: z.coerce.number().int().min(1).max(12),
      room: optionalText(100),
      assignTopics: z.literal("on").optional(),
    }),
    form,
  );
  const [group] = await db.select().from(groups).where(eq(groups.id, gid));
  if (!group) throw new Error("Nie ma takiej grupy");

  let topicPool: ReturnType<typeof toTopic>[] = [];
  if (input.assignTopics) {
    const [courseTopics, groupSessions] = await Promise.all([
      db
        .select()
        .from(topics)
        .where(and(eq(topics.courseId, group.courseId), eq(topics.isActive, true))),
      db.select().from(sessions).where(eq(sessions.groupId, gid)),
    ]);
    topicPool = unscheduledTopics(
      { id: String(gid), universityId: group.universityCode, courseId: String(group.courseId) },
      courseTopics.map(toTopic),
      groupSessions.map(toSession),
    );
  }

  const planned = planSeries(
    {
      groupId: String(gid),
      firstStartsAt: warsawLocalToUtc(input.firstStartsAt),
      intervalDays: input.intervalDays,
      count: input.count,
      hours: input.hours,
    },
    topicPool,
  );
  await db.insert(sessions).values(
    planned.map((s) => ({
      groupId: gid,
      startsAt: s.startsAt,
      hours: s.hours,
      room: input.room,
      topicId: s.topicId ? Number(s.topicId) : null,
    })),
  );
  done(`/panel/groups/${gid}`);
}

export async function updateSession(sessionId: number, form: FormData) {
  await requireAuth();
  const input = parse(
    z.object({
      startsAt: localDateTime,
      hours: z.coerce.number().int().min(1).max(12),
      room: optionalText(100),
      topicId: z
        .string()
        .transform((v) => (v ? Number(v) : null))
        .pipe(z.number().int().positive().nullable()),
      status: z.enum(["planned", "done", "cancelled"]),
      notes: optionalText(2000),
    }),
    form,
  );
  const [row] = await db
    .update(sessions)
    .set({ ...input, startsAt: warsawLocalToUtc(input.startsAt) })
    .where(eq(sessions.id, id.parse(sessionId)))
    .returning({ groupId: sessions.groupId });
  if (!row) notFound();
  done(`/panel/groups/${row.groupId}`);
}

/** Szybka zmiana statusu z pulpitu (bez przekierowania). */
export async function setSessionStatus(sessionId: number, status: "planned" | "done" | "cancelled") {
  await requireAuth();
  const parsedStatus = z.enum(["planned", "done", "cancelled"]).parse(status);
  await db
    .update(sessions)
    .set({ status: parsedStatus })
    .where(eq(sessions.id, id.parse(sessionId)));
  done("");
}
