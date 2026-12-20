import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { tests, testSubmissions } from "@/db/schema";
import { db } from "@/lib/db";
import type { Answers, Overrides, Question } from "./model";

export type TestRow = typeof tests.$inferSelect;
export type SubmissionRow = typeof testSubmissions.$inferSelect;

export const newShareId = () => randomBytes(9).toString("base64url");
export const newToken = () => randomBytes(18).toString("base64url");

export async function testsOf(ownerId: number) {
  const rows = await db.select().from(tests).where(eq(tests.ownerId, ownerId)).orderBy(desc(tests.createdAt));
  if (!rows.length) return [];
  const counts = await db
    .select({ testId: testSubmissions.testId, n: count() })
    .from(testSubmissions)
    .where(
      inArray(
        testSubmissions.testId,
        rows.map((r) => r.id),
      ),
    )
    .groupBy(testSubmissions.testId);
  return rows.map((r) => ({ ...r, submissions: counts.find((c) => c.testId === r.id)?.n ?? 0 }));
}

export async function ownTest(ownerId: number, id: number): Promise<TestRow | null> {
  const [row] = await db
    .select()
    .from(tests)
    .where(and(eq(tests.id, id), eq(tests.ownerId, ownerId)));
  return row ?? null;
}

export async function testByShareId(shareId: string): Promise<TestRow | null> {
  const [row] = await db.select().from(tests).where(eq(tests.shareId, shareId));
  return row ?? null;
}

export async function createTest(ownerId: number, input: { title: string; intro: string; universityCode: string; questions: Question[] }): Promise<number> {
  const [row] = await db
    .insert(tests)
    .values({ ownerId, shareId: newShareId(), ...input })
    .returning({ id: tests.id });
  return row.id;
}

export async function updateTest(ownerId: number, id: number, patch: Partial<Pick<TestRow, "title" | "intro" | "universityCode" | "isOpen" | "showHints" | "showResults" | "questions">>) {
  await db
    .update(tests)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(tests.id, id), eq(tests.ownerId, ownerId)));
}

export async function deleteTest(ownerId: number, id: number) {
  await db.delete(tests).where(and(eq(tests.id, id), eq(tests.ownerId, ownerId)));
}

export async function submissionsOf(testId: number): Promise<SubmissionRow[]> {
  return db.select().from(testSubmissions).where(eq(testSubmissions.testId, testId)).orderBy(asc(testSubmissions.createdAt));
}

export async function addSubmission(testId: number, input: { name: string; answers: Answers; hintsUsed: string[] }): Promise<string> {
  const token = newToken();
  await db.insert(testSubmissions).values({ testId, token, ...input });
  return token;
}

export async function submissionByToken(testId: number, token: string): Promise<SubmissionRow | null> {
  const [row] = await db
    .select()
    .from(testSubmissions)
    .where(and(eq(testSubmissions.testId, testId), eq(testSubmissions.token, token)));
  return row ?? null;
}

/** Ręczna ocena pytania (null = wróć do oceny z klucza). Tylko odpowiedzi do testu, który należy do prowadzącego. */
export async function setOverride(testId: number, submissionId: number, questionId: string, share: number | null) {
  const [row] = await db
    .select({ overrides: testSubmissions.overrides })
    .from(testSubmissions)
    .where(and(eq(testSubmissions.id, submissionId), eq(testSubmissions.testId, testId)));
  if (!row) return;
  const next: Overrides = { ...row.overrides };
  if (share === null) delete next[questionId];
  else next[questionId] = share;
  await db
    .update(testSubmissions)
    .set({ overrides: next })
    .where(and(eq(testSubmissions.id, submissionId), eq(testSubmissions.testId, testId)));
}

export async function deleteSubmission(testId: number, submissionId: number) {
  await db.delete(testSubmissions).where(and(eq(testSubmissions.id, submissionId), eq(testSubmissions.testId, testId)));
}
