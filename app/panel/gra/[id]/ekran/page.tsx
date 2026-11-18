import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AdsProjector } from "@/components/ads/panel/AdsProjector";
import { AgencyProjector } from "@/components/agency/AgencyProjector";
import { Projector } from "@/components/game/Projector";
import { requireOwner } from "@/lib/auth-guard";
import { sessionById } from "@/lib/game/data";
import { packMeta } from "@/lib/game/packs";
import "@/app/gra/gra.css";
import "@/app/gra/ads.css";
import "@/app/gra/agency.css";

export const metadata = { title: "Rzutnik · Gra" };

export default async function ProjectorPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireOwner();
  const session = await sessionById(Number((await params).id));
  if (!session) notFound();
  const host = (await headers()).get("host") ?? "study.growthhacking.pl";
  if (packMeta(session.game).kind === "agency") return <AgencyProjector code={session.code} host={host} />;
  if (packMeta(session.game).kind === "sim") return <AdsProjector gameId={session.id} code={session.code} host={host} title={session.title} />;
  return <Projector code={session.code} host={host} packId={session.game} />;
}
