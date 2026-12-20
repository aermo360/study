import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AbClient } from "@/components/abtest/AbClient";
import { AdsClient } from "@/components/ads/AdsClient";
import { AgencyClient } from "@/components/agency/AgencyClient";
import { AutoClient } from "@/components/auto/AutoClient";
import { ClarityClient } from "@/components/clarity/ClarityClient";
import { ContentClient } from "@/components/content/ContentClient";
import { GameClient } from "@/components/game/GameClient";
import { GtmClient } from "@/components/gtm/GtmClient";
import { JoinScreen } from "@/components/game/JoinForms";
import { CODE_RE } from "@/lib/game/clock";
import { clockOf, currentPlayer, sessionByCode, teamSizes, teamsOf } from "@/lib/game/data";
import { packMeta } from "@/lib/game/packs";
import { isLang } from "@/lib/game/i18n";
import { canCreateTeam } from "@/lib/game/teams";

/** Tytuł karty: nazwa gry tej sesji („Wojna agencji”, „Bitwa o TOP 1”…), a nie ogólny tytuł z układu. */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const code = (await params).code.toUpperCase();
  const session = CODE_RE.test(code) ? await sessionByCode(code) : null;
  return session ? { title: `${packMeta(session.game).name} · ${code}` } : {};
}

export default async function GraSession({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) notFound();
  const session = await sessionByCode(code);
  if (!session) notFound();
  const player = await currentPlayer(session.id);
  if (player) {
    // Symulator kampanii ma własnego klienta (menedżer reklam zamiast mapy i zadań).
    if (packMeta(session.game).kind === "sim") return <AdsClient code={code} />;
    if (packMeta(session.game).kind === "gtm") return <GtmClient code={code} lang={isLang(player.lang) ? player.lang : "pl"} />;
    if (packMeta(session.game).kind === "auto") return <AutoClient code={code} />;
    if (packMeta(session.game).kind === "abtest") return <AbClient code={code} />;
    if (packMeta(session.game).kind === "clarity") return <ClarityClient code={code} />;
    if (packMeta(session.game).kind === "content") return <ContentClient code={code} />;
    if (packMeta(session.game).kind === "agency") return <AgencyClient code={code} lang={isLang(player.lang) ? player.lang : "pl"} />;
    return <GameClient code={code} packId={session.game} lang={player.lang} />;
  }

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
        canCreate={canCreateTeam(session.teamMode, teams.length, session.maxTeams)}
      />
    </div>
  );
}
