import { clarityConfigOf } from "@/lib/clarity/data";
import { CODE_RE } from "@/lib/game/clock";
import { clockOf, currentPlayer, sessionByCode } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

/** Lekki stan „Detektywa z mapą cieplną” dla ucznia (co kilka sekund): zegar zajęć i wersja ustawień prowadzącego (odblokowane rundy). */
export async function GET(_req: Request, ctx: RouteContext<"/api/gra/[code]/detektyw">) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session || session.game !== "clarity") return Response.json({ error: "Nie ma takich zajęć." }, { status: 404 });
  const player = await currentPlayer(session.id);
  if (!player) return Response.json({ error: "Dołącz ponownie." }, { status: 401 });
  if (!takeAttempt(`cl-stan:${player.id}`, 60, 60_000)) return Response.json({ error: "Za często." }, { status: 429 });
  const config = await clarityConfigOf(session.id);
  const clock = clockOf(session);
  return Response.json({ status: clock.status, remainingS: clock.remainingS, rev: config.rev, serverNow: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
