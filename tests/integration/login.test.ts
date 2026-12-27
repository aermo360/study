/** Logowanie: obca osoba nie zablokuje go innym, a zmiana hasła wylogowuje pozostałe urządzenia. */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
let jar = new Map<string, string>();
let ip = "10.1.0.1";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "cf-connecting-ip": ip }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const EMAIL = "logowanie@x.pl";
const PASSWORD = "poprawne-haslo-1";

describe.skipIf(!url)("logowanie i sesje (Postgres)", () => {
  let login: (email: string, password: string) => Promise<string>;
  let guard: typeof import("@/lib/auth-guard");
  let konto: typeof import("@/app/panel/konto/actions");
  let userId = 0;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-1234";
    await (await import("@/lib/migrate")).runMigrations(url!);
    const actions = await import("@/app/login/actions");
    login = async (email, password) => {
      const f = new FormData();
      f.set("email", email);
      f.set("password", password);
      try {
        return (await actions.login({}, f)).error ?? "";
      } catch (e) {
        return (e as Error).message;
      }
    };
    guard = await import("@/lib/auth-guard");
    konto = await import("@/app/panel/konto/actions");
  });

  beforeEach(async () => {
    jar = new Map();
    const { db } = await import("@/lib/db");
    const { users } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const { createMember } = await import("@/lib/users");
    await db.delete(users).where(eq(users.email, EMAIL));
    userId = (await createMember(EMAIL, "L", PASSWORD))!.id;
  });

  it("50 złych prób z obcych adresów nie zamyka logowania, a jeden adres ma swój limit", async () => {
    for (let i = 0; i < 50; i++) {
      ip = `10.2.0.${i % 10}`;
      await login(`ktos${i}@x.pl`, "zle");
    }
    ip = "10.3.0.1";
    expect(await login(EMAIL, PASSWORD)).toBe("REDIRECT /panel");
    ip = "10.4.0.1";
    const tries: string[] = [];
    for (let i = 0; i < 9; i++) tries.push(await login("jeden@x.pl", "zle"));
    expect(tries[7]).toContain("Nieprawidłowy");
    expect(tries[8]).toContain("Za dużo prób");
  }, 60_000);

  it("zmiana hasła zostawia zalogowane to urządzenie, a wylogowuje inne", async () => {
    ip = "10.5.0.1";
    expect(await login(EMAIL, PASSWORD)).toBe("REDIRECT /panel");
    const phone = new Map(jar);
    expect((await guard.currentUser())?.id).toBe(userId);
    const f = new FormData();
    for (const [k, v] of [["current", PASSWORD], ["next", "nowe-haslo-123"], ["repeat", "nowe-haslo-123"]]) f.set(k, v);
    expect(await konto.changePassword({}, f)).toEqual({ ok: true });
    expect((await guard.currentUser())?.id).toBe(userId);
    jar = phone;
    expect(await guard.currentUser()).toBeNull();
  }, 60_000);
});
