/**
 * „Wojna agencji” na prawdziwej bazie: przetarg (2 agencje na klienta) przy równoczesnym klikaniu, limity zleceń,
 * stery (zapis tylko trzymającego, przejęcie po wygaśnięciu), finał bez kampanii do zatwierdzenia podziału.
 * Uruchamiane przez npm run test:db.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Wojna agencji (Postgres)", () => {
  let dbMod: typeof import("@/lib/db");
  let schema: typeof import("@/db/schema");
  let agency: typeof import("@/lib/agency/data");
  let clients: typeof import("@/lib/agency/clients");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { runMigrations } = await import("@/lib/migrate");
    await runMigrations(url!);
    [dbMod, schema, agency, clients] = await Promise.all([import("@/lib/db"), import("@/db/schema"), import("@/lib/agency/data"), import("@/lib/agency/clients")]);
  });

  beforeEach(async () => {
    const { sql } = await import("drizzle-orm");
    await dbMod.db.execute(sql`TRUNCATE game_sessions RESTART IDENTITY CASCADE`);
  });

  /** Sesja z trzema agencjami po jednym graczu. */
  async function setup() {
    const { db } = dbMod;
    const [s] = await db.insert(schema.gameSessions).values({ ownerId: 1, code: "AGEN", title: "Test", game: "agencje", teamMode: "open" }).returning();
    const teams = await db.insert(schema.gameTeams).values([0, 1, 2].map((i) => ({ sessionId: s.id, name: `A${i}`, emoji: "🦊", position: i, selfMade: true }))).returning();
    const players = await db.insert(schema.gamePlayers).values(teams.map((t, i) => ({ sessionId: s.id, teamId: t.id, nickname: `P${i}`, emoji: "😎", tokenHash: `t${i}`, pinHash: `p${i}` }))).returning();
    return { s, teams, players };
  }

  it("przetarg: z trzech agencji klikających naraz klienta dostają dwie", async () => {
    const { s, teams, players } = await setup();
    const client = clients.clientById("pazurek")!;
    const results = await Promise.all(teams.map((t, i) => agency.takeContract(s.id, t.id, players[i].id, client, 1)));
    expect(results.filter((r) => "contract" in r)).toHaveLength(2);
    expect(results.filter((r) => "error" in r).map((r) => ("error" in r ? r.error : ""))).toEqual(["Klient ma już komplet agencji (2). Szukajcie innego."]);
    const campaigns = await agency.campaignsOfSession(s.id);
    expect(campaigns).toHaveLength(2);
    expect(campaigns.every((c) => c.holderPlayerId !== null)).toBe(true);
  });

  it("zmiana drużyny: ta sama osoba bierze tego samego klienta w nowej agencji i dostaje kampanię", async () => {
    const { s, teams, players } = await setup();
    const { eq } = await import("drizzle-orm");
    const client = clients.clientById("pazurek")!;
    await agency.takeContract(s.id, teams[0].id, players[0].id, client, 1);
    await dbMod.db.update(schema.gamePlayers).set({ teamId: teams[1].id }).where(eq(schema.gamePlayers.id, players[0].id));
    const r = await agency.takeContract(s.id, teams[1].id, players[0].id, client, 1);
    if (!("contract" in r)) throw new Error(r.error);
    expect(await agency.campaignsOfContract(r.contract.id)).toHaveLength(client.scenarios.length);
  });

  it("limit z ustawień gry: po podniesieniu do 3 klienta dostają wszystkie trzy agencje", async () => {
    const { s, teams, players } = await setup();
    await agency.updateState(s.id, { maxPerClient: 3 });
    const client = clients.clientById("pazurek")!;
    const results = await Promise.all(teams.map((t, i) => agency.takeContract(s.id, t.id, players[i].id, client, 1)));
    expect(results.every((r) => "contract" in r)).toBe(true);
  });

  it("stery: zapisuje tylko trzymający; po minucie bez sygnału przejmuje kolega", async () => {
    const { s, teams, players } = await setup();
    const { db } = dbMod;
    const [mate] = await db.insert(schema.gamePlayers).values({ sessionId: s.id, teamId: teams[0].id, nickname: "Kolega", emoji: "🤓", tokenHash: "x", pinHash: "y" }).returning();
    const r = await agency.takeContract(s.id, teams[0].id, players[0].id, clients.clientById("knot")!, 1);
    expect("contract" in r).toBe(true);
    const [c] = await agency.campaignsOfSession(s.id);
    const draft = c.draft;
    expect(await agency.claimHelm(c.id, mate.id)).toBe(false);
    expect(await agency.saveDraft(c.id, mate.id, c.revision, draft)).toBeNull();
    expect(await agency.saveDraft(c.id, players[0].id, c.revision, draft)).toBe(c.revision + 1);
    // Trzymający odszedł: sygnał sprzed 2 minut.
    const { eq } = await import("drizzle-orm");
    await db.update(schema.adCampaigns).set({ holderSeenAt: new Date(Date.now() - 120_000) }).where(eq(schema.adCampaigns.id, c.id));
    expect(await agency.claimHelm(c.id, mate.id)).toBe(true);
    expect(await agency.saveDraft(c.id, players[0].id, c.revision + 1, draft)).toBeNull();
  });

  it("limit dwóch otwartych zleceń; porzucone zwalnia miejsce", async () => {
    const { s, teams, players } = await setup();
    const take = (id: string) => agency.takeContract(s.id, teams[0].id, players[0].id, clients.clientById(id)!, 1);
    expect("contract" in (await take("pazurek"))).toBe(true);
    const second = await take("knot");
    expect("contract" in second).toBe(true);
    expect(await take("lekki-karton")).toEqual({ error: "Macie już komplet otwartych zleceń (2). Opublikujcie albo porzućcie jedno." });
    if ("contract" in second) await agency.setContractStatus(second.contract.id, "dropped");
    expect("contract" in (await take("lekki-karton"))).toBe(true);
  });

  it("finał: zlecenie bez kampanii, trzy kampanie z kwotami po zatwierdzeniu podziału", async () => {
    const { s, teams, players } = await setup();
    const r = await agency.takeContract(s.id, teams[0].id, players[0].id, clients.clientById("zamknieci")!, 4);
    if (!("contract" in r)) throw new Error(r.error);
    expect(await agency.campaignsOfContract(r.contract.id)).toHaveLength(0);
    const split = { meta: 0.6, tiktok: 0.15, google: 0.25 };
    await agency.updateContract(r.contract.id, { split });
    await agency.createBossCampaigns({ ...r.contract, split }, players[0].id);
    const camps = await agency.campaignsOfContract(r.contract.id);
    expect(camps.map((c) => c.platform).sort()).toEqual(["google", "meta", "tiktok"]);
    const tiktok = camps.find((c) => c.platform === "tiktok")!;
    expect(agency.scenarioOfCampaign(tiktok, { teamId: teams[0].id, split })!.brief.paragraphs.join(" ")).toContain("630,00 zł");
  });
});
