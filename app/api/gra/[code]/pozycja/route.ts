import { z } from "zod";
import { CODE_RE } from "@/lib/game/clock";
import { packMeta } from "@/lib/game/packs";
import { currentPlayer, sessionByCode } from "@/lib/game/data";
import { setPosition } from "@/lib/game/presence";
import { takeAttempt } from "@/lib/rate-limit";

const body = z.object({
  region: z.number().int().min(1).max(50),
  x: z.number().int().min(0).max(200),
  y: z.number().int().min(0).max(200),
  dir: z.enum(["up", "down", "left", "right"]),
});

/** Pozycja ludzika na mapie (dla kolegów z drużyny). Tylko w pamięci, bez punktów. */
export async function POST(req: Request, ctx: RouteContext<"/api/gra/[code]/pozycja">) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session) return Response.json({ error: "Nie ma takiej gry." }, { status: 404 });
  const player = await currentPlayer(session.id);
  if (!player) return Response.json({ error: "Dołącz do gry." }, { status: 401 });
  if (!takeAttempt(`gra-poz:${player.id}`, 90, 60_000)) return Response.json({ error: "Za często." }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !packMeta(session.game).regions[parsed.data.region]) return Response.json({ error: "Zła pozycja." }, { status: 400 });
  setPosition(session.id, { playerId: player.id, teamId: player.teamId, ...parsed.data });
  return new Response(null, { status: 204 });
}
