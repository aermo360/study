import type { ReactNode } from "react";
import { requireGames } from "@/lib/auth-guard";

/** Gry: właściciel i konta z włączonym dostępem; inne konta dostają 404. Gry są osobne dla każdego prowadzącego. */
export default async function GameLayout({ children }: { children: ReactNode }) {
  await requireGames();
  return children;
}
