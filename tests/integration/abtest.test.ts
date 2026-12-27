/**
 * „Wyścig wariantów”: tabele, ustawienia sesji, zapis przebiegu rundy z ochroną przed drugą kartą i punkty (Postgres). npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Wyścig wariantów (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let data: typeof import("@/lib/abtest/data");
  let engine: typeof import("@/lib/abtest/engine");
  let rounds: typeof import("@/lib/abtest/rounds");
  let model: typeof import("@/lib/abtest/model");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, data, engine, rounds, model] = await Promise.all([
      import("@/lib/db"),
      import("@/db/schema"),
      import("@/lib/abtest/data"),
      import("@/lib/abtest/engine"),
      import("@/lib/abtest/rounds"),
      import("@/lib/abtest/model"),
    ]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "ABTX", title: "Wyścig", game: "abtest" }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: "Ola", emoji: "😎", tokenHash: "a", pinHash: "b" }).returning();
    return { s, t, p };
  }

  it("przyjmuje grę „abtest”; ustawienia startują z jedną otwartą rundą, zmiany podbijają wersję", async () => {
    const { s } = await setup();
    const c = await data.abConfigOf(s.id);
    expect(c.rounds).toEqual(rounds.ROUNDS.map((r) => r.id));
    expect(data.openRounds(c)).toEqual(["haczyk"]);
    await data.updateAbConfig(s.id, { unlocked: 3, revealed: "aa" });
    const after = await data.abConfigOf(s.id);
    expect(data.openRounds(after)).toEqual(["haczyk", "klik-czy-zakup", "aa"]);
    expect(after.revealed).toBe("aa");
    expect(after.rev).toBe(c.rev + 1);
  });

  it("przebieg rundy: typ, kolejne dni, stara karta nie nadpisuje, decyzja daje punkty w rankingu", async () => {
    const { s, p } = await setup();
    const r = rounds.roundById("klik-czy-zakup")!;
    const st1 = { ...model.EMPTY_STATE, prediction: "B", day: 1 };
    expect(await data.savePlay(s.id, p.id, r.id, st1, null)).toBe(true);
    // Drugi pierwszy zapis (druga karta) się nie udaje.
    expect(await data.savePlay(s.id, p.id, r.id, st1, null)).toBe(false);
    expect(await data.savePlay(s.id, p.id, r.id, { ...st1, day: 8 }, { day: 1 })).toBe(true);
    expect(await data.savePlay(s.id, p.id, r.id, { ...st1, day: 9 }, { day: 1 })).toBe(false);
    const row = (await data.playOf(p.id, r.id))!;
    expect(data.stateOf(row).day).toBe(8);

    const draft = { ...data.stateOf(row), stopped: true, decision: "B", answers: {} };
    const result = engine.gradePlay(r, draft, engine.playSeed(s.id, p.id, r.id));
    expect(await data.savePlay(s.id, p.id, r.id, { ...draft, result }, { day: 8 })).toBe(true);
    // Zakończonej rundy nie da się już zmienić.
    expect(await data.savePlay(s.id, p.id, r.id, { ...draft, day: 9, result: null }, { day: 8 })).toBe(false);
    await data.recordAbPoints(s.id, p.id, r.id, result);
    const { eq } = await import("drizzle-orm");
    const [answer] = await dbMod.db.select().from(schema.gameAnswers).where(eq(schema.gameAnswers.taskId, `ab:${r.id}`));
    expect([answer.points, answer.status]).toEqual([result.points, "solved"]);
    expect((await data.playsOfSession(s.id)).length).toBe(1);

    await dbMod.db.delete(schema.gameSessions).where(eq(schema.gameSessions.id, s.id));
    expect((await data.playsOfSession(s.id)).length).toBe(0);
  });

  it("koniec rundy zapisuje wynik i punkty razem: gdy punktów nie da się zapisać, runda zostaje otwarta", async () => {
    const { s, p } = await setup();
    const r = rounds.roundById("klik-czy-zakup")!;
    const st = { ...model.EMPTY_STATE, prediction: "B", day: 14 };
    await data.savePlay(s.id, p.id, r.id, st, null);
    const draft = { ...st, stopped: true, decision: "B" };
    const result = engine.gradePlay(r, draft, engine.playSeed(s.id, p.id, r.id));
    await expect(data.finishPlay(s.id, p.id, r.id, { ...draft, result: { ...result, points: NaN } }, { day: 14 })).rejects.toThrow();
    expect((await data.playOf(p.id, r.id))!.finishedAt).toBeNull();
    expect(await data.finishPlay(s.id, p.id, r.id, { ...draft, result }, { day: 14 })).toBe(true);
    // Druga karta z tym samym krokiem nic nie zmieni.
    expect(await data.finishPlay(s.id, p.id, r.id, { ...draft, result }, { day: 14 })).toBe(false);
    const answers = await dbMod.db.select().from(schema.gameAnswers);
    expect(answers.map((a) => [a.taskId, a.points])).toEqual([[`ab:${r.id}`, result.points]]);
  });

  it("ślad odsłony zostaje po powrocie rzutnika do rankingu, a gracze go nie widzą", async () => {
    const { s, t } = await setup();
    const { feedOf } = await import("@/lib/game/data");
    expect(await data.wasRevealed(s.id, "klik-czy-zakup")).toBe(false);
    await data.updateAbConfig(s.id, { revealed: "klik-czy-zakup" });
    await data.updateAbConfig(s.id, { revealed: null });
    expect(await data.wasRevealed(s.id, "klik-czy-zakup")).toBe(true);
    expect(await data.wasRevealed(s.id, "dostawa")).toBe(false);
    expect([...(await feedOf(s.id, t.id)), ...(await feedOf(s.id, null))]).toEqual([]);
  });
});
