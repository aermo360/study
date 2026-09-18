"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/password";
import { takeAttempt } from "@/lib/rate-limit";
import { SESSION_COOKIE, SESSION_TTL_MS, createSessionToken } from "@/lib/session";

export type LoginState = { error?: string };

function safeNext(value: FormDataEntryValue | null): string {
  return typeof value === "string" && value.startsWith("/panel") ? value : "/panel";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const ip = (await headers()).get("x-real-ip") ?? "unknown";
  if (!takeAttempt(`login:${ip}`, 5, 15 * 60 * 1000)) {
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
