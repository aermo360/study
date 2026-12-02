import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ScenarioReadonly } from "@/components/auto/panel/ScenarioReadonly";
import { PageTitle } from "@/components/panel/ui";
import { docOf, versionsOf, workspaceById } from "@/lib/auto/data";
import { autoScenario } from "@/lib/auto/scenarios";
import { playersByIds } from "@/lib/game/data";
import { requireOwnGame } from "@/lib/game/lecturer";
import "@/app/gra/gtm.css";
import "@/app/gra/auto.css";

export const metadata = { title: "Scenariusz studenta · Study" };

/** Scenariusz studenta (tylko do odczytu): ocena i ostatnia włączona wersja (albo szkic). */
export default async function WorkspaceView({ params }: { params: Promise<{ id: string; workspaceId: string }> }) {
  await connection();
  const p = await params;
  const { session } = await requireOwnGame(Number(p.id));
  const row = await workspaceById(Number(p.workspaceId));
  if (!row || row.sessionId !== session.id) notFound();
  const s = autoScenario(row.scenarioId);
  if (!s) notFound();
  const [player] = await playersByIds([row.playerId]);
  const live = versionsOf(row).at(-1)?.doc ?? null;
  const doc = live ?? docOf(row.draft) ?? s.start;
  return (
    <>
      <PageTitle eyebrow={<Link href={`/panel/gra/${session.id}`}>← {session.title}</Link>} sub={`${s.title} · włączenia: ${row.publishes}${row.grade ? ` · ocena ${row.grade.pct}% (${row.grade.points} pkt)` : ""}`}>
        {player ? `${player.emoji} ${player.nickname}` : "Student"}
      </PageTitle>
      <ScenarioReadonly doc={doc} grade={row.grade ?? null} maxPoints={s.maxPoints} draftOnly={!live} />
    </>
  );
}
