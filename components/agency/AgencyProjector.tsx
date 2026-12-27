"use client";

import { useEffect, useState } from "react";
import type { ClientPin } from "@/app/gra/agency-actions";
import type { AgencyEvent } from "@/lib/agency/events";
import type { Award, Standing } from "@/lib/agency/rules";
import { formatClock } from "@/lib/game/clock";
import { CityMap } from "./CityMap";

type Screen = {
  title: string;
  code: string;
  status: "lobby" | "running" | "paused" | "finished";
  remainingS: number;
  round: { id: number; name: string; lead: string };
  event: AgencyEvent | null;
  clients: ClientPin[];
  standings: Standing[];
  lobby: { id: number; name: string; emoji: string; players: { nickname: string; emoji: string }[] }[] | null;
  feed: { id: number; message: string }[];
  awards: Award[] | null;
};

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

/** Rzutnik „Wojny agencji”: kod, runda i zegar, mapa z flagami agencji, wyścig gotówki, wydarzenie, feed; na koniec gala. */
export function AgencyProjector({ code, host }: { code: string; host: string }) {
  const [s, setS] = useState<Screen | null>(null);
  const [base, setBase] = useState({ at: 0, remaining: 0 });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const load = async () => {
      const r = await fetch(`/api/gra/${code}/agencje/ekran`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return;
      const data = (await r.json()) as Screen;
      setBase({ at: Date.now(), remaining: data.remainingS });
      setS(data);
    };
    const first = setTimeout(load, 0);
    const poll = setInterval(load, 2500);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [code]);

  if (!s) return <div className="agency-root agency-root--proj agency-center">Łączę…</div>;
  const left = s.status === "running" ? Math.max(0, base.remaining - Math.floor((now - base.at) / 1000)) : base.remaining;
  const max = Math.max(1, ...s.standings.map((t) => t.cash));

  return (
    <div className="agency-root agency-root--proj">
      <div className="agency-proj">
        <header className="agency-proj__head">
          <span className="agency-logo">
            Wojna <em>agencji</em>
          </span>
          <span className="agency-proj__code">
            {host}/gra · kod <strong>{s.code}</strong>
          </span>
          {s.status !== "lobby" && s.status !== "finished" && (
            <span className="agency-bar__round">
              Runda {s.round.id}/4 · {s.round.name}
            </span>
          )}
          {/* Gra nie kończy się sama: po czasie rund zostaje finał bez odliczania. */}
          <span className={`agency-clock${s.status === "running" && left > 0 && left < 300 ? " is-hot" : ""}`}>{s.status === "paused" ? "Pauza" : s.status === "running" && left === 0 ? "∞" : formatClock(left)}</span>
        </header>

        {s.status === "finished" ? (
          <Finale s={s} />
        ) : (
          <>
            <section className="agency-proj__map">
              {s.event && (
                <div className="agency-event">
                  <span className="agency-event__icon" aria-hidden="true">
                    {s.event.icon}
                  </span>
                  <span>
                    <strong>{s.event.title}.</strong> {s.event.text}
                  </span>
                </div>
              )}
              {s.status === "lobby" && <p className="agency-lead">Dołączcie kodem i załóżcie agencje. {s.round.lead}</p>}
              <CityMap clients={s.clients} big />
            </section>
            <aside className="agency-proj__side">
              {s.status === "lobby" && s.lobby ? (
                <section className="agency-card">
                  <h2>Agencje w mieście</h2>
                  <ul className="agency-race">
                    {s.lobby
                      .filter((t) => t.players.length > 0)
                      .map((t) => (
                        <li key={t.id}>
                          <span>{t.emoji}</span>
                          <span>
                            <strong>{t.name}</strong> <span className="agency-muted">{t.players.map((p) => `${p.emoji} ${p.nickname}`).join(" · ")}</span>
                          </span>
                        </li>
                      ))}
                  </ul>
                </section>
              ) : (
                <section className="agency-card">
                  <h2>Ranking agencji</h2>
                  <ol className="agency-race">
                    {s.standings.map((t) => (
                      <li key={t.id}>
                        <span>{t.emoji}</span>
                        <span className="agency-race__bar">
                          <span className="agency-race__fill" style={{ width: `${Math.max(2, (t.cash / max) * 100)}%` }} />
                          <span className="agency-race__label">
                            <span>
                              {t.rank}. {t.name} <span className="agency-rank__stars">{"★".repeat(Math.min(5, t.stars))}</span>
                            </span>
                            <span>{zl(t.cash)}</span>
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <section className="agency-card">
                <h2>Na żywo</h2>
                <ul className="agency-feed">
                  {s.feed.map((f) => (
                    <li key={f.id}>{f.message}</li>
                  ))}
                </ul>
              </section>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}

function Finale({ s }: { s: Screen }) {
  return (
    <section className="agency-gala" style={{ gridColumn: "1 / -1" }}>
      <h1>Gala agencji</h1>
      <ol className="agency-podium">
        {s.standings.slice(0, 3).map((t) => (
          <li key={t.id} className={`agency-podium__place agency-podium__place--${t.rank}`}>
            <span className="agency-podium__emoji">{t.emoji}</span>
            <strong>{t.name}</strong>
            <span>{zl(t.cash)}</span>
          </li>
        ))}
      </ol>
      {s.awards && (
        <div className="agency-awards">
          {s.awards.map((a) => {
            const teams = s.standings.filter((x) => a.teamIds.includes(x.id));
            return (
              <article key={a.title} className="agency-card">
                <h3>{a.title}</h3>
                {teams.map((t) => (
                  <p key={t.id}>
                    {t.emoji} <strong>{t.name}</strong>
                  </p>
                ))}
                <p className="agency-muted">{a.text}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
