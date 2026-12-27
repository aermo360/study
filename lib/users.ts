import "server-only";
import { randomBytes } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { users } from "@/db/schema";
import { db } from "./db";
import { hashPassword } from "./password";

export type UserRow = typeof users.$inferSelect;
/** Zalogowany użytkownik bez hasha hasła (to, co dostają strony i akcje). */
export type CurrentUser = Pick<UserRow, "id" | "email" | "name" | "role" | "canGames">;
export { canUseGames } from "./access";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Aktywne konto razem z hashem hasła (tylko do porównania z sesją, nie wychodzi poza auth-guard). */
export async function getSessionUser(id: number): Promise<{ user: CurrentUser; passwordHash: string | null } | null> {
  const [row] = await db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role, canGames: users.canGames, isActive: users.isActive, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, id));
  if (!row?.isActive) return null;
  return { user: { id: row.id, email: row.email, name: row.name, role: row.role, canGames: row.canGames }, passwordHash: row.passwordHash };
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, normalizeEmail(email)));
  return row ?? null;
}

export async function listUsers() {
  return db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role, isActive: users.isActive, canGames: users.canGames, createdAt: users.createdAt })
    .from(users)
    .orderBy(asc(users.id));
}

/** Hasło startowe do przekazania prowadzącemu: 16 znaków, bez znaków mylących (0/O, 1/l). */
export function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(16);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export async function createMember(email: string, name: string, password: string) {
  const [row] = await db
    .insert(users)
    .values({ email: normalizeEmail(email), name, passwordHash: await hashPassword(password), role: "member" })
    .onConflictDoNothing()
    .returning({ id: users.id });
  return row ?? null; // null = e-mail zajęty
}

/** Zwraca nowy hash: kto zmienia własne hasło, dostaje od razu nową sesję (stare wygasają). */
export async function setPassword(userId: number, password: string): Promise<string> {
  const passwordHash = await hashPassword(password);
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
  return passwordHash;
}
