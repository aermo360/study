/**
 * Klucz quizu ze slajdu dla osób bez logowania: do przeglądarki idzie zaszyfrowany, a serwer otwiera go
 * dopiero po wybraniu odpowiedzi (app/s/quiz-action.ts). Bez zapisu w bazie i bez szukania pytania w pliku.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export type QuizKey = { correct: number; why?: string };

function key(): Buffer {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (min. 32 chars)");
  return createHash("sha256").update(`quiz:${s}`).digest();
}

export function sealQuiz(data: QuizKey): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function openQuiz(sealed: string): QuizKey | null {
  try {
    const raw = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")) as QuizKey;
  } catch {
    return null;
  }
}
