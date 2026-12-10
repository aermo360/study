import type { ReactNode } from "react";
import Link from "next/link";
import { ColorModeSwitch } from "@/components/panel/ColorModeSwitch";
import { NavLinks } from "@/components/panel/NavLinks";
import { requireUser } from "@/lib/auth-guard";
import { canUseGames } from "@/lib/users";
import { logout } from "../login/actions";

function Wordmark() {
  return (
    <Link href="/panel" className="font-display text-2xl font-semibold tracking-tight">
      Study<span className="text-accent">.</span>
    </Link>
  );
}

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser(); // obrona w głąb: proxy.ts już pilnuje /panel
  const isOwner = user.role === "owner";
  const canGames = canUseGames(user);
  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-canvas px-4 py-6 lg:flex print:!hidden">
        <div className="mb-8 px-3">
          <Wordmark />
          <div className="mt-2 text-xs text-muted">WSB · DSW · PWr · UO</div>
        </div>
        <nav className="flex flex-col gap-1">
          <NavLinks variant="side" isOwner={isOwner} canGames={canGames} />
        </nav>
        <div className="mt-auto px-3">
          <div className="mb-4">
            <ColorModeSwitch />
          </div>
          <Link href="/panel/konto" className="block truncate text-sm text-ink-2 hover:text-ink" title={user.email}>
            {user.name || user.email}
          </Link>
          <form action={logout} className="mt-1">
            <button type="submit" className="text-sm text-muted hover:text-ink">
              Wyloguj się
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur lg:hidden print:hidden">
          <div className="flex items-center justify-between px-4 pt-3">
            <Wordmark />
            <div className="flex items-center gap-3">
              <ColorModeSwitch compact />
              <form action={logout}>
                <button type="submit" className="text-sm text-muted">
                  Wyloguj
                </button>
              </form>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto py-2 pr-10 pl-3 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none]">
            <NavLinks variant="top" isOwner={isOwner} canGames={canGames} />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
