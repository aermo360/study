import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GameClient } from "@/components/game/GameClient";
import { JoinForm } from "@/components/game/JoinForms";
import { CODE_RE } from "@/lib/game/clock";
import { packMeta } from "@/lib/game/packs";
import { clockOf, currentPlayer, sessionByCode, teamSizes, teamsOf } from "@/lib/game/data";

export default async function GraSession({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) notFound();
  const session = await sessionByCode(code);
  if (!session) notFound();
  const player = await currentPlayer(session.id);
  if (player) return <GameClient code={code} packId={session.game} />;

  const pack = packMeta(session.game);
  const [teams, sizes] = await Promise.all([teamsOf(session.id), teamSizes(session.id)]);
  const finished = clockOf(session).status === "finished";
  return (
    <div className="gra-shell gra-shell--entry">
      <div className="gra-card gra-entry">
        <p className="gra-logo gra-logo--big">
          {pack.logo[0]}
          <code>{pack.logo[1]}</code>
        </p>
        <p className="gra-muted">{session.title}</p>
        {finished ? (
          <p>Ta gra już się skończyła.</p>
        ) : (
          <JoinForm
            code={code}
            teams={teams.map((t) => ({ id: t.id, name: t.name, emoji: t.emoji, size: sizes.get(t.id) ?? 0 }))}
            maxTeamSize={session.maxTeamSize}
          />
        )}
      </div>
    </div>
  );
}
