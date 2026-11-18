import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CampaignReadonly } from "@/components/ads/panel/CampaignReadonly";
import { PageTitle } from "@/components/panel/ui";
import { requireOwner } from "@/lib/auth-guard";
import { campaignById, configOf, decisionsOf, parseCampaign } from "@/lib/ads/data";
import { applyAll } from "@/lib/ads/draft";
import { roundsFor, simulateFor } from "@/lib/ads/engine";
import { hashSeed } from "@/lib/ads/rng";
import { marketOf } from "@/lib/ads/market-events";
import { publicScenario } from "@/lib/ads/scenario-types";
import { scenarioFor } from "@/lib/ads/scenarios";
import { playersByIds, sessionById } from "@/lib/game/data";
import { contractById, scenarioOfCampaign } from "@/lib/agency/data";
import "@/app/gra/ads.css";

export const metadata = { title: "Kampania studenta · Study" };

/** Podgląd kampanii studenta (tylko do odczytu): ocena, opublikowana konfiguracja, wyniki i decyzje. */
export default async function CampaignView({ params }: { params: Promise<{ id: string; campaignId: string }> }) {
  await connection();
  await requireOwner();
  const p = await params;
  const row = await campaignById(Number(p.campaignId));
  if (!row || row.sessionId !== Number(p.id)) notFound();
  const session = await sessionById(row.sessionId);
  const [player] = await playersByIds([row.playerId]);
  // „Wojna agencji”: kampania należy do zlecenia drużyny (wariant i ziarno symulacji z drużyny, nie z gracza).
  const contract = row.contractId ? await contractById(row.contractId) : null;
  const owner = contract ? contract.teamId : row.playerId;
  const s = contract ? scenarioOfCampaign(row, contract) : scenarioFor(row.scenarioId, owner);
  if (!session || !s) notFound();
  const published = parseCampaign(row.published);
  const draft = parseCampaign(row.draft) ?? s.start;
  const seed = hashSeed(session.id, owner, s.id);
  let sim = null;
  let shown = published ?? draft;
  let decisions: Awaited<ReturnType<typeof decisionsOf>> = [];
  if (published && s.rounds) {
    const config = await configOf(session.id);
    const day = Math.min(s.rounds.lastDay, Math.max(s.rounds.firstDay, config.pacing === "lecturer" ? config.simDay : row.day));
    decisions = await decisionsOf(row.id);
    sim = roundsFor(s, published, decisions, day, seed).result;
    shown = applyAll(published, decisions, day + 1);
  } else if (published) {
    // „Wojna agencji”: wydarzenie rynkowe z chwili publikacji (Black Friday, kryzys) liczy się w wynikach.
    sim = simulateFor(s, published, seed, 7, [], marketOf(row.marketEvent ? [row.marketEvent] : []));
  }
  return (
    <>
      <PageTitle eyebrow={<Link href={`/panel/gra/${session.id}`}>← {session.title}</Link>} sub={`${s.title} · publikacje: ${row.publishes}${row.grade ? ` · ocena ${row.grade.pct}% (${row.grade.points} pkt)` : ""}`}>
        {player ? `${player.emoji} ${player.nickname}` : "Student"}
      </PageTitle>
      <CampaignReadonly campaign={shown} draftOnly={!published} sim={sim} grade={row.grade ?? null} scenario={publicScenario(s)} decisions={decisions} />
    </>
  );
}
