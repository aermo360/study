import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ContentReadonly } from "@/components/content/panel/ContentReadonly";
import { PageTitle } from "@/components/panel/ui";
import { docOf, versionsOf, workspaceById } from "@/lib/content/data";
import { contentScenario } from "@/lib/content/server";
import { playersByIds } from "@/lib/game/data";
import { requireOwnGame } from "@/lib/game/lecturer";
import "@/app/gra/gtm.css";
import "@/app/gra/content.css";

export const metadata = { title: "Praca studenta · Study" };

/** Praca studenta w SEO i treściach (tylko do odczytu): ocena i ostatnia oddana wersja (albo szkic). */
export default async function WorkspaceView({ params }: { params: Promise<{ id: string; workspaceId: string }> }) {
  await connection();
  const p = await params;
  const { session } = await requireOwnGame(Number(p.id));
  const row = await workspaceById(Number(p.workspaceId));
  if (!row || row.sessionId !== session.id) notFound();
  const s = contentScenario(row.scenarioId);
  if (!s) notFound();
  const [player] = await playersByIds([row.playerId]);
  const live = versionsOf(row).at(-1)?.doc ?? null;
  const doc = live ?? docOf(row.draft) ?? s.start;
  return (
    <>
      <PageTitle eyebrow={<Link href={`/panel/gra/${session.id}`}>← {session.title}</Link>} sub={`${s.title} · oddania: ${row.publishes}${row.grade ? ` · ocena ${row.grade.pct}% (${row.grade.points} pkt)` : ""}`}>
        {player ? `${player.emoji} ${player.nickname}` : "Student"}
      </PageTitle>
      <ContentReadonly kind={s.kind} sections={s.decide} pages={s.snippetPages} reference={s.reference} accepted={s.accepted} doc={doc} grade={row.grade ?? null} maxPoints={s.maxPoints} draftOnly={!live} fileBase={`/panel/gra/${session.id}/plik`} />
    </>
  );
}
