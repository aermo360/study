/** „Wyścig wariantów” i „Detektyw z mapą cieplną” przez prawdziwe server actions: dwie karty i odpowiedź po odsłonie. npm run test:db. */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const jar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-real-ip": "10.0.0.7" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

describe.skipIf(!url)("gry analityczne przez akcje (Postgres)", () => {
  let q: (s: string) => Promise<Record<string, unknown>[]>;
  let game: typeof import("@/app/gra/actions");
  let ab: typeof import("@/app/gra/abtest-actions");
  let cl: typeof import("@/app/gra/clarity-actions");
  let abData: typeof import("@/lib/abtest/data");
  let clData: typeof import("@/lib/clarity/data");
  const CODE = "FKUW";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql } = await import("drizzle-orm");
    q = async (s) => (await db.execute(sql.raw(s))).rows as Record<string, unknown>[];
    game = await import("@/app/gra/actions");
    ab = await import("@/app/gra/abtest-actions");
    cl = await import("@/app/gra/clarity-actions");
    abData = await import("@/lib/abtest/data");
    clData = await import("@/lib/clarity/data");
  });

  beforeEach(async () => {
    jar.clear();
    await q("TRUNCATE game_sessions RESTART IDENTITY CASCADE");
  });

  async function start(kind: "abtest" | "clarity") {
    const id = Number((await q(`INSERT INTO game_sessions(owner_id,code,title,game,duration_min,max_team_size,status,started_at) VALUES (1,'${CODE}','Gra','${kind}',0,4,'running',now()) RETURNING id`))[0].id);
    const team = Number((await q(`INSERT INTO game_teams(session_id,name,emoji,position) VALUES (${id},'A','x',0) RETURNING id`))[0].id);
    const r = await game.joinGame({ code: CODE, nickname: "Ola", emoji: "😎", teamId: team });
    if (!r.ok) throw new Error(r.error);
    return id;
  }

  it("Wyścig: decyzja z karty, która nie widzi nowych dni, jest odrzucana i runda trwa dalej", async () => {
    const id = await start("abtest");
    await abData.updateAbConfig(id, { unlocked: 7 });
    expect((await ab.abPredict(CODE, "klik-czy-zakup", "B")).ok).toBe(true);
    expect((await ab.abAdvance(CODE, "klik-czy-zakup", 7)).ok).toBe(true);
    const stale = await ab.abDecide(CODE, "klik-czy-zakup", "B", {}, 1);
    expect(stale).toMatchObject({ ok: false });
    expect((await q("SELECT count(*)::int n FROM game_answers"))[0].n).toBe(0);
    const good = await ab.abDecide(CODE, "klik-czy-zakup", "B", {}, 8);
    expect(good.ok && good.opened.state.afterReveal).toBe(false);
    // Runda z wykresem nie ma dni.
    expect((await ab.abPredict(CODE, "haczyk", "B")).ok).toBe(true);
    await abData.updateAbConfig(id, { revealed: "haczyk" });
    await abData.updateAbConfig(id, { revealed: null });
    const late = await ab.abDecide(CODE, "haczyk", "B", {}, 0);
    expect(late.ok && late.opened.state.afterReveal).toBe(true);
    expect((await q("SELECT count(*)::int n FROM game_answers"))[0].n).toBe(2);
  });

  it("Detektyw: hipotezy i zmiany przychodzą krok po kroku, a rozwiązanie po omówieniu ma znacznik", async () => {
    const id = await start("clarity");
    const sizes = (r: Awaited<ReturnType<typeof cl.clOpen>>) => (r.ok ? [r.opened.round.hypotheses.length, r.opened.round.changes.length] : r.error);
    expect(sizes(await cl.clOpen(CODE, "zdjecie"))).toEqual([0, 0]);
    expect(sizes(await cl.clDiagnose(CODE, "zdjecie", "image", "dead", ["clicks"]))).toEqual([4, 0]);
    expect(sizes(await cl.clHypothesis(CODE, "zdjecie", "zoom"))).toEqual([4, 4]);
    await clData.updateClarityConfig(id, { revealed: "zdjecie" });
    const r = await cl.clChange(CODE, "zdjecie", "gallery");
    expect(r.ok && [r.result.points, r.opened.state.afterReveal]).toEqual([100, true]);
    expect((await q("SELECT points FROM game_answers"))[0].points).toBe(100);
  });
});
