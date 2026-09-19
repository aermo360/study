/** In-memory fixed-window limiter; fine for a single-instance, single-user app. */
const hits = new Map<string, { count: number; resetAt: number }>();

export function takeAttempt(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/**
 * Klucz klienta za Cloudflare: `CF-Connecting-IP` (prawdziwe IP), w razie braku `X-Real-IP`.
 * Nagłówek można podrobić przy ominięciu CF, dlatego obok działa globalny limit (login/actions.ts).
 */
export function clientKey(headers: Headers): string {
  return headers.get("cf-connecting-ip") ?? headers.get("x-real-ip") ?? "unknown";
}
