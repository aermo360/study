import { canCreateTeam } from "@/lib/game/teams";
import { CARDS, cooldownLeft } from "@/lib/game/cards";
import { CODE_RE } from "@/lib/game/clock";
import { activeEffects, chatFor, hiddenChatIds, answersOf, clockOf, currentPlayer, feedOf, heldCards, sessionByCode, standingsOf, teamsOf } from "@/lib/game/data";
import { positions } from "@/lib/game/presence";
import { currentStreak } from "@/lib/game/scoring";
import { takeAttempt } from "@/lib/rate-limit";

/** Stan gry dla gracza, odpytywany co 3 s: czas, punkty, ranking drużyn, karty, efekty, feed. */
export async function GET(req: Request, ctx: RouteContext<"/api/gra/[code]/stan">) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session) return Response.json({ error: "Nie ma takiej gry." }, { status: 404 });
  const player = await currentPlayer(session.id);
  if (!player) return Response.json({ error: "Dołącz do gry." }, { status: 401 });
  if (!takeAttempt(`gra-stan:${player.id}`, 120, 60_000)) return Response.json({ error: "Za często." }, { status: 429 });

  const now = new Date();
  // Czat: `?chat=<ostatnie id>` dociąga tylko nowe wiadomości (bez parametru: 30 ostatnich).
  const after = Number(new URL(req.url).searchParams.get("chat")) || null;
  const [chat, chatHidden] = await Promise.all([chatFor(session.id, player.teamId, after), hiddenChatIds(session.id)]);
  const [standings, answers, teams, cards, effects, feed] = await Promise.all([
    standingsOf(session.id, session.game),
    answersOf(player.id),
    teamsOf(session.id),
    heldCards(player.teamId),
    activeEffects(player.teamId, now),
    feedOf(session.id, player.teamId, 10),
  ]);
  const me = standings.players.find((p) => p.id === player.id);
  const finishedAnswers = [...answers.values()].filter((a) => a.status !== "open");
  const clock = clockOf(session, now);

  return Response.json(
    {
      status: clock.status,
      remainingS: clock.remainingS,
      cardsEnabled: session.cardsEnabled,
      me: {
        id: player.id,
        nickname: player.nickname,
        emoji: player.emoji,
        teamId: player.teamId,
        points: me?.points ?? 0,
        streak: currentStreak(finishedAnswers.map((a) => ({ correct: a.status === "solved", finishedAt: a.finishedAt! }))),
        boost: player.boostPending,
      },
      // Pusta drużyna (np. wszyscy przeszli gdzie indziej) nie ma miejsca w rankingu ani wśród celów kart.
      teams: standings.teams.filter((t) => t.members > 0).map((t, i) => ({ id: t.id, name: t.name, emoji: t.emoji, score: t.score, members: t.members, rank: i + 1 })),
      // Lobby: wszystkie drużyny z liczbą osób, żeby można było się przenieść albo założyć nową.
      lobby:
        clock.status === "lobby"
          ? {
              teams: teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, size: standings.teams.find((x) => x.id === t.id)?.members ?? 0 })),
              maxTeamSize: session.maxTeamSize,
              canCreate: canCreateTeam(session.teamMode, teams.length, session.maxTeams),
            }
          : null,
      teammates: standings.players.filter((p) => p.teamId === player.teamId).map((p) => ({ nickname: p.nickname, emoji: p.emoji, points: p.points })),
      // Ludziki kolegów z drużyny na mapie (bez siebie), z dymkiem 🆘 po prośbie o pomoc.
      nearby: positions(session.id, now.getTime())
        .filter((p) => p.teamId === player.teamId && p.playerId !== player.id)
        .map((p) => {
          const who = standings.players.find((x) => x.id === p.playerId);
          return { id: p.playerId, nickname: who?.nickname ?? "?", emoji: who?.emoji ?? "🙂", region: p.region, x: p.x, y: p.y, dir: p.dir, help: p.helpUntil > now.getTime() };
        }),
      cards: cards.map((c) => ({ ...CARDS[c.kind], id: c.id })),
      shielded: teams.find((t) => t.id === player.teamId)?.shielded ?? false,
      targets: teams
        .filter((t) => t.id !== player.teamId && (standings.teams.find((x) => x.id === t.id)?.members ?? 0) > 0)
        .map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, cooldown: cooldownLeft(t.lastHitAt, now) })),
      effects: effects.map((e) => ({ kind: e.kind, untilMs: e.effectUntil!.getTime() })),
      feed: feed.map((f) => ({ id: f.id, kind: f.kind, message: f.message, teamOnly: f.teamOnly, at: f.createdAt.toISOString() })),
      serverNow: now.getTime(),
      chatEnabled: session.chatEnabled,
      muted: player.muted,
      chat,
      chatHidden,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
