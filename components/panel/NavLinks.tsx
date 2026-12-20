"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/panel", label: "Pulpit", icon: "M3 12 12 4l9 8M5 10v10h14V10" },
  { href: "/panel/groups", label: "Grupy", icon: "M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a3 3 0 0 0-3-3M4 19v-1a3 3 0 0 1 3-3" },
  { href: "/panel/courses", label: "Przedmioty", icon: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" },
  { href: "/panel/decks", label: "Prezentacje", icon: "M3 5h18v11H3zM12 16v4M8 20h8" },
  { href: "/panel/testy", label: "Testy", icon: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 14l2 2 4-4" },
  { href: "/panel/losowacz", label: "Losowacz", icon: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" },
  { href: "/panel/gra", games: true, label: "Gra", icon: "M6 9h4M8 7v4M15 10h.01M18 8h.01M7 4h10a5 5 0 0 1 5 5v2a6 6 0 0 1-10.2 4.3L11 14.5l-.8.8A6 6 0 0 1 2 11V9a5 5 0 0 1 5-5" },
  { href: "/symulator", games: true, label: "Symulator", icon: "M3 6h6l2 2h10v11H3zM8 13h3M8 16h6" },
  { href: "/panel/earnings", label: "Zarobki", icon: "M4 19V9M10 19V5M16 19v-7M22 19H2" },
  { href: "/panel/rates", label: "Stawki", icon: "M12 3v18M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6" },
  { href: "/panel/konta", ownerOnly: true, label: "Konta", icon: "M15 19v-1a4 4 0 0 0-8 0v1M11 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 8v6M22 11h-6" },
];

/** Konta widzi tylko właściciel; gry i symulator właściciel i konta z dostępem (`canGames`); prezentacje każdy swoje. */
export function NavLinks({ variant, isOwner, canGames }: { variant: "side" | "top"; isOwner: boolean; canGames: boolean }) {
  const pathname = usePathname();
  return (
    <>
      {NAV.filter((item) => ("ownerOnly" in item ? isOwner : "games" in item ? canGames : true)).map((item) => {
        const active = item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
        return variant === "side" ? (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
              active
                ? "bg-paper font-semibold text-ink shadow-[var(--shadow)] ring-1 ring-line"
                : "text-ink-2 hover:bg-paper hover:text-ink"
            }`}
          >
            <svg viewBox="0 0 24 24" className={`size-[18px] shrink-0 ${active ? "text-accent" : "text-muted group-hover:text-ink"}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={item.icon} />
            </svg>
            {item.label}
          </Link>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
              active ? "bg-ink font-semibold text-paper" : "text-ink-2 hover:bg-paper-3"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
