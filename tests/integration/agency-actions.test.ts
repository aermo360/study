/**
 * „Wojna agencji” przez prawdziwe akcje gracza: równoczesne zakupy, porzucenie i publikacja, podział budżetu,
 * usługi bez efektu, notatki w języku czytającego, drużyny bez graczy i premia w finale. Uruchamiane przez npm run test:db.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Campaign } from "@/lib/ads/model";

const url = process.env.TEST_DATABASE_URL;
const als = new AsyncLocalStorage<string>();

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: als.getStore() }), set: () => {} }), headers: async () => new Headers() }));

describe.skipIf(!url)("Wojna agencji przez akcje (Postgres)", () => {
  let act: typeof import("@/app/gra/agency-actions");
  let data: typeof import("@/lib/agency/data");
  let ranking: typeof import("@/lib/agency/ranking");
  let schema: typeof import("@/db/schema");
  let db: typeof import("@/lib/db").db;
  let scenarioFor: typeof import("@/lib/ads/scenarios").scenarioFor;
  const CODE = "AGEN";
  /** Id graczy rosną także między testami: limity prób w pamięci liczą się na gracza. */
  let seq = 0;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    await (await import("@/lib/migrate")).runMigrations(url!);
    ({ db } = await import("@/lib/db"));
    schema = await import("@/db/schema");
    act = await import("@/app/gra/agency-actions");
    data = await import("@/lib/agency/data");
    ranking = await import("@/lib/agency/ranking");
    ({ scenarioFor } = await import("@/lib/ads/scenarios"));
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE game_sessions CASCADE`);
  });

  /** Trwająca gra: `teams` agencji po `per` osób. `as(akcja)` wykonuje ją jako ten gracz. */
  async function game(teams: number, per: number) {
    const now = Date.now();
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: CODE, title: "Test", game: "agencje", teamMode: "open", status: "running", durationMin: 70, startedAt: new Date(now), endsAt: new Date(now + 70 * 60_000) }).returning();
    const ts = await db.insert(schema.gameTeams).values(Array.from({ length: teams }, (_, i) => ({ sessionId: s.id, name: `A${i}`, emoji: "🦊", position: i, selfMade: true }))).returning();
    const players = [];
    for (const t of ts)
      for (let i = 0; i < per; i++) {
        const token = `tokentokentokentoken${++seq}`;
        const [p] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: t.id, nickname: `P${seq}`, emoji: "😎", tokenHash: createHash("sha256").update(token).digest("hex"), pinHash: "p" }).returning();
        players.push({ ...p, as: <T>(f: () => Promise<T>) => als.run(`${p.id}.${token}`, f) });
      }
    return { s, ts, players };
  }
  type Player = Awaited<ReturnType<typeof game>>["players"][number];

  async function take(p: Player, clientId: string): Promise<{ contractId: number; campaignId: number }> {
    const r = await p.as(() => act.takeClient(CODE, clientId));
    if (!r.ok) throw new Error(r.error);
    return { contractId: r.contractId, campaignId: r.campaignId ?? 0 };
  }
  const reference = (scenarioId: string, p: Player): Campaign => scenarioFor(scenarioId, p.teamId)!.reference;
  const publish = (p: Player, campaignId: number, c: Campaign) => p.as(() => act.agencyPublish(CODE, String(campaignId), c));
  const cashOf = async (sessionId: number, teamId: number) => (await ranking.rankingOf(sessionId)).standings.find((t) => t.id === teamId)!.cash;
  const spentOf = async (sessionId: number) => (await data.purchasesOf(sessionId)).map((x) => x.kind);

  it("usługi: czterech naraz przy gotówce na jedną nie zejdzie poniżej zera", async () => {
    const { s, ts, players } = await game(1, 4);
    const [p] = players;
    const contracts: number[] = [];
    for (const id of ["pazurek", "knot", "smocza-kosc", "ziarno"]) {
      const { contractId } = await take(p, id);
      await data.updateContract(contractId, { status: "published", pct: 10, earned: 100 });
      contracts.push(contractId);
    }
    const r = await Promise.all(players.map((x, i) => x.as(() => act.buyService(CODE, contracts[i], "retry"))));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await cashOf(s.id, ts[0].id)).toBe(50);
  });

  it("usługi: to samo kupione przez dwie osoby naraz kosztuje raz", async () => {
    const { s, players } = await game(1, 2);
    const { contractId } = await take(players[0], "pazurek");
    await data.updateContract(contractId, { status: "published", pct: 90, earned: 5000 });
    for (const kind of ["retry", "research", "strategist"]) await Promise.all(players.map((x) => x.as(() => act.buyService(CODE, contractId, kind))));
    expect((await spentOf(s.id)).sort()).toEqual(["research", "retry", "strategist"]);
  });

  it("usługi bez efektu nic nie kosztują: badanie w Google i strateg przy dobrej wersji", async () => {
    const { s, players } = await game(1, 1);
    const [p] = players;
    const { contractId, campaignId } = await take(p, "lekki-karton");
    await publish(p, campaignId, reference("google-brief-karton", p));
    for (const kind of ["research", "strategist"]) expect(await p.as(() => act.buyService(CODE, contractId, kind))).toMatchObject({ ok: true, free: true });
    expect(await spentOf(s.id)).toEqual([]);
  });

  it("strateg w „napraw konto” wskazuje jeden błąd, a nie ogólną ocenę", async () => {
    const { players } = await game(1, 1);
    const [p] = players;
    await data.updateContract((await take(p, "pazurek")).contractId, { status: "published", pct: 90, earned: 5000 });
    const { contractId } = await take(p, "bukiecik");
    const r = await p.as(() => act.buyService(CODE, contractId, "strategist"));
    expect(r.ok && r.note).toMatch(/^Strateg: „/);
    expect(r.ok && r.note).not.toContain("Jakość całej kampanii");
  });

  it("druga szansa kupiona przed startem czeka na poprawkę", async () => {
    const { players } = await game(1, 1);
    const [p] = players;
    await data.updateContract((await take(p, "knot")).contractId, { status: "published", pct: 90, earned: 5000 });
    const { contractId, campaignId } = await take(p, "pazurek");
    await p.as(() => act.buyService(CODE, contractId, "retry"));
    const ref = reference("meta-brief-pazurek", p);
    await publish(p, campaignId, ref);
    const first = (await data.contractById(contractId))!;
    expect(first.retryReady).toBe(true);
    await publish(p, campaignId, ref);
    const second = (await data.contractById(contractId))!;
    expect(second).toMatchObject({ retryReady: false, earned: first.earned });
    await publish(p, campaignId, ref);
    expect((await data.contractById(contractId))!.earned).toBeLessThan(first.earned);
  });

  it("notatka z usługi: każdy czyta w swoim języku, stary zapis tekstem zostaje", async () => {
    const { s, ts, players } = await game(1, 3);
    const langs = ["uk", "pl", "ru"] as const;
    for (const [i, p] of players.entries()) await db.update(schema.gamePlayers).set({ lang: langs[i] }).where(eq(schema.gamePlayers.id, p.id));
    const { contractId } = await take(players[0], "pazurek");
    await data.updateContract(contractId, { status: "published", pct: 90, earned: 5000 });
    await players[0].as(() => act.buyService(CODE, contractId, "strategist"));
    await db.insert(schema.agencyPurchases).values({ sessionId: s.id, teamId: ts[0].id, contractId, kind: "research", cost: 150, note: "Badanie rynku: stary zapis" });
    const notes = [];
    for (const p of players) {
      const r = await p.as(() => act.agencyHome(CODE));
      notes.push(r.ok ? r.home.contracts[0].notes.map((n) => n.note) : []);
    }
    expect(notes[0][0]).toMatch(/^Стратег: /);
    expect(notes[1][0]).toMatch(/^Strateg: „/);
    expect(notes[2][0]).toMatch(/^Стратег: /);
    expect(notes[0][0]).not.toBe(notes[2][0]);
    expect(notes.map((n) => n[1])).toEqual(Array(3).fill("Badanie rynku: stary zapis"));
  });

  it("porzucenie i publikacja naraz: wygrywa jedno, zlecenie nie znika po udanej publikacji", async () => {
    const outcomes = new Set<string>();
    for (let i = 0; i < 60; i++) {
      await db.execute(sql`TRUNCATE game_sessions CASCADE`);
      const { players } = await game(1, 2);
      const { contractId, campaignId } = await take(players[0], "pazurek");
      const [pub, drop] = await Promise.all([
        publish(players[0], campaignId, reference("meta-brief-pazurek", players[0])),
        players[1].as(async () => {
          await new Promise((r) => setTimeout(r, (i % 12) + Math.random()));
          return act.dropContract(CODE, contractId);
        }),
      ]);
      outcomes.add(`${pub.ok}/${drop.ok}/${(await data.contractById(contractId))!.status}`);
    }
    for (const o of outcomes) expect(["true/false/published", "false/true/dropped"]).toContain(o);
  });

  it("finał: podział zatwierdza się raz, także przy dwóch kliknięciach naraz", async () => {
    const { s, players } = await game(1, 2);
    await data.updateState(s.id, { forcedRound: 4 });
    const { contractId } = await take(players[0], "zamknieci");
    const splits = [{ meta: 60, tiktok: 15, google: 25 }, { meta: 20, tiktok: 60, google: 20 }];
    const r = await Promise.all(players.map((p, i) => p.as(() => act.setSplit(CODE, contractId, splits[i]))));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    const won = r.findIndex((x) => x.ok);
    expect((await data.contractById(contractId))!.split!.meta).toBeCloseTo(splits[won].meta / 100);
    expect(await data.campaignsOfContract(contractId)).toHaveLength(3);
  });

  it("finał: do premii „klient poleca” brakujące kampanie liczą się jako 0%", async () => {
    const { s, ts, players } = await game(2, 1);
    await data.updateState(s.id, { forcedRound: 4 });
    for (const [i, p] of players.entries()) {
      const { contractId } = await take(p, "zamknieci");
      await p.as(() => act.setSplit(CODE, contractId, { meta: 60, tiktok: 15, google: 25 }));
      const contract = (await data.contractById(contractId))!;
      for (const c of await data.campaignsOfContract(contractId)) {
        if (i === 0 && c.platform !== "google") continue;
        await p.as(() => act.claimHelm(CODE, c.id));
        const ref = structuredClone(data.scenarioOfCampaign(c, contract)!.reference);
        if (c.platform !== "google") for (const a of ref.adSets[0].ads) a.urlParams = "";
        await publish(p, c.id, ref);
      }
    }
    const rank = await ranking.rankingOf(s.id);
    const pct = (team: number) => rank.contracts.find((c) => c.teamId === team)!.pct!;
    expect(pct(ts[0].id)).toBeGreaterThan(pct(ts[1].id));
    expect([...rank.bonuses.keys()]).toEqual([`${ts[1].id}:zamknieci`]);
    // Premia jest osobno przy zleceniu, a z przychodem ze zleceń daje gotówkę z rankingu.
    const h = await players[1].as(() => act.agencyHome(CODE));
    const k = h.ok ? h.home.contracts[0] : null;
    expect(k!.bonus).toBe(600);
    expect(k!.earned + k!.bonus).toBe(await cashOf(s.id, ts[1].id));
  });

  it("agencja bez graczy zwalnia miejsce u klienta i nie zabiera premii", async () => {
    const { s, ts, players } = await game(3, 1);
    for (const p of players.slice(0, 2)) await take(p, "pazurek");
    expect(await players[2].as(() => act.takeClient(CODE, "pazurek"))).toMatchObject({ ok: false });
    await db.update(schema.gamePlayers).set({ teamId: ts[1].id }).where(eq(schema.gamePlayers.id, players[0].id));
    const h = await players[2].as(() => act.agencyHome(CODE));
    const pin = h.ok ? h.home.clients.find((c) => c.id === "pazurek")! : null;
    expect(pin).toMatchObject({ problem: null });
    expect(pin!.takers.map((t) => t.teamId)).toEqual([ts[1].id]);
    await take(players[2], "pazurek");
    expect((await ranking.rankingOf(s.id)).contracts.map((c) => c.teamId).sort()).toEqual([ts[1].id, ts[2].id].sort());
  });
});
