"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { courses, groups, sessions } from "@/db/schema";
import { requireAuth } from "@/lib/auth-guard";
import { planImportContext } from "@/lib/data";
import { db } from "@/lib/db";
import { diffPlan, groupKey, parseDswPlan, type PlanDiff } from "@/lib/plan-import";
import { UNIVERSITY_CODES } from "@/lib/universities";

const MAX_BYTES = 1_000_000;

const settingsSchema = z.object({
  universityCode: z.enum(UNIVERSITY_CODES),
  semester: z.string().trim().min(1).max(50),
});

export type PreviewState =
  | { stage: "idle"; error?: string }
  | {
      stage: "preview";
      text: string;
      universityCode: string;
      semester: string;
      lecturer: string | null;
      errors: string[];
      summary: {
        newCourses: string[];
        newGroups: PlanDiff["newGroups"];
        newSessions: number;
        newHours: number;
        updated: { when: string; group: string; changes: string[] }[];
        unchanged: number;
        missing: { when: string; group: string }[];
        range: [string, string] | null;
      };
    }
  | { stage: "done"; created: { courses: number; groups: number; sessions: number }; updated: number };

async function computeDiff(text: string, universityCode: string, semester: string) {
  const plan = parseDswPlan(text);
  const ctx = await planImportContext(universityCode, semester);
  const diff = diffPlan(plan.rows, {
    universityCode,
    semester,
    courseNames: ctx.courses.map((c) => c.name),
    groups: ctx.groups,
    sessions: ctx.sessions,
    now: new Date(),
  });
  return { plan, ctx, diff };
}

const whenFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export async function previewPlanImport(_prev: PreviewState, form: FormData): Promise<PreviewState> {
  await requireAuth();
  const settings = settingsSchema.safeParse(Object.fromEntries(form));
  const file = form.get("file");
  if (!settings.success) return { stage: "idle", error: "Wybierz uczelnię i podaj semestr." };
  if (!(file instanceof File) || file.size === 0) return { stage: "idle", error: "Wybierz plik CSV z planem." };
  if (file.size > MAX_BYTES) return { stage: "idle", error: "Plik jest za duży (limit 1 MB)." };

  const text = await file.text();
  const { plan, ctx, diff } = await computeDiff(text, settings.data.universityCode, settings.data.semester);
  if (plan.rows.length === 0) {
    return { stage: "idle", error: "Nie znalazłem w pliku żadnych zajęć. Czy to eksport „Plan dla prowadzącego”?" };
  }
  const groupName = (id: number) => ctx.groups.find((g) => g.id === id)?.name ?? "?";
  const times = plan.rows.map((r) => r.startsAt.getTime());
  return {
    stage: "preview",
    text,
    ...settings.data,
    lecturer: plan.lecturer,
    errors: plan.errors,
    summary: {
      newCourses: diff.newCourses,
      newGroups: diff.newGroups,
      newSessions: diff.newSessions.length,
      newHours: diff.newSessions.reduce((s, r) => s + r.hours, 0),
      updated: diff.updatedSessions.map((u) => ({ when: whenFmt.format(u.row.startsAt), group: u.row.groupName, changes: u.changes })),
      unchanged: diff.unchanged,
      missing: diff.missingFromPlan.map((s) => ({ when: whenFmt.format(s.startsAt), group: groupName(s.groupId) })),
      range: times.length
        ? [whenFmt.format(new Date(Math.min(...times))), whenFmt.format(new Date(Math.max(...times)))]
        : null,
    },
  };
}

export async function applyPlanImport(_prev: PreviewState, form: FormData): Promise<PreviewState> {
  await requireAuth();
  const input = settingsSchema.extend({ text: z.string().min(1).max(MAX_BYTES) }).parse(Object.fromEntries(form));
  // Diff liczony od nowa na serwerze — nie ufamy podsumowaniu z przeglądarki.
  const { ctx, diff } = await computeDiff(input.text, input.universityCode, input.semester);

  const result = await db.transaction(async (tx) => {
    const courseIds = new Map(ctx.courses.map((c) => [c.name.toLowerCase(), c.id]));
    for (const name of diff.newCourses) {
      const [row] = await tx.insert(courses).values({ name }).returning({ id: courses.id });
      courseIds.set(name.toLowerCase(), row.id);
    }

    const groupIds = new Map(ctx.groups.map((g) => [groupKey(g.name, g.courseName).toLowerCase(), g.id]));
    for (const g of diff.newGroups) {
      const [row] = await tx
        .insert(groups)
        .values({
          name: g.name,
          universityCode: input.universityCode,
          courseId: courseIds.get(g.courseName.toLowerCase())!,
          semester: input.semester,
          mode: g.mode,
          shareId: randomBytes(9).toString("base64url"),
        })
        .returning({ id: groups.id });
      groupIds.set(groupKey(g.name, g.courseName).toLowerCase(), row.id);
    }

    if (diff.newSessions.length) {
      await tx.insert(sessions).values(
        diff.newSessions.map((r) => ({
          groupId: groupIds.get(groupKey(r.groupName, r.courseName).toLowerCase())!,
          startsAt: r.startsAt,
          hours: r.hours,
          room: r.room,
          notes: r.notes,
        })),
      );
    }

    for (const u of diff.updatedSessions) {
      await tx.update(sessions).set({ hours: u.row.hours, room: u.row.room, ...(u.row.notes ? { notes: u.row.notes } : {}) }).where(eq(sessions.id, u.id));
    }

    return {
      created: { courses: diff.newCourses.length, groups: diff.newGroups.length, sessions: diff.newSessions.length },
      updated: diff.updatedSessions.length,
    };
  });

  revalidatePath("/panel", "layout");
  return { stage: "done", ...result };
}
