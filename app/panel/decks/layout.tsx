import type { ReactNode } from "react";
import { requireOwner } from "@/lib/auth-guard";

/** Prezentacje (content/decks) są treścią właściciela aplikacji; inne konta dostają 404. */
export default async function DecksLayout({ children }: { children: ReactNode }) {
  await requireOwner();
  return children;
}
