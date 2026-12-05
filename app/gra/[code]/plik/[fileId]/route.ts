/** Podgląd własnego pliku przez gracza (zadanie z Pomelli). Cudzych plików nie pokazuje. */
import * as data from "@/lib/content/data";
import { FILE_ID_RE } from "@/lib/content/schema";
import { CODE_RE } from "@/lib/game/clock";
import { currentPlayer, sessionByCode } from "@/lib/game/data";

export async function GET(_req: Request, ctx: RouteContext<"/gra/[code]/plik/[fileId]">) {
  const { code, fileId } = await ctx.params;
  const c = code.toUpperCase();
  if (!CODE_RE.test(c) || !FILE_ID_RE.test(fileId)) return new Response("Nie ma takiego pliku", { status: 404 });
  const session = await sessionByCode(c);
  const player = session ? await currentPlayer(session.id) : null;
  const file = player ? await data.fileOf(fileId) : null;
  if (!file || !player || file.playerId !== player.id) return new Response("Nie ma takiego pliku", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: { "Content-Type": file.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
