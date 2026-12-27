/** In-memory fixed-window limiter; fine for a single-instance app. */
const hits = new Map<string, { count: number; resetAt: number }>();

const SWEEP_AT = 500;
const SWEEP_EVERY_MS = 60_000;
let nextSweep = 0;

/** Wygasłe wpisy znikają najwyżej raz na minutę: klucze zawierają adresy i nicki, więc bez tego mapa rośnie do restartu. */
function sweep(now: number) {
  if (hits.size < SWEEP_AT || now < nextSweep) return;
  nextSweep = now + SWEEP_EVERY_MS;
  for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
}

export const trackedKeys = () => hits.size;

export function takeAttempt(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    sweep(now);
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return limit > 0;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/**
 * Klucz klienta za Cloudflare: `CF-Connecting-IP` (prawdziwe IP), w razie braku `X-Real-IP`.
 * Cała sala wychodzi zwykle z jednego adresu, więc limity na ten klucz muszą mieć zapas na 60 osób.
 */
export function clientKey(headers: Headers): string {
  return headers.get("cf-connecting-ip") ?? headers.get("x-real-ip") ?? "unknown";
}
