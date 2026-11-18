/** Deterministyczne dane demo do lokalnego developmentu. NIE uruchamiać na produkcji. */
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { courses, groups, rates, sessions, topics } from "../db/schema";
import { planSeries } from "../lib/teaching";
import { warsawLocalToUtc } from "../lib/time";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !/127\.0\.0\.1|localhost/.test(url)) throw new Error("Seed tylko na lokalnej bazie");
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool });

  await pool.query("TRUNCATE sessions, groups, topics, courses, rates RESTART IDENTITY CASCADE");

  await db.insert(rates).values([
    { ownerId: 1, universityCode: "wsb", rateGrosze: 15000, validFrom: "2026-01-01" },
    { ownerId: 1, universityCode: "wsb", rateGrosze: 16000, validFrom: "2026-10-01" },
    { ownerId: 1, universityCode: "dsw", rateGrosze: 13000, validFrom: "2026-01-01" },
    { ownerId: 1, universityCode: "pwr", rateGrosze: 12000, validFrom: "2026-01-01" },
  ]);

  const [mkt, ux] = await db
    .insert(courses)
    .values([{ ownerId: 1, name: "Marketing internetowy" }, { ownerId: 1, name: "Projektowanie UX" }])
    .returning();

  const mktTopics = await db
    .insert(topics)
    .values(
      ["Wprowadzenie", "Persony i segmentacja", "SEO", "Kampanie płatne", "Analityka", "Projekt końcowy"].map(
        (title, i) => ({ courseId: mkt.id, title, position: i + 1, deckSlug: i === 0 ? "prezentacja-1" : null }),
      ),
    )
    .returning();
  await db
    .insert(topics)
    .values(["Badania użytkowników", "Architektura informacji", "Prototypowanie"].map((title, i) => ({ courseId: ux.id, title, position: i + 1 })));

  const [g1, g2, g3] = await db
    .insert(groups)
    .values([
      { ownerId: 1, name: "NZ-MRK-2", universityCode: "wsb", courseId: mkt.id, semester: "2026/27 Z", mode: "niestacjonarne", shareId: "demo-wsb-mrk2" },
      { ownerId: 1, name: "ST-MRK-1", universityCode: "dsw", courseId: mkt.id, semester: "2026/27 Z", mode: "stacjonarne", shareId: "demo-dsw-mrk1" },
      { ownerId: 1, name: "INF-UX-3", universityCode: "pwr", courseId: ux.id, semester: "2026/27 Z", mode: "stacjonarne", shareId: "demo-pwr-ux3" },
    ])
    .returning();

  const series = [
    { group: g1, first: "2026-09-05T08:00", every: 14, count: 6, hours: 4 },
    { group: g2, first: "2026-09-08T12:15", every: 7, count: 6, hours: 2 },
    { group: g3, first: "2026-09-09T10:00", every: 7, count: 3, hours: 2 },
  ];
  for (const s of series) {
    const topicPool = s.group.courseId === mkt.id ? mktTopics.map((t) => ({ id: String(t.id), courseId: String(t.courseId), order: t.position, title: t.title })) : [];
    const planned = planSeries(
      { groupId: String(s.group.id), firstStartsAt: warsawLocalToUtc(s.first), intervalDays: s.every, count: s.count, hours: s.hours },
      topicPool,
    );
    await db.insert(sessions).values(
      planned.map((p) => ({
        groupId: s.group.id,
        startsAt: p.startsAt,
        hours: p.hours,
        room: "A-101",
        topicId: p.topicId ? Number(p.topicId) : null,
        // Dwa pierwsze terminy każdej grupy już się odbyły.
        status: p.startsAt < warsawLocalToUtc("2026-09-12T00:00") && s.group !== g3 ? ("done" as const) : ("planned" as const),
      })),
    );
  }
  await pool.end();
  console.log("Seed gotowy.");
}

void main();
