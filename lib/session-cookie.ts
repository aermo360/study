import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_TTL_MS, createSessionToken } from "./session";

/** Sesja tej przeglądarki dla bieżącego hasła konta (logowanie i zmiana własnego hasła). */
export async function setSessionCookie(userId: number, passwordHash: string | null) {
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(userId, passwordHash), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}
