"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * Pełny ekran dla rzutników renderowanych na serwerze: zasłania menu panelu (zarobki, nazwa konta) przed studentami.
 * Dane odświeżają się w miejscu, bez przeładowania strony, więc nie ma mignięcia i zostaje przewinięcie.
 */
export function ProjectorFrame({ everySec, children }: { everySec: number; children: ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), everySec * 1000);
    return () => clearInterval(id);
  }, [router, everySec]);
  return <div className="fixed inset-0 z-[100] overflow-auto bg-paper">{children}</div>;
}
