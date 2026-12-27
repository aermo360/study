/**
 * „Detektyw z mapą cieplną”: tabele, ustawienia sesji, zapis kroków z ochroną przed drugą kartą i punkty (Postgres). npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Detektyw z mapą cieplną (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let data: typeof import("@/lib/clarity/data");
  let engine: typeof import("@/lib/clarity/engine");
  let rounds: typeof import("@/lib/clarity/rounds");
  let model: typeof import("@/lib/clarity/model");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, data, engine, rounds, model] = await Promise.all([
      import("@/lib/db"),
      import("@/db/schema"),
      import("@/lib/clarity/data"),
      import("@/lib/clarity/engine"),
      import("@/lib/clarity/rounds"),
      import("@/lib/clarity/model"),
    ]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "CLRX", title: "Detektyw", game: "clarity" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("przyjmuje grę „clarity”; ustawienia startują z jedną otwartą sprawą, zmiany podbijają wersję", async () => {
    const { s } = await setup();
    const c = await data.clarityConfigOf(s.id);
    expect(c.rounds).toEqual(rounds.ROUNDS.map((r) => r.id));
    expect(data.openRounds(c)).toEqual(["zdjecie"]);
    await data.updateClarityConfig(s.id, { unlocked: 3, revealed: "dostawa" });
    const after = await data.clarityConfigOf(s.id);
    expect(data.openRounds(after)).toEqual(["zdjecie", "platnosc", "dostawa"]);
    expect(after.revealed).toBe("dostawa");
    expect(after.rev).toBe(c.rev + 1);
  });

  it("kroki rundy: diagnoza, hipoteza, zmiana; stara karta nie nadpisuje; ocena daje punkty w rankingu", async () => {
    const { s, p } = await setup();
    const r = rounds.roundById("platnosc")!;
    const st1 = { ...model.EMPTY_STATE, step: 1, element: "alert", signal: "rage", seen: ["clicks", "recordings"] };
    expect(await data.savePlay(s.id, p.id, r.id, st1, null)).toBe(true);
    // Drugi pierwszy zapis (druga karta) się nie udaje.
    expect(await data.savePlay(s.id, p.id, r.id, st1, null)).toBe(false);
    const st2 = { ...st1, step: 2, hypothesis: "error" };
    expect(await data.savePlay(s.id, p.id, r.id, st2, { step: 1 })).toBe(true);
    // Karta, która myśli, że jest nadal krok 1, nie nadpisze hipotezy.
    expect(await data.savePlay(s.id, p.id, r.id, { ...st1, step: 2, hypothesis: "blik" }, { step: 1 })).toBe(false);
    const row = (await data.playOf(p.id, r.id))!;
    expect(data.stateOf(row)).toMatchObject({ step: 2, hypothesis: "error", seen: ["clicks", "recordings"] });

    const draft = { ...data.stateOf(row), step: 3, change: "inline" };
    const result = engine.gradePlay(r, draft, engine.playSeed(s.id, p.id, r.id));
    expect(result.points).toBe(100);
    expect(await data.savePlay(s.id, p.id, r.id, { ...draft, result }, { step: 2 })).toBe(true);
    // Zakończonej rundy nie da się już zmienić.
    expect(await data.savePlay(s.id, p.id, r.id, { ...draft, result: null }, { step: 3 })).toBe(false);
    await data.recordClarityPoints(s.id, p.id, r.id, result);
    const { eq } = await import("drizzle-orm");
    const [answer] = await dbMod.db.select().from(schema.gameAnswers).where(eq(schema.gameAnswers.taskId, `cl:${r.id}`));
    expect([answer.points, answer.status, answer.score]).toEqual([100, "solved", 100]);
    const finished = (await data.playOf(p.id, r.id))!;
    expect(finished.finishedAt).not.toBeNull();
    expect((await data.playsOfSession(s.id)).length).toBe(1);

    await dbMod.db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect((await data.playsOfSession(s.id)).length).toBe(0);
  });

  it("koniec rundy zapisuje wynik i punkty razem: gdy punktów nie da się zapisać, runda zostaje otwarta", async () => {
    const { s, p } = await setup();
    const r = rounds.roundById("platnosc")!;
    const st = { ...model.EMPTY_STATE, step: 2, element: "alert", signal: "rage", hypothesis: "error" };
    await data.savePlay(s.id, p.id, r.id, st, null);
    const draft = { ...st, step: 3, change: "inline" };
    const result = engine.gradePlay(r, draft, engine.playSeed(s.id, p.id, r.id));
    await expect(data.finishPlay(s.id, p.id, r.id, { ...draft, result: { ...result, points: NaN } }, { step: 2 })).rejects.toThrow();
    expect((await data.playOf(p.id, r.id))!.finishedAt).toBeNull();
    expect(await data.finishPlay(s.id, p.id, r.id, { ...draft, result }, { step: 2 })).toBe(true);
    // Druga karta z tym samym krokiem nic nie zmieni.
    expect(await data.finishPlay(s.id, p.id, r.id, { ...draft, result }, { step: 2 })).toBe(false);
    const answers = await dbMod.db.select().from(schema.gameAnswers);
    expect(answers.map((a) => [a.taskId, a.points])).toEqual([[`cl:${r.id}`, result.points]]);
  });

  it("ślad odsłony zostaje po powrocie rzutnika do rankingu, a gracze go nie widzą", async () => {
    const { s, t } = await setup();
    const { feedOf } = await import("@/lib/game/data");
    expect(await data.wasRevealed(s.id, "platnosc")).toBe(false);
    await data.updateClarityConfig(s.id, { revealed: "platnosc" });
    await data.updateClarityConfig(s.id, { revealed: null });
    expect(await data.wasRevealed(s.id, "platnosc")).toBe(true);
    expect(await data.wasRevealed(s.id, "dostawa")).toBe(false);
    expect([...(await feedOf(s.id, t.id)), ...(await feedOf(s.id, null))]).toEqual([]);
  });
});
