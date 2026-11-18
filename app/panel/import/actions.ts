"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { planImportContext } from "@/lib/data";
import { applyPlanDiff } from "@/lib/plan-apply";
import { decodePlanFile, diffPlan, parseDswPlan, type PlanDiff } from "@/lib/plan-import";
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

async function computeDiff(ownerId: number, text: string, universityCode: string, semester: string) {
  const plan = parseDswPlan(text);
  const ctx = await planImportContext(ownerId, universityCode, semester);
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
  const user = await requireUser();
  const settings = settingsSchema.safeParse(Object.fromEntries(form));
  const file = form.get("file");
  if (!settings.success) return { stage: "idle", error: "Wybierz uczelnię i podaj semestr." };
  if (!(file instanceof File) || file.size === 0) return { stage: "idle", error: "Wybierz plik CSV z planem." };
  if (file.size > MAX_BYTES) return { stage: "idle", error: "Plik jest za duży (limit 1 MB)." };

  const text = decodePlanFile(new Uint8Array(await file.arrayBuffer()));
  const { plan, ctx, diff } = await computeDiff(user.id, text, settings.data.universityCode, settings.data.semester);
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
  const user = await requireUser();
  const input = settingsSchema.extend({ text: z.string().min(1).max(MAX_BYTES) }).parse(Object.fromEntries(form));
  // Diff liczony od nowa na serwerze — nie ufamy podsumowaniu z przeglądarki.
  const { ctx, diff } = await computeDiff(user.id, input.text, input.universityCode, input.semester);

  const result = await applyPlanDiff(user.id, diff, ctx, input);

  revalidatePath("/panel", "layout");
  return { stage: "done", ...result };
}
