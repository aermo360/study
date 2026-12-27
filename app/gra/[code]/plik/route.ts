/**
 * Wgranie obrazka w zadaniu z plikami (symulator SEO i treści, ćwiczenie z Pomelli).
 * Przeglądarka zmniejsza obrazek przed wysłaniem; serwer sprawdza gracza, zadanie, typ po bajtach i rozmiar.
 */
import { limitedForm } from "@/lib/limited-body";
import { randomUUID } from "node:crypto";
import * as data from "@/lib/content/data";
import { cleanName, imageMime } from "@/lib/content/files";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "@/lib/content/schema";
import { contentScenario } from "@/lib/content/server";
import { CODE_RE } from "@/lib/game/clock";
import { clockOf, currentPlayer, sessionByCode } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(req: Request, ctx: RouteContext<"/gra/[code]/plik">) {
  const code = (await ctx.params).code.toUpperCase();
  if (!CODE_RE.test(code)) return fail("Nie ma takiej gry.", 404);
  const session = await sessionByCode(code);
  if (!session || session.game !== "content") return fail("Nie ma takiej gry.", 404);
  const player = await currentPlayer(session.id);
  if (!player) return fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.", 401);
  const status = clockOf(session).status;
  if (status !== "running") return fail(status === "finished" ? "Prowadzący zakończył grę. Wyniki zostały zapisane." : "Teraz nie można wgrywać plików: poczekaj na prowadzącego.", 409);
  if (!takeAttempt(`content-file:${player.id}`, 20, 60_000)) return fail("Za dużo plików naraz. Odczekaj minutę.", 429);

  let form: FormData | "too-large";
  try {
    form = await limitedForm(req, MAX_UPLOAD_BYTES + 20_000);
  } catch {
    return fail("Nie udało się odczytać pliku.");
  }
  if (form === "too-large") return fail("Plik jest za duży (najwyżej ok. 1 MB po zmniejszeniu).", 413);
  const scenarioId = String(form.get("scenario") ?? "");
  const file = form.get("file");
  const config = await data.contentConfigOf(session.id);
  const s = config.scenarios.includes(scenarioId) ? contentScenario(scenarioId) : undefined;
  if (!s || s.kind !== "upload") return fail("Tego zadania nie ma w tych zajęciach.", 404);
  if (!(file instanceof File)) return fail("Brak pliku.");
  if (file.size > MAX_UPLOAD_BYTES) return fail("Plik jest za duży (najwyżej ok. 1 MB po zmniejszeniu).", 413);
  if ((await data.fileCount(player.id, s.id)) >= MAX_UPLOAD_FILES * 2) return fail("W tym zadaniu wgrano już za dużo plików.", 409);

  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = imageMime(bytes);
  if (!mime) return fail("To nie jest obrazek JPG, PNG ani WebP.", 415);
  const id = randomUUID();
  await data.insertFile({ id, sessionId: session.id, playerId: player.id, scenarioId: s.id, name: cleanName(file.name), mime, data: bytes });
  return Response.json({ ok: true, id });
}
