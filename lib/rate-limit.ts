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
