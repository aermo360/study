import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

export async function runMigrations(connectionString: string) {
  const pool = new Pool({ connectionString, max: 1 });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: path.join(process.cwd(), "migrations") });
    await syncOwnerFromEnv(pool);
  } finally {
    await pool.end();
  }
}

/**
 * Konto właściciela (id 1) bierze e-mail i hasło ze zmiennych środowiskowych, tak jak wcześniej jedyne
 * hasło panelu. Zmiana ADMIN_PASSWORD_HASH / ADMIN_EMAIL i restart = nowe dane logowania właściciela.
 */
export async function syncOwnerFromEnv(pool: Pool, env: NodeJS.ProcessEnv = process.env) {
  const hash = env.ADMIN_PASSWORD_HASH?.trim();
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!hash && !email) return;
  try {
    await pool.query(
      `UPDATE users SET password_hash = COALESCE($1, password_hash), email = COALESCE($2, email) WHERE id = 1 AND role = 'owner'`,
      [hash || null, email || null],
    );
  } catch (error) {
    // Np. ADMIN_EMAIL zajęty przez inne konto: serwer startuje, właściciel zostaje przy starych danych.
    console.error("Nie udało się zsynchronizować konta właściciela z env:", error);
  }
}
