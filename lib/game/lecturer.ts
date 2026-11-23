import "server-only";
import { notFound } from "next/navigation";
import { requireGames } from "@/lib/auth-guard";
import { ownsGame } from "@/lib/access";
import type { CurrentUser } from "@/lib/users";
import { sessionById, type GameSessionRow } from "./data";

export { ownsGame };

/** Gra prowadzącego na stronach i w akcjach panelu: cudza albo nieistniejąca gra = 404. */
export async function requireOwnGame(gameId: number): Promise<{ user: CurrentUser; session: GameSessionRow }> {
  const user = await requireGames();
  const session = Number.isInteger(gameId) ? await sessionById(gameId) : null;
  if (!ownsGame(user, session)) notFound();
  return { user, session };
}
