import { agencyHome } from "@/app/gra/agency-actions";
import { CODE_RE } from "@/lib/game/clock";
import { currentPlayer, sessionByCode } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

/**
 * Stan „Wojny agencji” dla gracza (co 3 s): runda, wydarzenie, mapa klientów, zlecenia drużyny ze sterami, ranking.
 * GET zamiast akcji serwerowej, bo akcje idą jedna po drugiej i odpytywanie blokowałoby zapis kampanii.
 * `?k=<id kampanii>` = gracz ma ją otwartą: odświeża jego stery (sygnał obecności).
 */
export async function GET(req: Request, ctx: RouteContext<"/api/gra/[code]/agencje">) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Zły kod." }, { status: 404 });
  const session = await sessionByCode(code);
  if (!session || session.game !== "agencje") return Response.json({ error: "Nie ma takiej gry." }, { status: 404 });
  const player = await currentPlayer(session.id);
  if (!player) return Response.json({ error: "Dołącz ponownie." }, { status: 401 });
  if (!takeAttempt(`agency-stan:${player.id}`, 120, 60_000)) return Response.json({ error: "Za często." }, { status: 429 });
  const viewing = Number(new URL(req.url).searchParams.get("k")) || undefined;
  const r = await agencyHome(code, viewing);
  if (!r.ok) return Response.json({ error: r.error }, { status: 401 });
  return Response.json({ ...r.home, serverNow: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
