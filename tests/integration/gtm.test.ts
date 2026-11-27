/**
 * Symulator Menedżera tagów: tabele, autozapis, publikacja z wersjami i punkty (Postgres). npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("symulator Menedżera tagów (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let data: typeof import("@/lib/gtm/data");
  let registry: typeof import("@/lib/gtm/scenarios/registry");
  let grade: typeof import("@/lib/gtm/grade");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, data, registry, grade] = await Promise.all([import("@/lib/db"), import("@/db/schema"), import("@/lib/gtm/data"), import("@/lib/gtm/scenarios/registry"), import("@/lib/gtm/grade")]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "GTMX", title: "Tagi", game: "gtm" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("przyjmuje grę „gtm” i tworzy ustawienia z pierwszym presetem", async () => {
    const { s } = await setup();
    const c = await data.gtmConfigOf(s.id);
    expect(c.scenarios).toEqual(registry.GTM_PRESETS[0].scenarios);
    await data.setGtmScenarios(s.id, ["gtm-utm-lumi"]);
    const after = await data.gtmConfigOf(s.id);
    expect(after.scenarios).toEqual(["gtm-utm-lumi"]);
    expect(after.rev).toBe(c.rev + 1);
  });

  it("jeden obszar roboczy na gracza i zadanie; autozapis z nieaktualną rewizją jest odrzucany", async () => {
    const { s, p } = await setup();
    const sc = registry.gtmScenario("gtm-meta-szprycha")!;
    const row = await data.ensureWorkspace(s.id, p.id, sc);
    expect((await data.ensureWorkspace(s.id, p.id, sc)).id).toBe(row.id);
    const changed = { ...sc.start, container: { ...sc.start.container, name: "nowa" } };
    expect(await data.saveGtmDraft(row.id, row.revision, changed)).toBe(row.revision + 1);
    expect(await data.saveGtmDraft(row.id, row.revision, sc.start)).toBeNull();
    expect(data.docOf((await data.workspaceOf(p.id, sc.id))!.draft)?.container.name).toBe("nowa");
  });

  it("publikacja dopisuje wersję, zapisuje ocenę, punkty liczą się w rankingu; usunięcie gry czyści obszary", async () => {
    const { s, p } = await setup();
    const sc = registry.gtmScenario("gtm-meta-szprycha")!;
    const row = await data.ensureWorkspace(s.id, p.id, sc);
    const g1 = grade.withPublishPenalty(grade.gradeDoc(sc, sc.start), 1, sc.maxPoints);
    const v1 = (await data.publishGtm(row, sc.start, { name: "pusta", description: "" }, g1))!;
    const g2 = grade.withPublishPenalty(grade.gradeDoc(sc, sc.reference), 2, sc.maxPoints);
    const v2 = (await data.publishGtm(v1, sc.reference, { name: "wzór", description: "opis" }, g2))!;
    expect(await data.publishGtm(v1, sc.reference, { name: "stara karta", description: "" }, g2)).toBeNull();
    expect(data.versionsOf(v2).map((v) => [v.n, v.name])).toEqual([
      [1, "pusta"],
      [2, "wzór"],
    ]);
    expect(v2.publishes).toBe(2);
    expect(g2.points).toBe(90);
    await data.recordGtmPoints(s.id, p.id, sc.id, g2, 2);
    const { standingsOf } = await import("@/lib/game/data");
    expect((await standingsOf(s.id, "gtm")).players.find((x) => x.id === p.id)?.points).toBe(90);

    const { eq } = await import("drizzle-orm");
    await dbMod.db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect(await data.workspaceById(row.id)).toBeNull();
  });
});
