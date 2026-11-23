"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { users } from "@/db/schema";
import { requireOwner } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { createMember, generatePassword, setPassword } from "@/lib/users";

/** Wynik pokazywany raz: hasło startowe do przekazania prowadzącemu (nie zapisujemy go nigdzie jawnie). */
export type AccountState = { error?: string; created?: { email: string; password: string } };

const id = z.coerce.number().int().positive();

export async function createAccount(_prev: AccountState, form: FormData): Promise<AccountState> {
  await requireOwner();
  const input = z
    .object({ email: z.email().max(200), name: z.string().trim().max(120) })
    .safeParse({ email: String(form.get("email") ?? "").trim(), name: form.get("name") ?? "" });
  if (!input.success) return { error: "Podaj poprawny adres e-mail." };
  const password = generatePassword();
  const row = await createMember(input.data.email, input.data.name, password);
  if (!row) return { error: "Konto z tym adresem już istnieje." };
  revalidatePath("/panel/konta");
  return { created: { email: input.data.email.toLowerCase(), password } };
}

/** Nowe hasło dla konta członka (np. zapomniane). Działa tylko na kontach `member`. */
export async function resetAccountPassword(_prev: AccountState, form: FormData): Promise<AccountState> {
  await requireOwner();
  const userId = id.parse(form.get("userId"));
  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.role, "member")));
  if (!user) return { error: "Nie ma takiego konta." };
  const password = generatePassword();
  await setPassword(userId, password);
  return { created: { email: user.email, password } };
}

/** Dostęp konta „member” do gier i symulatora. Gry są osobne dla każdego konta; cudzych nie widać. */
export async function setGamesAccess(userId: number, canGames: boolean) {
  await requireOwner();
  await db
    .update(users)
    .set({ canGames: z.boolean().parse(canGames) })
    .where(and(eq(users.id, id.parse(userId)), eq(users.role, "member")));
  revalidatePath("/panel/konta");
}

/** Wyłączenie konta: logowanie i aktywne sesje przestają działać od razu, dane zostają. */
export async function setAccountActive(userId: number, isActive: boolean) {
  await requireOwner();
  await db
    .update(users)
    .set({ isActive: z.boolean().parse(isActive) })
    .where(and(eq(users.id, id.parse(userId)), eq(users.role, "member")));
  revalidatePath("/panel/konta");
}
