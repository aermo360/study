/** Czyste reguły dostępu (bez bazy), żeby dało się je testować. */
type Account = { id: number; role: "owner" | "member"; canGames: boolean };

/** Gry i symulator: właściciel zawsze, konto „member” po włączeniu w /panel/konta. */
export const canUseGames = (u: Pick<Account, "role" | "canGames">): boolean => u.role === "owner" || u.canGames;

/** Gra prowadzącego: konto z dostępem do gier i tylko jego własna sesja (właściciel aplikacji też nie widzi cudzych). */
export function ownsGame<S extends { ownerId: number }>(user: Account | null, session: S | null): session is S {
  return !!user && !!session && canUseGames(user) && session.ownerId === user.id;
}
