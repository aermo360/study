/** Usuwanie danych studentów po pół roku na prawdziwej bazie: stare znika, świeże i punkty zostają. */
import { beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("retencja danych (Postgres)", () => {
  let q: (s: string) => Promise<Record<string, unknown>[]>;
  let run: typeof import("@/lib/retention").runRetention;
  const now = new Date("2001-12-27T10:00:00Z");
  const game: Record<string, number> = {};

  async function make(code: string, at: string) {
    const one = async (s: string) => Number((await q(s))[0].id);
    const g = await one(`INSERT INTO game_sessions(code,title,owner_id,game,status,created_at,started_at) VALUES ('${code}','T',1,'content','running','${at}','${at}') RETURNING id`);
    const t = await one(`INSERT INTO game_teams(session_id,name,emoji,position,self_made) VALUES (${g},'Ekipa Oli','🦊',0,true) RETURNING id`);
    // „Gracz 2” jako nick wybrany przez studenta: nie może się zderzyć z nowymi nickami.
    for (const n of ["Gracz 2", "Ola"]) {
      const p = await one(`INSERT INTO game_players(session_id,team_id,nickname,emoji,token_hash,pin_hash,created_at) VALUES (${g},${t},'${n}','🦊','h','p','${at}') RETURNING id`);
      await q(`INSERT INTO game_answers(player_id,task_id,status,points,last_code,created_at) VALUES (${p},'x','solved',70,'<p>Ola</p>','${at}')`);
      await q(`INSERT INTO game_messages(session_id,player_id,text,created_at) VALUES (${g},${p},'cześć','${at}')`);
      await q(`INSERT INTO content_files(id,session_id,player_id,scenario_id,name,mime,size,data) VALUES ('${code}-${p}',${g},${p},'s','ola.png','image/png',1,'\\x00')`);
      await q(`INSERT INTO content_workspaces(session_id,player_id,scenario_id,draft,grade,updated_at) VALUES (${g},${p},'s','{"t":"Ola"}','{"pct":70,"points":70,"items":[]}','${at}')`);
    }
    game[code] = g;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql } = await import("drizzle-orm");
    q = async (s) => (await db.execute(sql.raw(s))).rows as Record<string, unknown>[];
    run = (await import("@/lib/retention")).runRetention;
    await q(`DELETE FROM game_sessions WHERE code IN ('RETA','RETB')`);
    await q(`DELETE FROM tests WHERE share_id='retencja-01'`);
    await make("RETA", "2001-06-20T10:00:00Z");
    await make("RETB", "2001-07-01T10:00:00Z");
    await q(`INSERT INTO tests(owner_id,share_id,title,questions) VALUES (1,'retencja-01','T','[{"id":"o","kind":"open"},{"id":"n","kind":"number"}]')`);
    for (const [tok, at] of [["ret-old", "2001-06-20"], ["ret-new", "2001-07-01"]])
      await q(`INSERT INTO test_submissions(test_id,token,name,answers,created_at) SELECT id,'${tok}','Ola Nowak','{"o":"Jestem Ola","n":"42"}','${at}' FROM tests WHERE share_id='retencja-01'`);
  });

  const nicks = async (c: string) => (await q(`SELECT nickname FROM game_players WHERE session_id=${game[c]} ORDER BY id`)).map((r) => r.nickname);

  it("próba na sucho tylko liczy", async () => {
    const r = await run({ now, dryRun: true });
    expect(r.games).toBeGreaterThanOrEqual(1);
    expect(await nicks("RETA")).toEqual(["Gracz 2", "Ola"]);
  });

  it("stara gra i stary test tracą dane osobowe, punkty zostają", async () => {
    await run({ now, dryRun: false });
    expect(await nicks("RETA")).toEqual(["Gracz 1", "Gracz 2"]);
    const g = game.RETA;
    expect(await q(`SELECT (SELECT count(*)::int FROM game_messages WHERE session_id=${g}) m,(SELECT count(*)::int FROM content_files WHERE session_id=${g}) f,(SELECT name FROM game_teams WHERE session_id=${g}) t`)).toEqual([{ m: 0, f: 0, t: "Drużyna 1" }]);
    expect(await q(`SELECT a.points,a.last_code FROM game_answers a JOIN game_players p ON p.id=a.player_id WHERE p.session_id=${g}`)).toEqual([{ points: 70, last_code: null }, { points: 70, last_code: null }]);
    expect((await q(`SELECT draft,grade->>'pct' pct FROM content_workspaces WHERE session_id=${g}`))[0]).toEqual({ draft: {}, pct: "70" });
    const subs = await q(`SELECT name,answers,token FROM test_submissions s JOIN tests t ON t.id=s.test_id WHERE share_id='retencja-01' ORDER BY s.id`);
    expect(String(subs[0].name)).toMatch(/^Osoba \d+$/);
    expect(subs[0].answers).toEqual({ o: "(usunięto)", n: "42" });
    expect(subs[1]).toEqual({ name: "Ola Nowak", answers: { o: "Jestem Ola", n: "42" }, token: "ret-new" });
  });

  it("świeża gra jest nietknięta, a drugi przebieg nic nie robi", async () => {
    expect(await nicks("RETB")).toEqual(["Gracz 2", "Ola"]);
    expect(await run({ now, dryRun: false })).toMatchObject({ games: 0, submissions: 0 });
  });
});
