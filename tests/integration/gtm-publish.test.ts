/** Menedżer tagów przez akcje ucznia: publikacja ze starej karty nie nadpisuje nowszego szkicu. npm run test:db. */
import { beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-real-ip": "10.0.0.1" }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

describe.skipIf(!url)("Menedżer tagów: publikacja ze starej karty (Postgres)", () => {
  let gtm: typeof import("@/app/gra/gtm-actions");
  let registry: typeof import("@/lib/gtm/scenarios/registry");
  const ID = "gtm-utm-lumi";
  const CODE = "GTMK";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
    await (await import("@/lib/migrate")).runMigrations(url!);
    const { db } = await import("@/lib/db");
    const { sql } = await import("drizzle-orm");
    const schema = await import("@/db/schema");
    await db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: CODE, title: "Tagi", game: "gtm", durationMin: 0, status: "running", startedAt: new Date() }).returning();
    const [t] = await db.insert(schema.gameTeams).values({ sessionId: s.id, name: "A", emoji: "🦊", position: 0 }).returning();
    await (await import("@/lib/gtm/data")).setGtmScenarios(s.id, [ID]);
    gtm = await import("@/app/gra/gtm-actions");
    registry = await import("@/lib/gtm/scenarios/registry");
    const r = await (await import("@/app/gra/actions")).joinGame({ code: CODE, nickname: "Ola", emoji: "😎", teamId: t.id });
    expect(r.ok).toBe(true);
  });

  it("odrzuca starą wersję, zostawia nowszy szkic i nie liczy publikacji; po odświeżeniu działa", async () => {
    const s = registry.gtmScenario(ID)!;
    const meta = { name: "", description: "" };
    const old = await gtm.gtmOpen(CODE, ID);
    if (!old.ok) throw new Error(old.error);
    // Druga karta zapisuje nowszą pracę.
    expect((await gtm.gtmSave(CODE, ID, old.opened.revision, s.reference)).ok).toBe(true);
    expect((await gtm.gtmPublish(CODE, ID, s.start, meta, old.opened.revision)).ok).toBe(false);

    const fresh = await gtm.gtmOpen(CODE, ID);
    if (!fresh.ok) throw new Error(fresh.error);
    expect(fresh.opened.draft.utm).toEqual(s.reference.utm);
    expect(fresh.opened.publishes).toBe(0);
    const r = await gtm.gtmPublish(CODE, ID, fresh.opened.draft, meta, fresh.opened.revision);
    expect(r.ok && [r.grade.pct, r.publishes]).toEqual([100, 1]);
  });
});
