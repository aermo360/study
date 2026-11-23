/**
 * Gra: ograniczenia w bazie (Postgres). Uruchamiane przez npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("gra (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema] = await Promise.all([import("@/lib/db"), import("@/db/schema")]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "ABCD", title: "Test" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "Divy", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("nie pozwala na dwa takie same nicki w grze (bez względu na wielkość liter)", async () => {
    const { s, t } = await setup();
    await expect(
      dbMod.db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "OLA", emoji: "😎", tokenHash: "c", pinHash: "d" }),
    ).rejects.toThrow();
  });

  it("trzyma jedną odpowiedź na zadanie i gracza", async () => {
    const { p } = await setup();
    await dbMod.db.insert(schema.gameAnswers).values({ playerId: p.id, taskId: "w1-warstwy" });
    const again = await dbMod.db.insert(schema.gameAnswers).values({ playerId: p.id, taskId: "w1-warstwy" }).onConflictDoNothing().returning();
    expect(again).toHaveLength(0);
  });

  it("pilnuje zakresu podpowiedzi i czasu gry", async () => {
    const { p } = await setup();
    await expect(dbMod.db.insert(schema.gameAnswers).values({ playerId: p.id, taskId: "x", hintsUsed: 3 })).rejects.toThrow();
    await expect(dbMod.db.insert(schema.gameSessions).values({ ownerId: 1, code: "ZZZZ", title: "x", durationMin: 1 })).rejects.toThrow();
  });

  it("usuwa grę razem z drużynami, graczami, odpowiedziami, kartami i zdarzeniami", async () => {
    const { db } = dbMod;
    const { eq } = await import("drizzle-orm");
    const { s, t, p } = await setup();
    await db.insert(schema.gameAnswers).values({ playerId: p.id, taskId: "w1-warstwy" });
    await db.insert(schema.gameCards).values({ teamId: t.id, kind: "comic", earnedBy: p.id });
    await db.insert(schema.gameEvents).values({ sessionId: s.id, message: "hej", kind: "join" });
    await db.insert(schema.gameMessages).values([
      { sessionId: s.id, teamId: t.id, playerId: p.id, text: "do drużyny" },
      { sessionId: s.id, teamId: null, playerId: p.id, text: "do wszystkich" },
    ]);
    await db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect(await db.select().from(schema.gamePlayers)).toHaveLength(0);
    expect(await db.select().from(schema.gameAnswers)).toHaveLength(0);
    expect(await db.select().from(schema.gameCards)).toHaveLength(0);
    expect(await db.select().from(schema.gameEvents)).toHaveLength(0);
    expect(await db.select().from(schema.gameMessages)).toHaveLength(0);
  });

  it("nowa gra jest domyślnie grą HTML z włączonym czatem; nieznana gra jest odrzucana", async () => {
    const { s, p } = await setup();
    expect(s.game).toBe("html");
    expect(s.chatEnabled).toBe(true);
    expect(p.muted).toBe(false);
    const [seo] = await dbMod.db.insert(schema.gameSessions).values({ ownerId: 1, code: "SEOO", title: "SEO", game: "seo" }).returning();
    expect(seo.game).toBe("seo");
    await expect(dbMod.db.insert(schema.gameSessions).values({ ownerId: 1, code: "QQQQ", title: "x", game: "php" })).rejects.toThrow();
  });

  it("drużyny: domyślnie ustala prowadzący, tryb i limit mają ograniczenia", async () => {
    const { s } = await setup();
    expect(s.teamMode).toBe("fixed");
    expect(s.maxTeams).toBe(8);
    const { eq } = await import("drizzle-orm");
    await expect(dbMod.db.update(schema.gameSessions).set({ teamMode: "chaos" }).where(eq(schema.gameSessions.id, s.id))).rejects.toThrow();
    await expect(dbMod.db.update(schema.gameSessions).set({ maxTeams: 13 }).where(eq(schema.gameSessions.id, s.id))).rejects.toThrow();
  });

  it("pusta drużyna studenta znika, drużyna prowadzącego i drużyna z graczami zostają", async () => {
    const { s, t } = await setup();
    const { db } = dbMod;
    const { eq, sql } = await import("drizzle-orm");
    const [own] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "Lisy", emoji: "🐸", position: 1, selfMade: true }).returning();
    const [fixed] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "Pusta", emoji: "🐙", position: 2 }).returning();
    // To samo zapytanie co w switchTeam (app/gra/actions.ts).
    for (const id of [own.id, fixed.id, t.id]) await db.execute(sql`DELETE FROM game_teams t WHERE t.id = ${id} AND t.self_made AND NOT EXISTS (SELECT 1 FROM game_players p WHERE p.team_id = t.id)`);
    const left = (await db.select().from(schema.gameTeams).where(eq(schema.gameTeams.sessionId, s.id))).map((x) => x.name).sort();
    expect(left).toEqual(["Divy", "Pusta"]);
  });
});
