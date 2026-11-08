import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GameClient } from "@/components/game/GameClient";
import { JoinScreen } from "@/components/game/JoinForms";
import { CODE_RE } from "@/lib/game/clock";
import { clockOf, currentPlayer, sessionByCode, teamSizes, teamsOf } from "@/lib/game/data";

export default async function GraSession({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) notFound();
  const session = await sessionByCode(code);
  if (!session) notFound();
  const player = await currentPlayer(session.id);
  if (player) return <GameClient code={code} packId={session.game} lang={player.lang} />;

  const [teams, sizes] = await Promise.all([teamsOf(session.id), teamSizes(session.id)]);
  return (
    <div className="gra-shell gra-shell--entry">
      <JoinScreen
        packId={session.game}
        title={session.title}
        finished={clockOf(session).status === "finished"}
        code={code}
        teams={teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, size: sizes.get(t.id) ?? 0 }))}
        maxTeamSize={session.maxTeamSize}
      />
    </div>
  );
}
