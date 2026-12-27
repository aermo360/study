"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { clientKey, takeAttempt } from "@/lib/rate-limit";
import { setSessionCookie } from "@/lib/session-cookie";
import { setPassword } from "@/lib/users";

export type PasswordState = { error?: string; ok?: boolean };

export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireUser();
  // Hasło właściciela pochodzi z ADMIN_PASSWORD_HASH i nadpisuje się przy każdym starcie serwera.
  if (user.role === "owner") return { error: "Hasło właściciela zmienia się w pliku .env na serwerze." };
  if (!takeAttempt(`password:${user.id}:${clientKey(await headers())}`, 5, 15 * 60 * 1000)) {
    return { error: "Za dużo prób. Spróbuj za 15 minut." };
  }
  const current = form.get("current");
  const next = form.get("next");
  const repeat = form.get("repeat");
  if (typeof current !== "string" || typeof next !== "string" || typeof repeat !== "string") return { error: "Uzupełnij pola." };
  if (next.length < 10 || next.length > 200) return { error: "Nowe hasło musi mieć co najmniej 10 znaków." };
  if (next !== repeat) return { error: "Nowe hasła się różnią." };
  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!(await verifyPassword(current, row?.passwordHash ?? undefined))) return { error: "Obecne hasło jest nieprawidłowe." };
  await setSessionCookie(user.id, await setPassword(user.id, next));
  return { ok: true };
}
