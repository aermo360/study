import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, passwordVersion, verifySessionToken } from "./session";
import { canUseGames, getSessionUser, type CurrentUser } from "./users";

/** Zalogowany i aktywny użytkownik albo null. Jedno zapytanie na żądanie (React cache). */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const claims = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const found = await getSessionUser(claims.userId);
  // Zmiana albo reset hasła unieważnia sesje na wszystkich urządzeniach.
  return found && (await passwordVersion(found.passwordHash)) === claims.version ? found.user : null;
});

/** Wymagane w każdej server action i stronie panelu (akcje są wywoływalne z dowolnej ścieżki). */
export async function requireUser(): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

/** Konta i prezentacje bez właściciela należą do właściciela aplikacji; inne konta ich nie widzą. */
export async function requireOwner(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "owner") notFound();
  return user;
}

/** Gry i symulator: właściciel albo konto z włączonym dostępem (users.can_games). */
export async function requireGames(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!canUseGames(user)) notFound();
  return user;
}
