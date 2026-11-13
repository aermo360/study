import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { campaignsOfSession, configOf } from "@/lib/ads/data";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";
import { sessionById, standingsOf, teamsOf } from "@/lib/game/data";

/** Komórka CSV. Tekst zaczynający się od = + - @ dostaje apostrof, żeby arkusz nie potraktował go jak formuły (nick „-2+3”). */
const cell = (v: string | number) => {
  const text = typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : String(v);
  return `"${text.replaceAll('"', '""')}"`;
};

/** Wyniki gry do arkusza: gracz, drużyna, punkty, zadania, światy. */
export async function GET(_req: Request, ctx: RouteContext<"/panel/gra/[id]/csv">) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return new Response("Brak dostępu", { status: 401 });
  const id = Number((await ctx.params).id);
  const session = Number.isInteger(id) ? await sessionById(id) : null;
  if (!session) return new Response("Nie ma takiej gry", { status: 404 });
  const [standings, teams] = await Promise.all([standingsOf(id, session.game), teamsOf(id)]);
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  let rows: (string | number)[][] = [
    ["miejsce", "nick", "drużyna", "punkty", "zadania zaliczone", "światy ukończone", "boss"],
    ...standings.players.map((p, i) => [i + 1, p.nickname, teamName.get(p.teamId) ?? "", p.points, p.solved, p.worlds, p.bossBeaten ? "tak" : "nie"]),
  ];
  if (session.game === "ads") {
    // Symulator: procent i punkty za każdy scenariusz zamiast światów i bossa.
    const [config, campaigns] = await Promise.all([configOf(id), campaignsOfSession(id)]);
    const scenarios = SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
    rows = [
      ["nick", "grupa", "punkty razem", ...scenarios.flatMap((s) => [`${s.title}: %`, `${s.title}: pkt`, `${s.title}: publikacje`])],
      ...standings.players.map((p) => [
        p.nickname,
        teamName.get(p.teamId) ?? "",
        p.points,
        ...scenarios.flatMap((s) => {
          const c = campaigns.find((x) => x.playerId === p.id && x.scenarioId === s.id);
          return [c?.grade?.pct ?? "", c?.grade?.points ?? "", c?.publishes ?? 0];
        }),
      ]),
    ];
  }
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="gra-${session.code}.csv"`, "Cache-Control": "no-store" },
  });
}
