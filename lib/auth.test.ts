import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { takeAttempt } from "./rate-limit";
import { SESSION_TTL_MS, createSessionToken, verifySessionToken } from "./session";

beforeAll(() => {
  process.env.SESSION_SECRET = "x".repeat(32);
});

describe("password", () => {
  it("verifies the right password and rejects others", async () => {
    const stored = await hashPassword("poprawne-haslo-123");
    expect(stored).not.toContain("$");
    expect(await verifyPassword("poprawne-haslo-123", stored)).toBe(true);
    expect(await verifyPassword("zle-haslo", stored)).toBe(false);
  });
  it("rejects when no hash is configured", async () => {
    expect(await verifyPassword("cokolwiek", undefined)).toBe(false);
    expect(await verifyPassword("cokolwiek", "garbage")).toBe(false);
  });
});

describe("session token", () => {
  it("accepts a fresh token and rejects expired or tampered ones", async () => {
    const now = Date.now();
    const token = await createSessionToken(7, now);
    expect(await verifySessionToken(token, now)).toBe(7);
    expect(await verifySessionToken(token, now + SESSION_TTL_MS + 1)).toBe(null);
    const [user, exp, sig] = token.split(".");
    expect(await verifySessionToken(`${user}.${Number(exp) + 1000}.${sig}`, now)).toBe(null);
    expect(await verifySessionToken(undefined, now)).toBe(null);
  });
  it("binds the token to the user (no swapping the user id)", async () => {
    const now = Date.now();
    const [, exp, sig] = (await createSessionToken(7, now)).split(".");
    expect(await verifySessionToken(`1.${exp}.${sig}`, now)).toBe(null);
    // Stary format sprzed kont (`<exp>.<sig>`) nie jest już przyjmowany.
    expect(await verifySessionToken(`${exp}.${sig}`, now)).toBe(null);
  });
  it("rejects tokens signed with another secret", async () => {
    const token = await createSessionToken(1);
    process.env.SESSION_SECRET = "y".repeat(32);
    expect(await verifySessionToken(token)).toBe(null);
    process.env.SESSION_SECRET = "x".repeat(32);
  });
});

describe("rate limit", () => {
  it("blocks after the limit within the window and resets after it", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(takeAttempt("k", 5, 1000, t)).toBe(true);
    expect(takeAttempt("k", 5, 1000, t + 10)).toBe(false);
    expect(takeAttempt("k", 5, 1000, t + 1000)).toBe(true);
  });
});

describe("clientKey", () => {
  it("prefers the real client IP from Cloudflare", async () => {
    const { clientKey } = await import("./rate-limit");
    expect(clientKey(new Headers({ "cf-connecting-ip": "1.2.3.4", "x-real-ip": "172.68.0.1" }))).toBe("1.2.3.4");
    expect(clientKey(new Headers({ "x-real-ip": "10.0.0.1" }))).toBe("10.0.0.1");
    expect(clientKey(new Headers())).toBe("unknown");
  });
});
