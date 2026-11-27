import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ContainerReadonly } from "@/components/gtm/panel/ContainerReadonly";
import { PageTitle } from "@/components/panel/ui";
import { playersByIds } from "@/lib/game/data";
import { requireOwnGame } from "@/lib/game/lecturer";
import { docOf, versionsOf, workspaceById } from "@/lib/gtm/data";
import { gtmScenario } from "@/lib/gtm/scenarios";
import "@/app/gra/gtm.css";

export const metadata = { title: "Kontener studenta · Study" };

/** Kontener studenta (tylko do odczytu): ocena i ostatnia opublikowana wersja (albo szkic). */
export default async function WorkspaceView({ params }: { params: Promise<{ id: string; workspaceId: string }> }) {
  await connection();
  const p = await params;
  const { session } = await requireOwnGame(Number(p.id));
  const row = await workspaceById(Number(p.workspaceId));
  if (!row || row.sessionId !== session.id) notFound();
  const s = gtmScenario(row.scenarioId);
  if (!s) notFound();
  const [player] = await playersByIds([row.playerId]);
  const live = versionsOf(row).at(-1)?.doc ?? null;
  const doc = live ?? docOf(row.draft) ?? s.start;
  return (
    <>
      <PageTitle eyebrow={<Link href={`/panel/gra/${session.id}`}>← {session.title}</Link>} sub={`${s.title} · publikacje: ${row.publishes}${row.grade ? ` · ocena ${row.grade.pct}% (${row.grade.points} pkt)` : ""}`}>
        {player ? `${player.emoji} ${player.nickname}` : "Student"}
      </PageTitle>
      <ContainerReadonly doc={doc} grade={row.grade ?? null} maxPoints={s.maxPoints} draftOnly={!live} />
    </>
  );
}
