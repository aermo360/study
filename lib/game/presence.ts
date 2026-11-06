import "server-only";
import type { Dir } from "./adventure/types";

/**
 * Gdzie są gracze na mapie: tylko w pamięci procesu (aplikacja działa w jednym kontenerze).
 * Wpis wygasa po 20 s bez aktualizacji. Nic tu nie jest trwałe ani punktowane.
 */
export type Presence = { playerId: number; teamId: number; region: number; x: number; y: number; dir: Dir; at: number; helpUntil: number };

const TTL_MS = 20_000;
const HELP_MS = 45_000;
const store = new Map<number, Map<number, Presence>>();

function session(sessionId: number) {
  let s = store.get(sessionId);
  if (!s) store.set(sessionId, (s = new Map()));
  return s;
}

export function setPosition(sessionId: number, p: Omit<Presence, "at" | "helpUntil">, now = Date.now()): void {
  const s = session(sessionId);
  s.set(p.playerId, { ...p, at: now, helpUntil: s.get(p.playerId)?.helpUntil ?? 0 });
}

export function markHelp(sessionId: number, playerId: number, now = Date.now()): void {
  const prev = session(sessionId).get(playerId);
  if (prev) prev.helpUntil = now + HELP_MS;
}

export function positions(sessionId: number, now = Date.now()): Presence[] {
  const s = session(sessionId);
  const out: Presence[] = [];
  for (const [id, p] of s) {
    if (now - p.at > TTL_MS) s.delete(id);
    else out.push(p);
  }
  return out;
}
