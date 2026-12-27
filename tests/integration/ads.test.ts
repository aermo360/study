/**
 * Symulator kampanii: tabele i zapis w bazie (Postgres). Uruchamiane przez npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("symulator kampanii (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let data: typeof import("@/lib/ads/data");
  let scenarios: typeof import("@/lib/ads/scenarios/registry");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, data, scenarios] = await Promise.all([import("@/lib/db"), import("@/db/schema"), import("@/lib/ads/data"), import("@/lib/ads/scenarios/registry")]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "ADSX", title: "Symulator", game: "ads" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("przyjmuje grę „ads” i odrzuca nieznaną", async () => {
    await setup();
    await expect(dbMod.db.insert(schema.gameSessions).values({ ownerId: 1, code: "ZZZZ", title: "x", game: "tiktok" })).rejects.toThrow();
  });

  it("tworzy ustawienia z presetem i podbija wersję przy zmianie", async () => {
    const { s } = await setup();
    const c = await data.configOf(s.id);
    expect(c.scenarios.length).toBeGreaterThan(0);
    await data.updateConfig(s.id, { simDay: 6 });
    const after = await data.configOf(s.id);
    expect(after.rev).toBe(c.rev + 1);
    expect(after.simDay).toBe(6);
  });

  it("jedna kampania na gracza i scenariusz; autozapis z nieaktualną wersją jest odrzucany", async () => {
    const { s, p } = await setup();
    const sc = scenarios.scenarioFor("meta-brief-szprycha", p.id)!;
    const row = await data.ensureCampaign(s.id, p.id, sc);
    const again = await data.ensureCampaign(s.id, p.id, sc);
    expect(again.id).toBe(row.id);
    const next = await data.saveDraft(row.id, row.revision, { ...sc.start, name: "Nowa" });
    expect(next).toBe(row.revision + 1);
    expect(await data.saveDraft(row.id, row.revision, { ...sc.start, name: "Stara karta" })).toBeNull();
    expect(data.parseCampaign((await data.campaignOf(p.id, sc.id))!.draft)?.name).toBe("Nowa");
  });

  it("rundy startują jako opublikowana kampania, decyzje są zapisywane", async () => {
    const { s, p } = await setup();
    const sc = scenarios.scenarioFor("meta-rounds-szprycha", p.id)!;
    const row = await data.ensureCampaign(s.id, p.id, sc);
    expect(row.published).not.toBeNull();
    await data.addDecision(row.id, { day: 4, kind: "toggle", target: "s-mtb", on: false });
    expect(await data.decisionsOf(row.id)).toEqual([{ day: 4, kind: "toggle", target: "s-mtb", on: false }]);
  });

  it("punkty trafiają do game_answers i rankingu, a usunięcie gry czyści kampanie", async () => {
    const { s, p } = await setup();
    const sc = scenarios.scenarioFor("meta-brief-szprycha", p.id)!;
    const row = await data.ensureCampaign(s.id, p.id, sc);
    await data.recordPoints(s.id, p.id, sc.id, { pct: 80, points: 80, items: [] }, 1);
    await data.recordPoints(s.id, p.id, sc.id, { pct: 90, points: 81, items: [] }, 2);
    const { standingsOf } = await import("@/lib/game/data");
    const st = await standingsOf(s.id, "ads");
    expect(st.players.find((x) => x.id === p.id)?.points).toBe(81);
    // Słabsza poprawka nie odbiera punktów, a liczba prób rośnie.
    await data.recordPoints(s.id, p.id, sc.id, { pct: 40, points: 32, items: [] }, 3);
    expect((await standingsOf(s.id, "ads")).players.find((x) => x.id === p.id)?.points).toBe(81);
    const [kept] = await dbMod.db.select().from(schema.gameAnswers);
    expect(kept).toMatchObject({ points: 81, score: 90, attempts: 3 });

    const { eq } = await import("drizzle-orm");
    await dbMod.db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect(await data.campaignById(row.id)).toBeNull();
  });
});
