import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { courses, groups, sessions } from "@/db/schema";
import { db } from "./db";
import { groupKey, type PlanDiff } from "./plan-import";

type Ctx = {
  courses: { id: number; name: string }[];
  groups: { id: number; name: string; courseName: string }[];
};

/** Zapisuje różnice z importu planu w jednej transakcji (przedmioty → grupy → zajęcia → aktualizacje). */
export async function applyPlanDiff(
  ownerId: number,
  diff: PlanDiff,
  ctx: Ctx,
  target: { universityCode: string; semester: string },
) {
  return db.transaction(async (tx) => {
    const courseIds = new Map(ctx.courses.map((c) => [c.name.toLowerCase(), c.id]));
    for (const name of diff.newCourses) {
      const [row] = await tx.insert(courses).values({ ownerId, name, universityCode: target.universityCode }).returning({ id: courses.id });
      courseIds.set(name.toLowerCase(), row.id);
    }

    const groupIds = new Map(ctx.groups.map((g) => [groupKey(g.name, g.courseName).toLowerCase(), g.id]));
    for (const g of diff.newGroups) {
      const [row] = await tx
        .insert(groups)
        .values({
          ownerId,
          name: g.name,
          universityCode: target.universityCode,
          courseId: courseIds.get(g.courseName.toLowerCase())!,
          semester: target.semester,
          mode: g.mode,
          shareId: randomBytes(9).toString("base64url"),
        })
        .returning({ id: groups.id });
      groupIds.set(groupKey(g.name, g.courseName).toLowerCase(), row.id);
    }

    if (diff.newSessions.length) {
      await tx
        .insert(sessions)
        .values(
          diff.newSessions.map((r) => ({
            groupId: groupIds.get(groupKey(r.groupName, r.courseName).toLowerCase())!,
            startsAt: r.startsAt,
            hours: r.hours,
            room: r.room,
            notes: r.notes,
          })),
        )
        // Unikalność (grupa, termin) — równoległy import nie zdubluje zajęć.
        .onConflictDoNothing({ target: [sessions.groupId, sessions.startsAt] });
    }

    for (const u of diff.updatedSessions) {
      await tx
        .update(sessions)
        .set({ hours: u.row.hours, room: u.row.room, ...(u.row.notes ? { notes: u.row.notes } : {}) })
        .where(eq(sessions.id, u.id));
    }

    return {
      created: { courses: diff.newCourses.length, groups: diff.newGroups.length, sessions: diff.newSessions.length },
      updated: diff.updatedSessions.length,
    };
  });
}
