import type { ReactNode } from "react";
import { requireOwner } from "@/lib/auth-guard";

/** Gry są treścią właściciela aplikacji; inne konta dostają 404. */
export default async function GameLayout({ children }: { children: ReactNode }) {
  await requireOwner();
  return children;
}
