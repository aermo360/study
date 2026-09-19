"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/password";
import { clientKey, takeAttempt } from "@/lib/rate-limit";
import { SESSION_COOKIE, SESSION_TTL_MS, createSessionToken } from "@/lib/session";

export type LoginState = { error?: string };

function safeNext(value: FormDataEntryValue | null): string {
  return typeof value === "string" && value.startsWith("/panel") ? value : "/panel";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const WINDOW = 15 * 60 * 1000;
  const client = clientKey(await headers());
  // Per klient 5 prób; globalnie 30 — chroni też przed podrabianiem nagłówka IP.
  if (!takeAttempt(`login:${client}`, 5, WINDOW) || !takeAttempt("login:*", 30, WINDOW)) {
    return { error: "Za dużo prób. Spróbuj za 15 minut." };
  }
  const password = form.get("password");
  if (typeof password !== "string" || !(await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH))) {
    return { error: "Nieprawidłowe hasło." };
  }
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
