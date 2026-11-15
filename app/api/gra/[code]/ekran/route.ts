import { cookies } from "next/headers";
import { CODE_RE } from "@/lib/game/clock";
import { packMeta } from "@/lib/game/packs";
import { tasksOf } from "@/lib/game/packs/tasks";
import { clockOf, feedOf, playersOf, sessionAnswers, sessionByCode, sessionCards, standingsOf } from "@/lib/game/data";
import { positions } from "@/lib/game/presence";
import { computeAwards } from "@/lib/game/standings";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/** Stan na rzutnik (tylko dla zalogowanego prowadzącego): ranking, top 10, feed, nagrody na koniec. */
export async function GET(_req: Request, ctx: RouteContext<"/api/gra/[code]/ekran">) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return Response.json({ error: "Brak dostępu" }, { status: 401 });
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session) return Response.json({ error: "Nie ma takiej gry." }, { status: 404 });
  const clock = clockOf(session);
  const [standings, feed, players] = await Promise.all([standingsOf(session.id, session.game), feedOf(session.id, null, 14), playersOf(session.id)]);
  let awards = null;
  if (clock.status === "finished") {
    const [answers, cards] = await Promise.all([sessionAnswers(session.id), sessionCards(session.id)]);
    awards = computeAwards(tasksOf(packMeta(session.game).id), players, answers, cards.filter((c) => c.playedAt));
  }
  return Response.json(
    {
      title: session.title,
      code: session.code,
      status: clock.status,
      remainingS: clock.remainingS,
      // W lobby widać wszystkie drużyny (także puste, do wyboru); w grze i na podium tylko te z ludźmi.
      teams: clock.status === "lobby" ? standings.teams : standings.teams.filter((t) => t.members > 0),
      players: standings.players.slice(0, 10),
      playerCount: standings.players.length,
      lobby: clock.status === "lobby" ? players.filter((p) => !p.kicked).map((p) => ({ nickname: p.nickname, emoji: p.emoji, teamId: p.teamId })) : [],
      feed: feed.map((f) => ({ id: f.id, message: f.message })),
      // Ilu graczy jest w każdym regionie mapy (tryb przygodowy).
      regions: positions(session.id).reduce<Record<number, number>>((acc, p) => ({ ...acc, [p.region]: (acc[p.region] ?? 0) + 1 }), {}),
      awards,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
