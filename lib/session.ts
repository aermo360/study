/**
 * Stateless session token: `<userId>.<expiresAtMs>.<hmac>` signed with SESSION_SECRET.
 * Uses Web Crypto so it works both in proxy.ts and in server code.
 */
export const SESSION_COOKIE = "study_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (min. 32 chars)");
  return s;
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
  return Buffer.from(sig).toString("base64url");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Token: `<userId>.<expiresAtMs>.<hmac>`. Konto (aktywne, istniejące) sprawdza dalej lib/auth-guard.ts. */
export async function createSessionToken(userId: number, now = Date.now()): Promise<string> {
  const payload = `${userId}.${now + SESSION_TTL_MS}`;
  return `${payload}.${await hmac(payload)}`;
}

/** Zwraca id użytkownika z ważnego tokenu albo null. */
export async function verifySessionToken(token: string | undefined, now = Date.now()): Promise<number | null> {
  if (!token) return null;
  const [userId, expires, sig] = token.split(".");
  if (!userId || !expires || !sig || !/^\d+$/.test(userId) || !/^\d+$/.test(expires)) return null;
  if (Number(expires) < now) return null;
  return timingSafeEqual(sig, await hmac(`${userId}.${expires}`)) ? Number(userId) : null;
}
