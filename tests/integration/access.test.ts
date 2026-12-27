/**
 * Macierz dostępu: każda server action panelu wywołana cudzym identyfikatorem nie może zmienić danych właściciela.
 * Uruchamiane przez npm run test:db.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const jar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-real-ip": "10.0.0.1" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

type Action = (...args: never[]) => Promise<unknown>;
/** Akcje z pierwszym argumentem = id rekordu; reszta bierze id z formularza. */
const BY_ID: Record<string, "course" | "topic" | "group" | "session" | "user"> = {
  renameCourse: "course", archiveCourse: "course", restoreCourse: "course", addTopics: "course",
  updateTopic: "topic", archiveTopic: "topic",
  archiveGroup: "group", restoreGroup: "group", addSessionSeries: "group",
  updateSession: "session", setSessionStatus: "session",
  setGamesAccess: "user", setAccountActive: "user",
};

describe.skipIf(!url)("macierz dostępu do akcji panelu (Postgres)", () => {
  let sql: (q: string) => Promise<Record<string, unknown>[]>;
  let ids: Record<string, number>;
  let modules: Record<string, Action>;
  let login: (userId: number | null) => Promise<void>;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql: raw } = await import("drizzle-orm");
    sql = async (q) => (await db.execute(raw.raw(q))).rows as Record<string, unknown>[];
    await sql("TRUNCATE game_sessions, tests, sessions, groups, topics, courses, rates RESTART IDENTITY CASCADE");
    await sql("DELETE FROM users WHERE id <> 1");
    const one = async (q: string) => Number((await sql(q))[0].id);
    const intruder = await one("INSERT INTO users(email, role, can_games, password_hash) VALUES ('b@x.pl','member',true,'x') RETURNING id");
    const noGames = await one("INSERT INTO users(email, role, can_games, password_hash) VALUES ('c@x.pl','member',false,'x') RETURNING id");
    const course = await one("INSERT INTO courses(owner_id,name) VALUES (1,'Kurs') RETURNING id");
    const topic = await one(`INSERT INTO topics(course_id,position,title) VALUES (${course},1,'Temat') RETURNING id`);
    const group = await one(`INSERT INTO groups(owner_id,university_code,course_id,name,semester,share_id) VALUES (1,'wsb',${course},'G','S','share-12345') RETURNING id`);
    const session = await one(`INSERT INTO sessions(group_id,starts_at,hours) VALUES (${group},now(),2) RETURNING id`);
    const test = await one(`INSERT INTO tests(owner_id,share_id,title,university_code,questions) VALUES (1,'test-123456','T','wsb','[{"id":"q-1","text":"P","kind":"text","count":1,"points":1,"note":"","key":{"min":null,"max":null,"accept":["a"],"items":[]},"hint":null},{"id":"q-2","text":"P2","kind":"text","count":1,"points":1,"note":"","key":{"min":null,"max":null,"accept":["a"],"items":[]},"hint":null}]') RETURNING id`);
    const sub = await one(`INSERT INTO test_submissions(test_id,token,name,answers) VALUES (${test},'token-token-token-1','Ola','{"q-1":"a"}') RETURNING id`);
    ids = { intruder, noGames, course, topic, group, session, test, sub, user: noGames };
    for (const game of ["html", "ads", "agencje", "gtm", "auto", "content", "abtest", "clarity"]) {
      const code = { html: "HTMH", ads: "ADSS", agencje: "AGEN", gtm: "GTMM", auto: "AUTU", content: "CNTN", abtest: "ABTE", clarity: "CARY" }[game]!;
      ids[game] = await one(`INSERT INTO game_sessions(owner_id,code,title,game) VALUES (1,'${code}','Gra','${game}') RETURNING id`);
      ids[`${game}Team`] = await one(`INSERT INTO game_teams(session_id,name,emoji,position) VALUES (${ids[game]},'D','x',0) RETURNING id`);
      if (game !== "html") continue;
      ids.emptyTeam = await one(`INSERT INTO game_teams(session_id,name,emoji,position) VALUES (${ids[game]},'Pusta','x',1) RETURNING id`);
      ids.player = await one(`INSERT INTO game_players(session_id,team_id,nickname,emoji,token_hash,pin_hash) VALUES (${ids[game]},${ids.htmlTeam},'Ola','x','aa','bb') RETURNING id`);
      ids.message = await one(`INSERT INTO game_messages(session_id,player_id,text) VALUES (${ids[game]},${ids.player},'hej') RETURNING id`);
    }
    const loaded = await Promise.all([
      import("@/app/panel/actions"), import("@/app/panel/gra/actions"), import("@/app/panel/gra/ads-actions"), import("@/app/panel/gra/agency-actions"),
      import("@/app/panel/gra/gtm-actions"), import("@/app/panel/gra/auto-actions"), import("@/app/panel/gra/content-actions"), import("@/app/panel/gra/abtest-actions"),
      import("@/app/panel/gra/clarity-actions"), import("@/app/panel/testy/actions"), import("@/app/panel/konta/actions"),
    ]);
    modules = Object.assign({}, ...loaded) as Record<string, Action>;
    const { createSessionToken, SESSION_COOKIE } = await import("@/lib/session");
    login = async (userId) => {
      jar.clear();
      if (userId) jar.set(SESSION_COOKIE, await createSessionToken(userId, ((await sql(`SELECT password_hash FROM users WHERE id = ${userId}`))[0]?.password_hash as string) ?? null));
    };
  });

  /** Dane właściciela (konto 1) i role kont: po próbie intruza mają być identyczne. */
  const snapshot = async () => {
    const out: Record<string, unknown> = {};
    for (const t of ["courses", "topics", "groups", "sessions", "rates", "tests", "test_submissions", "game_sessions", "game_teams", "game_players", "game_messages", "game_events", "ad_session_config", "agency_state", "gtm_session_config", "auto_session_config", "content_session_config", "abtest_session_config", "clarity_session_config"])
      out[t] = await sql(`SELECT * FROM ${t} ${["courses", "groups", "rates", "tests", "game_sessions"].includes(t) ? "WHERE owner_id = 1" : ""} ORDER BY 1`);
    out.users = await sql("SELECT id, email, role, is_active, can_games, password_hash FROM users ORDER BY id");
    return JSON.stringify(out);
  };

  const GAME_OF: [RegExp, string][] = [[/Ads|advance/, "ads"], [/Agency|Crisis/, "agencje"], [/Gtm/, "gtm"], [/Auto/, "auto"], [/Content/, "content"], [/^setAb/, "abtest"], [/Clarity/, "clarity"]];

  function formFor(name: string): FormData {
    const game = GAME_OF.find(([re]) => re.test(name))?.[1] ?? "html";
    const isTest = /Action$/.test(name) && !/clockAction|set(Gtm|Auto|Content|Ab|Clarity)/.test(name);
    const player = name === "updatePlayer";
    const message = name === "toggleMessage";
    const f = new FormData();
    const values: Record<string, unknown> = {
      id: isTest ? ids.test : player ? ids.player : message ? ids.message : ids[game], gameId: ids.html, teamId: player ? ids.htmlTeam : ids.emptyTeam, userId: ids.noGames,
      sid: ids.sub, qid: name === "moveQuestionDownAction" ? "q-1" : "q-2", share: "0", value: "0", field: "isOpen", kind: "text", text: "zmienione", title: "zmienione", intro: "z", uni: "dsw", accept: "z",
      name: "Zmienione", nickname: "Zmieniony", hidden: "1", action: "start", teamMode: "open", maxTeams: "5", preset: "", scenario: "x", unlocked: "2", round: "aa", pacing: "lecturer", by: "3",
      event: "x", maxPerClient: "3", maxActive: "3", titles: "Nowy", universityCode: "", position: "7", deckSlug: "", firstStartsAt: "2027-01-01T10:00", intervalDays: "7", count: "2", hours: "3", room: "1",
      startsAt: "2027-01-01T10:00", topicId: "", status: "done", notes: "x", email: "nowe@x.pl",
    };
    for (const [k, v] of Object.entries(values)) f.set(k, String(v));
    return f;
  }

  const CREATES_OWN = new Set(["createRate", "createCourse", "createGroup", "createGame", "createTestAction"]);

  async function attack(name: string): Promise<string> {
    const f = formFor(name);
    const kind = BY_ID[name];
    const args: unknown[] = kind ? [ids[kind], name === "setSessionStatus" ? "done" : name.startsWith("setA") || name === "setGamesAccess" ? true : f] : name === "createAccount" || name === "resetAccountPassword" ? [{}, f] : [f];
    if (name === "setAccountActive") args[1] = false;
    try {
      await modules[name](...(args as never[]));
      return "OK";
    } catch (e) {
      return (e as Error).message.slice(0, 60);
    }
  }

  it.each([["anonim", null], ["inny prowadzący", "intruder"], ["konto bez gier", "noGames"]] as const)("%s nie zmienia cudzych danych żadną akcją", async (_who, key) => {
    await login(key ? ids[key] : null);
    const before = await snapshot();
    const names = Object.keys(modules).filter((n) => typeof modules[n] === "function" && !CREATES_OWN.has(n));
    expect(names.length).toBeGreaterThan(45);
    const leaked: string[] = [];
    for (const n of names) {
      const res = await attack(n);
      if ((await snapshot()) !== before) leaked.push(`${n} (${res})`);
      if (process.env.ACCESS_LOG) console.log(_who, n, res);
      if (!key) expect(res, n).toBe("REDIRECT /login");
    }
    expect(leaked).toEqual([]);
  });

  it("kontrola: właściciel tymi samymi wywołaniami dane zmienia", async () => {
    await login(1);
    let changed = 0;
    const same: string[] = [];
    for (const n of Object.keys(modules).filter((x) => typeof modules[x] === "function" && !CREATES_OWN.has(x) && !/^delete(Game|Test)/.test(x))) {
      const before = await snapshot();
      const res = await attack(n);
      if ((await snapshot()) !== before) changed++;
      else same.push(`${n}: ${res}`);
    }
    if (process.env.ACCESS_LOG) console.log("bez zmian:", same);
    expect(changed).toBeGreaterThan(35);
  });
});
