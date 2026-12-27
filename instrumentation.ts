/** Na produkcji migracje uruchamiają się raz przy starcie serwera, zanim przyjmie ruch. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.RUN_MIGRATIONS !== "true") return;
  const { runMigrations } = await import("./lib/migrate");
  await runMigrations(process.env.DATABASE_URL!);
  // Dane studentów starsze niż pół roku (RETENTION=on albo dry-run).
  const { scheduleRetention } = await import("./lib/retention");
  scheduleRetention();
}
