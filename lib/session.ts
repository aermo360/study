/**
 * Session token: `<userId>.<expiresAtMs>.<passwordVersion>.<hmac>` signed with SESSION_SECRET.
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

/** Skrót hasha hasła: zmienia się razem z hasłem, więc stare sesje przestają pasować do konta. */
export async function passwordVersion(passwordHash: string | null | undefined): Promise<string> {
  return (await hmac(`password:${passwordHash ?? ""}`)).slice(0, 16);
}

/** Konto (aktywne, istniejące, to samo hasło) sprawdza dalej lib/auth-guard.ts. */
export async function createSessionToken(userId: number, passwordHash: string | null, now = Date.now()): Promise<string> {
  const payload = `${userId}.${now + SESSION_TTL_MS}.${await passwordVersion(passwordHash)}`;
  return `${payload}.${await hmac(payload)}`;
}

export type SessionClaims = { userId: number; version: string };

/** Treść ważnego tokenu albo null. Podpis nie mówi, czy hasło jest nadal to samo: to sprawdza auth-guard. */
export async function verifySessionToken(token: string | undefined, now = Date.now()): Promise<SessionClaims | null> {
  if (!token) return null;
  const [userId, expires, version, sig] = token.split(".");
  if (!userId || !expires || !version || !sig || !/^\d+$/.test(userId) || !/^\d+$/.test(expires)) return null;
  if (Number(expires) < now) return null;
  return timingSafeEqual(sig, await hmac(`${userId}.${expires}.${version}`)) ? { userId: Number(userId), version } : null;
}
