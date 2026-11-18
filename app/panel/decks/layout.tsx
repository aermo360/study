import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth-guard";

/** Prezentacje: każde konto widzi tylko swoje (frontmatter `owner`, lib/deck-library.ts → canSeeDeck). */
export default async function DecksLayout({ children }: { children: ReactNode }) {
  await requireUser();
  return children;
}
