"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { joinGame, rejoinGame } from "@/app/gra/actions";
import { PLAYER_EMOJIS } from "@/lib/game/copy";
import { LangSwitch, useLang } from "./lang-context";
import { PackLogo, PackProvider } from "./pack-context";

export function CodeEntry() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <form
      className="gra-stack"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/gra/${code.trim().toUpperCase()}`);
      }}
    >
      <input
        className="gra-input gra-input--code"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, "").slice(0, 4).toUpperCase())}
        placeholder="ABCD"
        aria-label="Kod gry"
        autoFocus
        autoComplete="off"
      />
      <button type="submit" className="gra-btn gra-btn--primary" disabled={code.length !== 4}>
        Dalej →
      </button>
    </form>
  );
}

type TeamOption = { id: number; name: string; emoji: string; size: number };

/** Ekran dołączania do gry: logo, wybór języka (gdy gra ma przekład), formularz. */
export function JoinScreen({ packId, title, finished, code, teams, maxTeamSize }: { packId: string; title: string; finished: boolean; code: string; teams: TeamOption[]; maxTeamSize: number }) {
  return (
    <PackProvider packId={packId}>
      <div className="gra-card gra-entry">
        <LangSwitch className="gra-lang--corner" />
        <p className="gra-logo gra-logo--big">
          <PackLogo className="" />
        </p>
        <p className="gra-muted">{title}</p>
        {finished ? <FinishedNote /> : <JoinForm code={code} teams={teams} maxTeamSize={maxTeamSize} />}
      </div>
    </PackProvider>
  );
}

function FinishedNote() {
  return <p>Ta gra już się skończyła.</p>;
}

export function JoinForm({ code, teams, maxTeamSize }: { code: string; teams: TeamOption[]; maxTeamSize: number }) {
  const router = useRouter();
  const { lang } = useLang();
  const [mode, setMode] = useState<"join" | "rejoin">("join");
  const [nickname, setNickname] = useState("");
  const [emoji, setEmoji] = useState(PLAYER_EMOJIS[0]);
  const [teamId, setTeamId] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  if (mode === "rejoin")
    return (
      <form
        className="gra-stack"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await rejoinGame({ code, nickname, pin, lang });
            if (!r.ok) return setError(r.error);
            router.refresh();
          });
        }}
      >
        <label className="gra-field">
          Nick
          <input className="gra-input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} required />
        </label>
        <label className="gra-field">
          PIN
          <input className="gra-input gra-input--mono" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" required />
        </label>
        {error && <p className="gra-error">{error}</p>}
        <button type="submit" className="gra-btn gra-btn--primary" disabled={busy}>
          Wracam do gry
        </button>
        <button type="button" className="gra-link" onClick={() => setMode("join")}>
          ← Jestem tu pierwszy raz
        </button>
      </form>
    );

  return (
    <form
      className="gra-stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (teamId === null) return setError("Wybierz drużynę.");
        start(async () => {
          const r = await joinGame({ code, nickname, emoji, teamId, lang });
          if (!r.ok) return setError(r.error);
          // Akcja ustawia ciasteczko, więc Next od razu przerysowuje stronę jako grę: PIN pokaże GameClient.
          sessionStorage.setItem(`gra-pin-${code}`, r.pin);
        });
      }}
    >
      <label className="gra-field">
        Nick (widać go na rzutniku)
        <input className="gra-input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="np. Ola z trzeciego rzędu" required autoFocus />
      </label>
      <fieldset className="gra-field">
        <legend>Twoje emoji</legend>
        <div className="gra-emojis">
          {PLAYER_EMOJIS.map((e) => (
            <button key={e} type="button" className={`gra-emoji ${e === emoji ? "is-on" : ""}`} onClick={() => setEmoji(e)} aria-pressed={e === emoji}>
              {e}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="gra-field">
        <legend>Drużyna</legend>
        <div className="gra-teams">
          {teams.map((t) => {
            const full = t.size >= maxTeamSize;
            return (
              <button key={t.id} type="button" className={`gra-teampick ${teamId === t.id ? "is-on" : ""}`} disabled={full} onClick={() => setTeamId(t.id)} aria-pressed={teamId === t.id}>
                <span className="gra-teampick__emoji">{t.emoji}</span>
                <span>{t.name}</span>
                <span className="gra-small gra-muted">{full ? "komplet" : `${t.size}/${maxTeamSize}`}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      {error && <p className="gra-error">{error}</p>}
      <button type="submit" className="gra-btn gra-btn--primary" disabled={busy || nickname.trim().length < 2}>
        {busy ? "Dołączam…" : "Dołączam do bitwy ⚔️"}
      </button>
      <button type="button" className="gra-link" onClick={() => setMode("rejoin")}>
        Już grałem, mam PIN
      </button>
    </form>
  );
}
