import { cookies } from "next/headers";
import { clientsFor } from "@/lib/agency/clients";
import { agencyEvent } from "@/lib/agency/events";
import { phaseOf } from "@/lib/agency/phase";
import { rankingOf } from "@/lib/agency/ranking";
import { ROUNDS } from "@/lib/agency/rules";
import * as data from "@/lib/agency/data";
import { CODE_RE } from "@/lib/game/clock";
import { clockOf, feedOf, sessionByCode } from "@/lib/game/data";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/** Rzutnik „Wojny agencji” (tylko zalogowany prowadzący): mapa z flagami agencji, wyścig, wydarzenie, feed, gala. */
export async function GET(_req: Request, ctx: RouteContext<"/api/gra/[code]/agencje/ekran">) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return Response.json({ error: "Brak dostępu" }, { status: 401 });
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session || session.game !== "agencje") return Response.json({ error: "Nie ma takiej gry." }, { status: 404 });
  const clock = clockOf(session);
  const { round, event, state } = await phaseOf(session, await data.stateOf(session.id));
  const limits = data.limitsOf(state);
  const [rank, feed] = await Promise.all([rankingOf(session.id), feedOf(session.id, null, 12)]);
  const teamOf = new Map(rank.teams.map((t) => [t.id, t]));
  const info = ROUNDS.find((r) => r.id === round)!;
  return Response.json(
    {
      title: session.title,
      code: session.code,
      status: clock.status,
      remainingS: clock.remainingS,
      round: { id: info.id, name: info.name, lead: info.lead },
      event: clock.status !== "lobby" ? agencyEvent(event) : null,
      clients: clientsFor(round).map((c) => ({
        id: c.id,
        name: c.name,
        pitch: c.pitch,
        fee: c.fee,
        platform: c.platform,
        kind: c.kind,
        premium: !!c.premium,
        round: c.round,
        x: c.x,
        y: c.y,
        district: c.district,
        takers: rank.contracts.filter((k) => k.clientId === c.id && k.status !== "dropped").map((k) => ({ teamId: k.teamId, emoji: teamOf.get(k.teamId)?.emoji ?? "?", name: teamOf.get(k.teamId)?.name ?? "?", pct: k.pct })),
        slots: c.round === 4 ? null : limits.perClient,
        problem: null,
      })),
      standings: rank.standings,
      lobby: clock.status === "lobby" ? rank.teams.map((t) => ({ ...t, players: rank.players.filter((p) => p.teamId === t.id && !p.kicked).map((p) => ({ nickname: p.nickname, emoji: p.emoji })) })) : null,
      feed: feed.map((f) => ({ id: f.id, message: f.message })),
      awards: clock.status === "finished" ? rank.awards() : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
