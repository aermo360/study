import { headers } from "next/headers";
import { connection } from "next/server";
import { AbProjector } from "@/components/abtest/panel/AbProjector";
import { AdsProjector } from "@/components/ads/panel/AdsProjector";
import { AgencyProjector } from "@/components/agency/AgencyProjector";
import { AutoProjector } from "@/components/auto/panel/AutoProjector";
import { ClarityProjector } from "@/components/clarity/panel/ClarityProjector";
import { ContentProjector } from "@/components/content/panel/ContentProjector";
import { GtmProjector } from "@/components/gtm/panel/GtmProjector";
import { ProjectorFrame } from "@/components/game/ProjectorFrame";
import { Projector } from "@/components/game/Projector";
import { requireOwnGame } from "@/lib/game/lecturer";
import { packMeta } from "@/lib/game/packs";
import "@/app/gra/gra.css";
import "@/app/gra/ads.css";
import "@/app/gra/agency.css";
import "@/app/gra/gtm.css";
import "@/app/gra/auto.css";
import "@/app/gra/content.css";
import "@/app/gra/abtest.css";
import "@/app/gra/clarity.css";

export const metadata = { title: "Rzutnik · Gra" };

export default async function ProjectorPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { session } = await requireOwnGame(Number((await params).id));
  const host = (await headers()).get("host") ?? "study.growthhacking.pl";
  if (packMeta(session.game).kind === "agency") return <AgencyProjector code={session.code} host={host} />;
  if (packMeta(session.game).kind === "gtm") return <ProjectorFrame everySec={15}><GtmProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  if (packMeta(session.game).kind === "auto") return <ProjectorFrame everySec={15}><AutoProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  if (packMeta(session.game).kind === "abtest") return <ProjectorFrame everySec={10}><AbProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  if (packMeta(session.game).kind === "clarity") return <ProjectorFrame everySec={10}><ClarityProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  if (packMeta(session.game).kind === "content") return <ProjectorFrame everySec={15}><ContentProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  if (packMeta(session.game).kind === "sim") return <ProjectorFrame everySec={15}><AdsProjector gameId={session.id} code={session.code} host={host} title={session.title} /></ProjectorFrame>;
  return <Projector code={session.code} host={host} packId={session.game} />;
}
