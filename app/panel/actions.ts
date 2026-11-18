"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { courses, groups, rates, sessions, topics } from "@/db/schema";
import { requireUser } from "@/lib/auth-guard";
import { toSession, toTopic } from "@/lib/data";
import { canSeeDeck } from "@/lib/deck-library";
import { getDeck } from "@/lib/decks";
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

/** Podzapytania „rekordy tego użytkownika” — każda zmiana dotyka tylko własnych danych. */
const ownCourseIds = (ownerId: number) => db.select({ id: courses.id }).from(courses).where(eq(courses.ownerId, ownerId));
const ownGroupIds = (ownerId: number) => db.select({ id: groups.id }).from(groups).where(eq(groups.ownerId, ownerId));

async function assertOwnCourse(ownerId: number, courseId: number) {
  const [row] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.ownerId, ownerId)));
  if (!row) notFound();
}

function done(path = "/panel") {
  revalidatePath("/panel", "layout");
  revalidatePath("/g", "layout");
  if (path) redirect(path);
}

// ---- Stawki ----------------------------------------------------------------

export async function createRate(form: FormData) {
  const user = await requireUser();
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
    .values({ ownerId: user.id, universityCode: input.universityCode, rateGrosze, validFrom: input.validFrom })
    .onConflictDoUpdate({ target: [rates.ownerId, rates.universityCode, rates.validFrom], set: { rateGrosze } });
  done("/panel/rates");
}

// ---- Przedmioty i tematy ---------------------------------------------------

// Pusta wartość = przedmiot wspólny dla wszystkich uczelni.
const optionalUniversity = z
  .union([z.enum(UNIVERSITY_CODES), z.literal("")])
  .transform((v) => (v === "" ? null : v));

export async function createCourse(form: FormData) {
  const user = await requireUser();
  const input = parse(z.object({ name: text(), universityCode: optionalUniversity }), form);
  const [course] = await db
    .insert(courses)
    .values({ ...input, ownerId: user.id })
    .returning({ id: courses.id });
  done(`/panel/courses/${course.id}`);
}

export async function renameCourse(courseId: number, form: FormData) {
  const user = await requireUser();
  const input = parse(z.object({ name: text(), universityCode: optionalUniversity }), form);
  await db
    .update(courses)
    .set(input)
    .where(and(eq(courses.id, id.parse(courseId)), eq(courses.ownerId, user.id)));
  done(`/panel/courses/${courseId}`);
}

export async function archiveCourse(courseId: number) {
  const user = await requireUser();
  await db
    .update(courses)
    .set({ isActive: false })
    .where(and(eq(courses.id, id.parse(courseId)), eq(courses.ownerId, user.id)));
  done("/panel/courses");
}

export async function addTopics(courseId: number, form: FormData) {
  const user = await requireUser();
  const cid = id.parse(courseId);
  await assertOwnCourse(user.id, cid);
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
  const user = await requireUser();
  const input = parse(z.object({ title: text(), position: z.coerce.number().int().min(0), deckSlug }), form);
  // Do tematu wolno przypiąć tylko własną prezentację (canSeeDeck); cudza lub nieistniejąca = bez prezentacji.
  const deck = input.deckSlug ? await getDeck(input.deckSlug) : null;
  const values = { ...input, deckSlug: deck && canSeeDeck(deck, user) ? deck.slug : null };
  const [topic] = await db
    .update(topics)
    .set(values)
    .where(and(eq(topics.id, id.parse(topicId)), inArray(topics.courseId, ownCourseIds(user.id))))
    .returning();
  if (!topic) notFound();
  done(`/panel/courses/${topic.courseId}`);
}

export async function archiveTopic(topicId: number) {
  const user = await requireUser();
  const [topic] = await db
    .update(topics)
    .set({ isActive: false })
    .where(and(eq(topics.id, id.parse(topicId)), inArray(topics.courseId, ownCourseIds(user.id))))
    .returning();
  if (!topic) notFound();
  done(`/panel/courses/${topic.courseId}`);
}

// ---- Grupy -----------------------------------------------------------------

export async function createGroup(form: FormData) {
  const user = await requireUser();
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
  await assertOwnCourse(user.id, input.courseId);
  const shareId = randomBytes(9).toString("base64url");
  const [group] = await db
    .insert(groups)
    .values({ ...input, ownerId: user.id, shareId })
    .returning({ id: groups.id });
  done(`/panel/groups/${group.id}`);
}

export async function archiveGroup(groupId: number) {
  const user = await requireUser();
  await db
    .update(groups)
    .set({ isActive: false })
    .where(and(eq(groups.id, id.parse(groupId)), eq(groups.ownerId, user.id)));
  done("/panel/groups");
}

export async function restoreGroup(groupId: number) {
  const user = await requireUser();
  await db
    .update(groups)
    .set({ isActive: true })
    .where(and(eq(groups.id, id.parse(groupId)), eq(groups.ownerId, user.id)));
  done(`/panel/groups/${groupId}`);
}

export async function restoreCourse(courseId: number) {
  const user = await requireUser();
  await db
    .update(courses)
    .set({ isActive: true })
    .where(and(eq(courses.id, id.parse(courseId)), eq(courses.ownerId, user.id)));
  done(`/panel/courses/${courseId}`);
}

// ---- Zajęcia ---------------------------------------------------------------

export async function addSessionSeries(groupId: number, form: FormData) {
  const user = await requireUser();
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
  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.id, gid), eq(groups.ownerId, user.id)));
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
  const user = await requireUser();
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
  if (input.topicId !== null) {
    const [own] = await db
      .select({ id: topics.id })
      .from(topics)
      .where(and(eq(topics.id, input.topicId), inArray(topics.courseId, ownCourseIds(user.id))));
    if (!own) notFound();
  }
  const [row] = await db
    .update(sessions)
    .set({ ...input, startsAt: warsawLocalToUtc(input.startsAt) })
    .where(and(eq(sessions.id, id.parse(sessionId)), inArray(sessions.groupId, ownGroupIds(user.id))))
    .returning({ groupId: sessions.groupId });
  if (!row) notFound();
  done(`/panel/groups/${row.groupId}`);
}

/** Szybka zmiana statusu z pulpitu (bez przekierowania). */
export async function setSessionStatus(sessionId: number, status: "planned" | "done" | "cancelled") {
  const user = await requireUser();
  const parsedStatus = z.enum(["planned", "done", "cancelled"]).parse(status);
  await db
    .update(sessions)
    .set({ status: parsedStatus })
    .where(and(eq(sessions.id, id.parse(sessionId)), inArray(sessions.groupId, ownGroupIds(user.id))));
  done("");
}
