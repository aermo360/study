"use client";

import { useEffect, useState } from "react";
import { formatClock } from "@/lib/game/clock";
import { usePack, PackLogo, PackProvider } from "./pack-context";
import type { Award, PlayerStanding, TeamStanding } from "@/lib/game/standings";
import { secondsLeft, useNow } from "./hooks";
import { Rich } from "./Rich";

type Screen = {
  title: string;
  code: string;
  status: "lobby" | "running" | "paused" | "finished";
  remainingS: number;
  teams: TeamStanding[];
  players: PlayerStanding[];
  playerCount: number;
  lobby: { nickname: string; emoji: string; teamId: number }[];
  feed: { id: number; message: string }[];
  awards: Award[] | null;
  regions?: Record<number, number>;
};

/** Widok na rzutnik: kod do dołączenia, wyścig drużyn, top 10, feed, a na koniec podium i nagrody. */
export function Projector({ code, host, packId }: { code: string; host: string; packId: string }) {
  return (
    <PackProvider packId={packId} lang="pl">
      <ProjectorInner code={code} host={host} />
    </PackProvider>
  );
}

function ProjectorInner({ code, host }: { code: string; host: string }) {
  const pack = usePack();
  const [s, setS] = useState<Screen | null>(null);
  const [base, setBase] = useState({ at: 0, remaining: 0 });
  const now = useNow();

  useEffect(() => {
    const load = async () => {
      const r = await fetch(`/api/gra/${code}/ekran`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return;
      const data = (await r.json()) as Screen;
      setBase({ at: Date.now(), remaining: data.remainingS });
      setS(data);
    };
    const first = setTimeout(load, 0);
    const poll = setInterval(load, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
    };
  }, [code]);

  if (!s) return <div className="gra-root gra-projector gra-center">Łączę…</div>;
  const left = secondsLeft(s.status === "running", base, now);
  const max = Math.max(1, ...s.teams.map((t) => t.score));

  return (
    <div className="gra-root gra-projector">
      <header className="gra-projector__head">
        <PackLogo className="gra-logo gra-logo--big" />
        <span className="gra-projector__join">
          {host}/gra · kod <strong>{s.code}</strong>
        </span>
        <span className={`gra-projector__clock ${left < 300 && s.status === "running" ? "gra-hot" : ""}`}>
          {s.status === "paused" ? "⏸ " : ""}
          {formatClock(left)}
        </span>
      </header>

      {s.status === "lobby" && (
        <main className="gra-projector__lobby">
          <p className="gra-projector__bigcode">{s.code}</p>
          <p className="gra-h2">Wejdź na {host}/gra, wpisz kod, wybierz drużynę.</p>
          <div className="gra-projector__teams">
            {s.teams.map((t) => (
              <div key={t.id} className="gra-card">
                <p className="gra-h3">
                  {t.emoji} {t.name}
                </p>
                <ul className="gra-team-list">
                  {s.lobby
                    .filter((p) => p.teamId === t.id)
                    .map((p) => (
                      <li key={p.nickname}>
                        {p.emoji} {p.nickname}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </main>
      )}

      {(s.status === "running" || s.status === "paused") && s.regions && Object.keys(s.regions).length > 0 && (
        <p className="gra-projector__where">
          🗺️ Gdzie jest grupa:{" "}
          {pack.worlds.filter((w) => s.regions![w.id]).map((w) => (
            <span key={w.id} className="gra-badge">
              {w.emoji} {w.name}: {s.regions![w.id]}
            </span>
          ))}
        </p>
      )}
      {(s.status === "running" || s.status === "paused") && (
        <main className="gra-projector__grid">
          <section className="gra-card">
            <p className="gra-eyebrow">Wyścig drużyn · średnia na osobę + bonusy</p>
            <ol className="gra-race">
              {s.teams.map((t) => (
                <li key={t.id}>
                  <span className="gra-race__name">
                    {t.emoji} {t.name}
                    {t.firstIn.length > 0 && <span className="gra-badge">🥇 ×{t.firstIn.length}</span>}
                  </span>
                  <span className="gra-race__track">
                    <span className="gra-race__bar" style={{ width: `${Math.max(3, (t.score / max) * 100)}%` }} />
                  </span>
                  <span className="gra-race__score">{t.score}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="gra-card">
            <p className="gra-eyebrow">Top 10 z {s.playerCount}</p>
            <ol className="gra-ranking">
              {s.players.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.emoji} {p.nickname}
                  </span>
                  <strong>{p.points}</strong>
                </li>
              ))}
            </ol>
          </section>
          <section className="gra-card gra-projector__feed">
            <p className="gra-eyebrow">Na żywo</p>
            <ul>
              {s.feed.map((f) => (
                <li key={f.id}>
                  <Rich text={f.message} />
                </li>
              ))}
            </ul>
          </section>
        </main>
      )}

      {s.status === "finished" && (
        <main className="gra-projector__end">
          <div className="gra-podium">
            {[1, 0, 2].map((i) => {
              const t = s.teams[i];
              if (!t) return <div key={i} />;
              return (
                <div key={t.id} className={`gra-podium__step gra-podium__step--${i + 1}`}>
                  <span className="gra-podium__emoji">{t.emoji}</span>
                  <strong>{t.name}</strong>
                  <span className="num">{t.score} pkt</span>
                  <span className="gra-podium__place">{["🥇", "🥈", "🥉"][i]}</span>
                </div>
              );
            })}
          </div>
          <div className="gra-awards">
            {(s.awards ?? []).map((a) => (
              <div key={a.key} className="gra-card gra-award">
                <span className="gra-award__emoji">{a.emoji}</span>
                <p className="gra-eyebrow">{a.title}</p>
                <p className="gra-h3">{a.nickname}</p>
                <p className="gra-muted">
                  {a.value} {a.unit}
                </p>
              </div>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
