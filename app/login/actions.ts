"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/password";
import { clientKey, takeAttempt } from "@/lib/rate-limit";
import { setSessionCookie } from "@/lib/session-cookie";
import { SESSION_COOKIE } from "@/lib/session";
import { findUserByEmail, normalizeEmail } from "@/lib/users";

// Hash losowego hasła, którego nikt nie zna — porównanie trwa tyle samo, gdy konta nie ma.
const DUMMY_HASH = "scrypt:AAAAAAAAAAAAAAAAAAAAAA:" + "A".repeat(86);

const WINDOW = 15 * 60 * 1000;
const MAX_WAITING = 20;
let waiting = 0;

export type LoginState = { error?: string };

function safeNext(value: FormDataEntryValue | null): string {
  return typeof value === "string" && value.startsWith("/panel") ? value : "/panel";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || email.length > 200 || password.length > 200) {
    return { error: "Podaj e-mail i hasło." };
  }
  const client = clientKey(await headers());
  // Blokada tylko dla pary adres + konto i dla samego adresu: wspólny licznik pozwalałby obcej osobie zamknąć logowanie wszystkim.
  if (!takeAttempt(`login:${client}:${normalizeEmail(email)}`, 8, WINDOW) || !takeAttempt(`login:${client}`, 40, WINDOW)) {
    return { error: "Za dużo prób. Spróbuj za 15 minut." };
  }
  // Podrabianie adresu przy zgadywaniu haseł: powyżej progu każda próba czeka, a czekać może naraz tylko kilka.
  if (!takeAttempt("login:*", 60, WINDOW)) {
    if (waiting >= MAX_WAITING) return { error: "Serwer sprawdza teraz dużo logowań. Spróbuj za kilka sekund." };
    waiting += 1;
    try {
      await new Promise((r) => setTimeout(r, 1500));
    } finally {
      waiting -= 1;
    }
  }
  const user = await findUserByEmail(email);
  // Hasło sprawdzane także dla nieistniejącego konta (stały czas odpowiedzi, bez zgadywania e-maili).
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.isActive || !ok) return { error: "Nieprawidłowy e-mail lub hasło." };
  await setSessionCookie(user.id, user.passwordHash);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
