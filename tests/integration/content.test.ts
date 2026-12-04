/**
 * Symulator SEO i treści: tabele, autozapis, oddawanie z wersjami i punkty (Postgres). npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("symulator SEO i treści (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let data: typeof import("@/lib/content/data");
  let registry: typeof import("@/lib/content/registry");
  let grade: typeof import("@/lib/content/grade");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, data, registry, grade] = await Promise.all([import("@/lib/db"), import("@/db/schema"), import("@/lib/content/data"), import("@/lib/content/registry"), import("@/lib/content/grade")]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "SEOX", title: "SEO i treści", game: "content" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("przyjmuje grę „content” i tworzy ustawienia z pierwszym presetem", async () => {
    const { s } = await setup();
    const c = await data.contentConfigOf(s.id);
    expect(c.scenarios).toEqual(registry.CONTENT_PRESETS[0].scenarios);
    await data.setContentScenarios(s.id, ["seo-page"]);
    const after = await data.contentConfigOf(s.id);
    expect(after.scenarios).toEqual(["seo-page"]);
    expect(after.rev).toBe(c.rev + 1);
  });

  it("jeden obszar roboczy na gracza i zadanie; autozapis z nieaktualną rewizją jest odrzucany", async () => {
    const { s, p } = await setup();
    const sc = registry.contentScenario("seo-page")!;
    const row = await data.ensureWorkspace(s.id, p.id, sc);
    expect((await data.ensureWorkspace(s.id, p.id, sc)).id).toBe(row.id);
    const changed = { ...sc.start, page: { ...sc.start.page!, title: "nowy" } };
    expect(await data.saveContentDraft(row.id, row.revision, changed)).toBe(row.revision + 1);
    expect(await data.saveContentDraft(row.id, row.revision, sc.start)).toBeNull();
    expect(data.docOf((await data.workspaceOf(p.id, sc.id))!.draft)?.page?.title).toBe("nowy");
    await data.resetContent(row.id, sc.start);
    const reset = (await data.workspaceOf(p.id, sc.id))!;
    expect(data.docOf(reset.draft)?.page?.title).toBe(sc.start.page!.title);
    expect(reset.revision).toBe(row.revision + 2);
  });

  it("oddanie dopisuje wersję, zapisuje ocenę, punkty liczą się w rankingu; usunięcie gry czyści obszary", async () => {
    const { s, p } = await setup();
    const sc = registry.contentScenario("seo-page")!;
    const row = await data.ensureWorkspace(s.id, p.id, sc);
    const g1 = grade.withPublishPenalty(grade.gradeDoc(sc, sc.start), 1, sc.maxPoints);
    const v1 = (await data.publishContent(row, sc.start, { name: "start", description: "" }, g1))!;
    const g2 = grade.withPublishPenalty(grade.gradeDoc(sc, sc.reference), 2, sc.maxPoints);
    const v2 = (await data.publishContent(v1, sc.reference, { name: "wzór", description: "opis" }, g2))!;
    // Nieaktualna rewizja (stara karta) nie nadpisuje.
    expect(await data.publishContent(v1, sc.reference, { name: "stara karta", description: "" }, g2)).toBeNull();
    expect(data.versionsOf(v2).map((v) => [v.n, v.name])).toEqual([
      [1, "start"],
      [2, "wzór"],
    ]);
    expect(v2.publishes).toBe(2);
    expect(v2.grade?.pct).toBe(100);
    expect(g2.points).toBe(90);
    await data.recordContentPoints(s.id, p.id, sc.id, g2, 2);
    const { eq } = await import("drizzle-orm");
    const [answer] = await dbMod.db.select().from(schema.gameAnswers).where(eq(schema.gameAnswers.taskId, `content:${sc.id}`));
    expect([answer.points, answer.score, answer.attempts, answer.status]).toEqual([90, 100, 2, "solved"]);
    const { standingsOf } = await import("@/lib/game/data");
    expect((await standingsOf(s.id, "content")).players.find((x) => x.id === p.id)?.points).toBe(90);
    expect((await data.workspacesOfSession(s.id)).map((w) => [w.scenarioId, w.publishes, w.grade?.points])).toEqual([[sc.id, 2, 90]]);

    await dbMod.db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect(await data.workspaceById(row.id)).toBeNull();
  });

  it("trzyma najwyżej 10 ostatnich wersji", async () => {
    const { s, p } = await setup();
    const sc = registry.contentScenario("seo-article")!;
    let row = await data.ensureWorkspace(s.id, p.id, sc);
    const g = grade.withPublishPenalty(grade.gradeDoc(sc, sc.start), 1, sc.maxPoints);
    for (let i = 1; i <= 12; i++) row = (await data.publishContent(row, sc.start, { name: `v${i}`, description: "" }, g))!;
    const versions = data.versionsOf(row);
    expect(versions.length).toBe(10);
    expect(versions[0].n).toBe(3);
    expect(versions.at(-1)?.n).toBe(12);
    expect(row.publishes).toBe(12);
  });
});
