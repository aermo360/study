/**
 * Rdzeń gry przez prawdziwe server actions: cykl życia, powrót PIN-em, wyścigi (podwójne wysłanie, karta, komplet w drużynie).
 * Uruchamiane przez npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AsyncLocalStorage } from "node:async_hooks";

const url = process.env.TEST_DATABASE_URL;
type Jar = Map<string, string>;
const als = new AsyncLocalStorage<Jar>();
const jar = () => als.getStore() ?? new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar().has(k) ? { name: k, value: jar().get(k)! } : undefined),
    set: (k: string, v: string) => void jar().set(k, v),
    delete: (k: string) => void jar().delete(k),
  }),
  headers: async () => new Headers({ "x-real-ip": "10.0.0.1" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

describe.skipIf(!url)("rdzeń gry przez akcje (Postgres)", () => {
  let act: typeof import("@/app/gra/actions");
  let panel: typeof import("@/app/panel/gra/actions");
  let q: (s: string) => Promise<Record<string, unknown>[]>;
  let owner: Jar;
  let gameId = 0;
  let team = 0;
  const CODE = "FKUW";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql } = await import("drizzle-orm");
    q = async (s) => (await db.execute(sql.raw(s))).rows as Record<string, unknown>[];
    act = await import("@/app/gra/actions");
    panel = await import("@/app/panel/gra/actions");
    const { createSessionToken, SESSION_COOKIE } = await import("@/lib/session");
    owner = new Map([[SESSION_COOKIE, await createSessionToken(1, (await q("SELECT password_hash FROM users WHERE id = 1"))[0].password_hash as string | null)]]);
  });

  beforeEach(async () => {
    await q("TRUNCATE game_sessions RESTART IDENTITY CASCADE");
    gameId = Number((await q(`INSERT INTO game_sessions(owner_id,code,title,game,duration_min,max_team_size) VALUES (1,'${CODE}','Gra','html',0,4) RETURNING id`))[0].id);
    team = Number((await q(`INSERT INTO game_teams(session_id,name,emoji,position) VALUES (${gameId},'A','x',0),(${gameId},'B','y',1) RETURNING id`))[0].id);
  });

  const clock = (action: string) =>
    als.run(owner, async () => {
      const f = new FormData();
      f.set("id", String(gameId));
      f.set("action", action);
      await panel.clockAction(f);
    });
  const join = async (nickname: string, teamId = team) => {
    const j: Jar = new Map();
    const r = await als.run(j, () => act.joinGame({ code: CODE, nickname, emoji: "😎", teamId }));
    return { j, r };
  };

  it("lobby → start → pauza → wznowienie → koniec → ponowne otwarcie steruje zapisem odpowiedzi", async () => {
    const { j } = await join("Ola");
    const next = () => als.run(j, () => act.nextTask(CODE, 1));
    expect((await next()).ok).toBe(false);
    await clock("start");
    expect((await next()).ok).toBe(true);
    await clock("pause");
    expect((await next()).ok).toBe(false);
    await clock("resume");
    expect((await next()).ok).toBe(true);
    await clock("finish");
    expect((await next()).ok).toBe(false);
    expect((await join("Późny")).r.ok).toBe(false);
    await clock("reopen");
    expect((await next()).ok).toBe(true);
  });

  it("PIN wpuszcza na inne urządzenie, stare ciasteczko przestaje działać, wyrzucony nie wraca", async () => {
    const { j, r } = await join("Ola");
    if (!r.ok) throw new Error(r.error);
    await clock("start");
    const j2: Jar = new Map();
    expect((await als.run(j2, () => act.rejoinGame({ code: CODE, nickname: "ola", pin: r.pin }))).ok).toBe(true);
    expect((await als.run(j2, () => act.nextTask(CODE, 1))).ok).toBe(true);
    expect((await als.run(j, () => act.nextTask(CODE, 1))).ok).toBe(false);
    await q("UPDATE game_players SET kicked = true");
    expect((await als.run(j2, () => act.nextTask(CODE, 1))).ok).toBe(false);
    expect((await als.run(j2, () => act.rejoinGame({ code: CODE, nickname: "ola", pin: r.pin }))).ok).toBe(false);
  });

  it("wyrzucony nie wraca pod nowym nickiem z tej samej przeglądarki; przywrócony i inne osoby grają", async () => {
    const { j } = await join("Ola");
    const again = () => als.run(j, () => act.joinGame({ code: CODE, nickname: "Nowa", emoji: "😎", teamId: team }));
    await q("UPDATE game_players SET kicked = true");
    expect((await again()).ok).toBe(false);
    expect((await join("Jan")).r.ok).toBe(true);
    expect(Number((await q("SELECT count(*)::int n FROM game_players"))[0].n)).toBe(2);
    await q("UPDATE game_players SET kicked = false");
    await clock("start");
    expect((await als.run(j, () => act.nextTask(CODE, 1))).ok).toBe(true);
  });

  it("numer opcji sprzed aktualizacji nie zużywa próby, a potem właściwy numer przechodzi", async () => {
    const { j } = await join("Ola");
    await clock("start");
    const { tasksOf } = await import("@/lib/game/packs/tasks");
    const quiz = tasksOf("html").find((t) => t.type === "quiz" && t.world === 1 && !t.rematch)!;
    const opened = await als.run(j, () => act.openTask(CODE, quiz.id));
    if (!opened.ok || opened.state.task.type !== "quiz" || quiz.type !== "quiz") throw new Error("quiz");
    expect((await als.run(j, () => act.submitAnswer(CODE, quiz.id, { kind: "choice", choice: quiz.answer }))).ok).toBe(false);
    expect(await q("SELECT id FROM game_answers")).toHaveLength(0);
    const id = opened.state.task.options.find((o) => o.text === quiz.options[quiz.answer])!.id;
    const r = await als.run(j, () => act.submitAnswer(CODE, quiz.id, { kind: "choice", choice: id }));
    expect(r.ok && r.feedback.correct).toBe(true);
  });

  it("dziesięć osób naraz nie przekracza kompletu 4 w drużynie", async () => {
    const all = await Promise.all(Array.from({ length: 10 }, (_, i) => join(`Gracz${i}`)));
    expect(all.filter((x) => x.r.ok)).toHaveLength(4);
    expect(Number((await q("SELECT count(*)::int n FROM game_players"))[0].n)).toBe(4);
  });

  it("ta sama odpowiedź wysłana 8 razy naraz liczy się raz", async () => {
    const { j } = await join("Ola");
    await clock("start");
    const { tasksOf } = await import("@/lib/game/packs/tasks");
    const quiz = tasksOf("html").find((t) => t.type === "quiz" && t.world === 1 && !t.rematch)!;
    const { publicId } = await import("@/lib/game/public");
    const answer = publicId(quiz, (quiz as unknown as { answer: number }).answer);
    const res = await Promise.all(Array.from({ length: 8 }, () => als.run(j, () => act.submitAnswer(CODE, quiz.id, { kind: "choice", choice: answer }))));
    expect(res.filter((r) => r.ok)).toHaveLength(1);
    const rows = await q("SELECT points, attempts FROM game_answers");
    expect(rows).toHaveLength(1);
    expect(rows[0].attempts).toBe(1);
  });

  it("jedna karta zagrana 6 razy naraz działa raz, druga drużyna ma ochronę", async () => {
    const { j } = await join("Ola");
    await clock("start");
    const b = Number((await q("SELECT id FROM game_teams WHERE name = 'B'"))[0].id);
    const card = Number((await q(`INSERT INTO game_cards(team_id,kind) VALUES (${team},'comic') RETURNING id`))[0].id);
    const res = await Promise.all(Array.from({ length: 6 }, () => als.run(j, () => act.playCard(CODE, card, b))));
    expect(res.filter((r) => r.ok)).toHaveLength(1);
    const second = Number((await q(`INSERT INTO game_cards(team_id,kind) VALUES (${team},'comic') RETURNING id`))[0].id);
    expect((await als.run(j, () => act.playCard(CODE, second, b))).ok).toBe(false);
  });

  it("złe dane wejściowe dają błąd, a nie wyjątek", async () => {
    const { j } = await join("Ola");
    await clock("start");
    const bad: [string, () => Promise<unknown>][] = [
      ["joinGame bez pól", () => act.joinGame({} as never)],
      ["joinGame newTeam", () => act.joinGame({ code: CODE, nickname: "Zed", emoji: "x", newTeam: { name: 5 } } as never)],
      ["switchTeam null", () => act.switchTeam(CODE, null as never)],
      ["nextTask NaN", () => act.nextTask(CODE, NaN)],
      ["openTask obiekt", () => act.openTask(CODE, { a: 1 } as never)],
      ["submitAnswer __proto__", () => act.submitAnswer(CODE, "__proto__", { kind: "choice", choice: 0 })],
      ["reportAchievement toString", () => act.reportAchievement(CODE, "toString")],
      ["playCard 1e99", () => act.playCard(CODE, 1e99, 1e99)],
      ["playCard ujemna", () => act.playCard(CODE, -1.5, 2.5)],
      ["setLanguage", () => act.setLanguage(CODE, "xx")],
      ["sendMessage zero-width", () => act.sendMessage(CODE, "all", "\u0000abc")],
      ["joinGame teamId 1e99", () => act.joinGame({ code: CODE, nickname: "Zed", emoji: "x", teamId: 1e99 })],
    ];
    const threw: string[] = [];
    for (const [name, fn] of bad) {
      try {
        await als.run(j, fn);
      } catch (e) {
        threw.push(`${name}: ${String((e as Error).message).slice(0, 80)}`);
      }
    }
    expect(threw).toEqual([]);
  });
});
