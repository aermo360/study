/** Plik studenta dla prowadzącego (galeria i podgląd pracy w zadaniu z Pomelli). */
import { currentUser } from "@/lib/auth-guard";
import * as data from "@/lib/content/data";
import { FILE_ID_RE } from "@/lib/content/schema";
import { sessionById } from "@/lib/game/data";
import { ownsGame } from "@/lib/game/lecturer";

export async function GET(req: Request, ctx: RouteContext<"/panel/gra/[id]/plik/[fileId]">) {
  const user = await currentUser();
  if (!user) return new Response("Brak dostępu", { status: 401 });
  const { id: raw, fileId } = await ctx.params;
  const id = Number(raw);
  const session = Number.isInteger(id) ? await sessionById(id) : null;
  if (!ownsGame(user, session) || !FILE_ID_RE.test(fileId)) return new Response("Nie ma takiego pliku", { status: 404 });
  const file = await data.fileOf(fileId);
  if (!file || file.sessionId !== id) return new Response("Nie ma takiego pliku", { status: 404 });
  const download = new URL(req.url).searchParams.has("pobierz");
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      ...(download ? { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}` } : {}),
    },
  });
}
