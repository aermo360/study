/** Moduł Testy przez prawdziwe akcje: cała sala za jednym adresem, brak klucza w odpowiedzi, wynik dopiero po odsłonięciu. */
import { beforeAll, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "10.9.9.9" }), cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

describe.skipIf(!url)("testy publiczne (Postgres)", () => {
  let act: typeof import("@/app/t/actions");
  let q: (s: string) => Promise<Record<string, unknown>[]>;
  const SHARE = "audyt-test-01";
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql } = await import("drizzle-orm");
    q = async (s) => (await db.execute(sql.raw(s))).rows as Record<string, unknown>[];
    act = await import("@/app/t/actions");
    const { questionsSchema } = await import("@/lib/tests/model");
    const questions = JSON.stringify(questionsSchema.parse([{ id: "q1", text: "Ile?", kind: "number", key: { min: 41, max: 43 } }]));
    await q(`DELETE FROM tests WHERE share_id='${SHARE}'`);
    await q(`INSERT INTO tests(owner_id,share_id,title,questions,is_open,show_results,show_hints) VALUES (1,'${SHARE}','T','${questions}'::jsonb,true,false,false)`);
  });

  it("wynik i klucz są ukryte do odsłonięcia", async () => {
    const r = await act.submitTest(SHARE, { name: "Ola", answers: { q1: "42", obcy: "x" } });
    if (!r.ok) throw new Error(r.error);
    const hidden = await act.myResult(SHARE, r.token);
    expect(hidden).toMatchObject({ ok: true, result: null, answers: { q1: "42" } });
    await q(`UPDATE tests SET show_results=true WHERE share_id='${SHARE}'`);
    expect(await act.myResult(SHARE, r.token)).toMatchObject({ result: { pct: 100 } });
  });

  it("35 osób z jednej sali (jeden adres) wysyła test w tej samej minucie", async () => {
    const res = await Promise.all(Array.from({ length: 35 }, (_, i) => act.submitTest(SHARE, { name: `Osoba ${i}`, answers: { q1: "42" } })));
    expect(res.filter((r) => r.ok)).toHaveLength(35);
  });

  it("jedna osoba nie zaleje testu, a znak zerowy nie wywraca zapisu", async () => {
    const res: boolean[] = [];
    for (let i = 0; i < 8; i++) res.push((await act.submitTest(SHARE, { name: "Zalewacz", answers: { q1: "42" } })).ok);
    expect(res.filter(Boolean)).toHaveLength(5);
    expect((await act.submitTest(SHARE, { name: "Zero\u0000 Znak", answers: { q1: "4\u00002 \\u0000" } })).ok).toBe(true);
  });
});
