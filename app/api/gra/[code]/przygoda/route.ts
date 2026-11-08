import { getAdventure } from "@/app/gra/actions";
import { CODE_RE } from "@/lib/game/clock";

/**
 * Stan trybu przygodowego (postęp światów, statusy potworów, rewanże) do odpytywania GET-em.
 * Server Action wykonują się po kolei, więc odpytywanie przez akcję blokowało wysyłanie odpowiedzi.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/gra/[code]/przygoda">) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) return Response.json({ ok: false, error: "Zły kod." }, { status: 404 });
  const r = await getAdventure(code);
  return Response.json(r, { status: r.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } });
}
