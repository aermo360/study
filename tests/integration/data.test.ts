/**
 * Testy integracyjne na prawdziwym Postgresie. Uruchamiane, gdy TEST_DATABASE_URL wskazuje
 * na bazę testową (lokalnie: npm run test:db, w CI: usługa postgres). Baza jest czyszczona.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("data layer (Postgres)", () => {
  let data: typeof import("@/lib/data");
  let apply: typeof import("@/lib/plan-apply");
  let planImport: typeof import("@/lib/plan-import");
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [data, apply, planImport, dbMod, schema] = await Promise.all([
      import("@/lib/data"),
      import("@/lib/plan-apply"),
      import("@/lib/plan-import"),
      import("@/lib/db"),
      import("@/db/schema"),
    ]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE sessions, groups, topics, courses, rates RESTART IDENTITY CASCADE`);
    await dbMod.db.execute(sql`DELETE FROM users WHERE id <> 1`);
    await dbMod.db.execute(
      sql`INSERT INTO users (id, email, role) VALUES (2, 'kolega@example.com', 'member') ON CONFLICT (id) DO NOTHING`,
    );
  });

  const PLAN = [
    "Plan dla prowadzacego: mgr Test;;;;;;;;;",
    "Data Zajec: 2030.10.07 poniedzialek ;;;;;;;;;",
    ";10:45;12:15;2h00m;G1 CwS;AI w marketingu;S47 313;;;",
    ";12:30;14:00;2h00m;G1 CwS;AI w marketingu;S47 313;;;",
    "Data Zajec: 2030.10.08 wtorek ;;;;;;;;;",
    ";9:00;10:30;2h00m;G2 CwN;Analityka;;;Distance learning;",
  ].join("\n");

  const OWNER = 1;
  const MEMBER = 2;

  async function importPlan(text: string, ownerId = OWNER) {
    const plan = planImport.parseDswPlan(text);
    const ctx = await data.planImportContext(ownerId, "dsw", "2030/31 Z");
    const diff = planImport.diffPlan(plan.rows, {
      universityCode: "dsw",
      semester: "2030/31 Z",
      courseNames: ctx.courses.map((c) => c.name),
      groups: ctx.groups,
      sessions: ctx.sessions,
      now: new Date("2030-01-01T00:00:00Z"),
    });
    return { diff, result: await apply.applyPlanDiff(ownerId, diff, ctx, { universityCode: "dsw", semester: "2030/31 Z" }) };
  }

  it("imports a plan and re-import is idempotent", async () => {
    const first = await importPlan(PLAN);
    expect(first.result.created).toEqual({ courses: 2, groups: 2, sessions: 3 });
    const second = await importPlan(PLAN);
    expect(second.diff.newSessions).toHaveLength(0);
    expect(second.diff.unchanged).toBe(3);
    const all = await dbMod.db.select().from(schema.sessions);
    expect(all).toHaveLength(3);
    expect(all.find((s) => s.room === "online")).toBeTruthy();
    const cs = await dbMod.db.select().from(schema.courses);
    expect(cs.every((c) => c.universityCode === "dsw")).toBe(true);
    const byUni = await data.coursesByUniversity(OWNER);
    expect(byUni.dsw.map((c) => c.name).sort()).toEqual(["AI w marketingu", "Analityka"]);
    expect(byUni.wsb).toEqual([]);
  });

  it("updates room changes on re-import", async () => {
    await importPlan(PLAN);
    const { diff, result } = await importPlan(PLAN.replace(";12:30;14:00;2h00m;G1 CwS;AI w marketingu;S47 313", ";12:30;14:00;2h00m;G1 CwS;AI w marketingu;F14 C5"));
    expect(diff.updatedSessions[0].changes).toEqual(["sala S47 313 → F14 C5"]);
    expect(result.updated).toBe(1);
  });

  it("rejects duplicate sessions at the database level", async () => {
    await importPlan(PLAN);
    const [s] = await dbMod.db.select().from(schema.sessions).limit(1);
    await expect(
      dbMod.db.insert(schema.sessions).values({ groupId: s.groupId, startsAt: s.startsAt, hours: 2 }),
    ).rejects.toThrow();
  });

  it("hides archived groups from the dashboard lists", async () => {
    await importPlan(PLAN);
    const from = new Date("2030-10-01T00:00:00Z");
    const to = new Date("2030-10-31T00:00:00Z");
    expect(await data.sessionsBetween(OWNER, from, to)).toHaveLength(3);
    const { eq } = await import("drizzle-orm");
    await dbMod.db.update(schema.groups).set({ isActive: false }).where(eq(schema.groups.name, "G1 CwS"));
    expect(await data.sessionsBetween(OWNER, from, to)).toHaveLength(1);
    expect(await data.overdueSessions(OWNER, new Date("2030-12-01T00:00:00Z"))).toHaveLength(1);
    expect((await data.listArchived(OWNER)).groups.map((g) => g.name)).toEqual(["G1 CwS"]);
  });

  it("keeps every account's data separate (clean account sees nothing of the owner's)", async () => {
    await importPlan(PLAN);
    await dbMod.db.insert(schema.rates).values({ ownerId: OWNER, universityCode: "dsw", rateGrosze: 15000, validFrom: "2030-01-01" });
    const from = new Date("2030-10-01T00:00:00Z");
    const to = new Date("2030-10-31T00:00:00Z");
    const now = new Date("2030-12-01T00:00:00Z");

    expect(await data.listCourses(MEMBER)).toEqual([]);
    expect(await data.listGroups(MEMBER)).toEqual([]);
    expect(await data.listGroupsOverview(MEMBER, now)).toEqual([]);
    expect(await data.listRates(MEMBER)).toEqual([]);
    expect(await data.sessionsBetween(MEMBER, from, to)).toEqual([]);
    expect(await data.overdueSessions(MEMBER, now)).toEqual([]);
    const inputs = await data.earningsInputs(MEMBER);
    expect([inputs.sessions, inputs.groups, inputs.rates]).toEqual([[], [], []]);
    const [ownerGroup] = await data.listGroups(OWNER);
    expect(await data.getGroup(MEMBER, ownerGroup.group.id)).toBeNull();
    expect(await data.getCourse(MEMBER, ownerGroup.group.courseId)).toBeNull();

    // Ten sam plan zaimportowany przez kolegę tworzy jego własne przedmioty i grupy, bez łączenia z cudzymi.
    const member = await importPlan(PLAN, MEMBER);
    expect(member.result.created).toEqual({ courses: 2, groups: 2, sessions: 3 });
    expect(await data.sessionsBetween(MEMBER, from, to)).toHaveLength(3);
    expect(await data.sessionsBetween(OWNER, from, to)).toHaveLength(3);
    expect((await data.earningsInputs(OWNER)).rates).toHaveLength(1);
  });
});
