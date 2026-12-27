/**
 * Usuwanie danych studentów po pół roku bez aktywności. Nick i imię zamieniają się w „Gracz 12”, czat, wgrane pliki
 * i własne teksty znikają, punkty i oceny zostają. Jedna gra = jedna transakcja, więc przerwany przebieg można powtórzyć.
 */
import { and, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import * as s from "@/db/schema";
import { db } from "./db";
import { retentionCutoff, scrubAnswers, scrubCampaign, scrubGrade } from "./retention-rules";

export type RetentionReport = { cutoff: string; dryRun: boolean; games: number; players: number; messages: number; files: number; submissions: number };

/** Ostatni ślad życia gry: start, koniec, dołączenie, odpowiedź, zapis pracy. */
const lastActivity = sql`greatest(
  gs.created_at, gs.started_at, gs.ends_at,
  (SELECT max(created_at) FROM game_players WHERE session_id = gs.id),
  (SELECT max(created_at) FROM game_events WHERE session_id = gs.id),
  (SELECT max(greatest(a.created_at, a.finished_at)) FROM game_answers a JOIN game_players p ON p.id = a.player_id WHERE p.session_id = gs.id),
  (SELECT max(updated_at) FROM ad_campaigns WHERE session_id = gs.id),
  (SELECT max(updated_at) FROM gtm_workspaces WHERE session_id = gs.id),
  (SELECT max(updated_at) FROM auto_workspaces WHERE session_id = gs.id),
  (SELECT max(updated_at) FROM content_workspaces WHERE session_id = gs.id),
  (SELECT max(updated_at) FROM abtest_plays WHERE session_id = gs.id),
  (SELECT max(updated_at) FROM clarity_plays WHERE session_id = gs.id)
)`;

async function oldGames(cutoff: Date): Promise<number[]> {
  const r = await db.execute(sql`SELECT gs.id FROM game_sessions gs WHERE gs.anonymized_at IS NULL AND ${lastActivity} < ${cutoff.toISOString()}::timestamptz ORDER BY gs.id`);
  return (r.rows as { id: number }[]).map((x) => x.id);
}

const count = async (q: ReturnType<typeof sql>): Promise<number> => Number((await db.execute(q)).rows[0]?.n ?? 0);

async function anonymizeGame(id: number, now: Date): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(s.gameMessages).where(eq(s.gameMessages.sessionId, id));
    await tx.delete(s.gameEvents).where(eq(s.gameEvents.sessionId, id));
    await tx.delete(s.contentFiles).where(eq(s.contentFiles.sessionId, id));
    // Dwa kroki: nowy nick nie może się zderzyć z nickiem, którego jeszcze nie zamieniliśmy.
    await tx.execute(sql`UPDATE game_players SET nickname = '~' || id, token_hash = 'usunieto-' || gen_random_uuid(), pin_hash = 'usunieto' WHERE session_id = ${id}`);
    await tx.execute(sql`UPDATE game_players p SET nickname = 'Gracz ' || n.nr FROM (SELECT id, row_number() OVER (ORDER BY id) AS nr FROM game_players WHERE session_id = ${id}) n WHERE n.id = p.id`);
    await tx.execute(sql`UPDATE game_teams SET name = 'Drużyna ' || (position + 1) WHERE session_id = ${id} AND self_made`);
    await tx.execute(sql`UPDATE game_answers a SET last_code = NULL FROM game_players p WHERE p.id = a.player_id AND p.session_id = ${id} AND a.last_code IS NOT NULL`);
    await tx.update(s.agencyPurchases).set({ note: null }).where(eq(s.agencyPurchases.sessionId, id));

    const campaigns = await tx.select().from(s.adCampaigns).where(eq(s.adCampaigns.sessionId, id));
    for (const c of campaigns)
      await tx
        .update(s.adCampaigns)
        .set({ draft: scrubCampaign(c.draft), published: scrubCampaign(c.published), grade: scrubGrade(c.grade) })
        .where(eq(s.adCampaigns.id, c.id));
    const ids = campaigns.map((c) => c.id);
    if (ids.length)
      for (const d of await tx.select().from(s.adDecisions).where(inArray(s.adDecisions.campaignId, ids))) {
        const clean = scrubCampaign(d.payload);
        if (JSON.stringify(clean) !== JSON.stringify(d.payload)) await tx.update(s.adDecisions).set({ payload: clean }).where(eq(s.adDecisions.id, d.id));
      }

    for (const table of [s.gtmWorkspaces, s.autoWorkspaces, s.contentWorkspaces] as const) {
      const rows = await tx.select({ id: table.id, grade: table.grade }).from(table).where(eq(table.sessionId, id));
      // Pusty dokument: panel pokazuje wtedy stan początkowy zadania.
      for (const w of rows) await tx.update(table).set({ draft: sql`'{}'::jsonb`, versions: sql`'[]'::jsonb`, grade: scrubGrade(w.grade) }).where(eq(table.id, w.id));
    }
    await tx.update(s.gameSessions).set({ anonymizedAt: now, status: "finished" }).where(eq(s.gameSessions.id, id));
  });
}

async function anonymizeSubmissions(cutoff: Date, now: Date): Promise<void> {
  const rows = await db
    .select({ id: s.testSubmissions.id, answers: s.testSubmissions.answers, questions: s.tests.questions })
    .from(s.testSubmissions)
    .innerJoin(s.tests, eq(s.tests.id, s.testSubmissions.testId))
    .where(and(isNull(s.testSubmissions.anonymizedAt), lt(s.testSubmissions.createdAt, cutoff)));
  for (const r of rows)
    await db
      .update(s.testSubmissions)
      .set({ name: `Osoba ${r.id}`, token: sql`'usunieto-' || gen_random_uuid()`, answers: scrubAnswers(r.questions, r.answers), anonymizedAt: now })
      .where(eq(s.testSubmissions.id, r.id));
}

/** Jeden przebieg. `dryRun` tylko liczy, niczego nie zmienia. */
export async function runRetention({ now = new Date(), dryRun }: { now?: Date; dryRun: boolean }): Promise<RetentionReport> {
  const cutoff = retentionCutoff(now);
  const games = await oldGames(cutoff);
  const list = games.length ? sql`IN (${sql.join(games.map((g) => sql`${g}`), sql`, `)})` : sql`IN (NULL)`;
  const report: RetentionReport = {
    cutoff: cutoff.toISOString(),
    dryRun,
    games: games.length,
    players: await count(sql`SELECT count(*) n FROM game_players WHERE session_id ${list}`),
    messages: await count(sql`SELECT count(*) n FROM game_messages WHERE session_id ${list}`),
    files: await count(sql`SELECT count(*) n FROM content_files WHERE session_id ${list}`),
    submissions: await count(sql`SELECT count(*) n FROM test_submissions WHERE anonymized_at IS NULL AND created_at < ${cutoff.toISOString()}::timestamptz`),
  };
  if (dryRun) return report;
  for (const id of games) await anonymizeGame(id, now);
  await anonymizeSubmissions(cutoff, now);
  return report;
}

/** Przebieg przy starcie serwera i potem co dobę. RETENTION: „on” usuwa, „dry-run” tylko zapisuje liczby w logu, brak = wyłączone. */
export function scheduleRetention(mode = process.env.RETENTION): void {
  if (mode !== "on" && mode !== "dry-run") return;
  const run = () =>
    runRetention({ dryRun: mode !== "on" })
      .then((r) => console.log("Retencja danych:", JSON.stringify(r)))
      .catch((e) => console.error("Retencja danych nie powiodła się:", e));
  setTimeout(run, 60_000).unref();
  setInterval(run, 24 * 3_600_000).unref();
}
