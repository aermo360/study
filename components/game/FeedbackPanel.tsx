"use client";

import { useEffect, useState } from "react";
import { CARDS } from "@/lib/game/cards";
import type { Feedback, Reveal } from "@/lib/game/feedback";
import { GameFrame } from "./GameFrame";
import { useT } from "./lang-context";
import { CodeLine, Rich } from "./Rich";

function RevealBlock({ reveal }: { reveal: Reveal }) {
  const t = useT();
  switch (reveal.type) {
    case "choice":
      return (
        <p>
          {t("Poprawna odpowiedź:")} <Rich text={reveal.options[reveal.answer]} />
        </p>
      );
    case "duel":
      return (
        <p>
          {t("Wygrywa")} <code className="gra-inline">{reveal.answer.split("{")[0].trim()}</code>
        </p>
      );
    case "pairs":
      return (
        <ul className="gra-why">
          {reveal.pairs.map((p) => (
            <li key={p.left}>
              <Rich text={p.left} /> → {p.right}
            </li>
          ))}
        </ul>
      );
    case "lines":
      return (
        <ol className="gra-lines gra-lines--static">
          {reveal.lines.map((l, i) => (
            <li key={i}>
              <span className="gra-lines__no">{i + 1}</span>
              <CodeLine code={l} />
            </li>
          ))}
        </ol>
      );
    case "gaps":
      return (
        <ul className="gra-why">
          {reveal.gaps.map((g, i) => (
            <li key={i} className={g.ok ? "is-ok" : "is-bad"}>
              {t("Luka {n}:", { n: i + 1 })} <code className="gra-inline">{g.answer}</code>. <Rich text={g.why} />
            </li>
          ))}
        </ul>
      );
    case "bugs":
      return (
        <ul className="gra-why">
          {reveal.bugs.map((b) => (
            <li key={b.line}>
              {t("Linia {n}:", { n: b.line + 1 })} <Rich text={b.why} />
            </li>
          ))}
        </ul>
      );
    case "value":
      return (
        <p>
          {t("Odpowiedź:")} <code className="gra-inline">{reveal.value}</code>
        </p>
      );
    // Swipe, audyt, kod i selektor pokazują rozwiązanie w samym widoku zadania.
    default:
      return null;
  }
}

/** Informacja zwrotna: żart, punkty, dlaczego, wyjaśnienie, podgląd na żywo, slajd, dalej. */
export function FeedbackPanel({
  feedback,
  onNext,
  onAskTeam,
  onGiveUp,
  canGiveUp,
  isCode,
}: {
  feedback: Feedback;
  onNext: () => void;
  onAskTeam: () => void;
  onGiveUp: () => void;
  canGiveUp: boolean;
  isCode: boolean;
}) {
  const t = useT();
  const [canGo, setCanGo] = useState(false);
  useEffect(() => {
    if (!feedback.finished) return;
    const timer = setTimeout(() => setCanGo(true), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);

  if (!feedback.finished) {
    return (
      <div className="gra-feedback gra-feedback--retry" aria-live="polite">
        <p className="gra-feedback__line">{feedback.line}</p>
        {feedback.why.map((w, i) => (
          <p key={i}>
            <Rich text={w} />
          </p>
        ))}
        {!isCode && feedback.wrong && feedback.wrong.length > 0 && <p className="gra-hint">{t("Podpowiedź: na czerwono to, co jest jeszcze źle.")}</p>}
        <div className="gra-row">
          <button type="button" className="gra-btn" onClick={onAskTeam}>
            {t("🆘 Zapytaj drużynę")}
          </button>
          {canGiveUp && (
            <button type="button" className="gra-btn gra-btn--ghost" onClick={onGiveUp}>
              {isCode ? t("Pokaż rozwiązanie (0 pkt)") : t("Poddaję się, pokaż odpowiedź")}
            </button>
          )}
        </div>
      </div>
    );
  }

  const live = feedback.live;
  return (
    <div className={`gra-feedback ${feedback.correct ? "gra-feedback--ok" : "gra-feedback--bad"}`} aria-live="polite">
      {feedback.correct && <div className="gra-confetti" aria-hidden />}
      <div className="gra-feedback__top">
        <p className="gra-feedback__line">{feedback.line}</p>
        <p className="gra-feedback__points">{t("{points} pkt", { points: feedback.points > 0 ? `+${feedback.points}` : "0" })}</p>
      </div>
      {feedback.streakLine && <p className="gra-streak">{feedback.streakLine}</p>}
      {feedback.card && (
        <p className="gra-cardwin">
          {CARDS[feedback.card].emoji} {t("Drużyna dostaje kartę")} <strong>{t(CARDS[feedback.card].name)}</strong>! {t("Zobacz na dole ekranu.")}
        </p>
      )}
      {feedback.why.length > 0 && (
        <div className="gra-feedback__why">
          <p className="gra-eyebrow">{t("Dlaczego Twoja odpowiedź nie działa")}</p>
          {feedback.why.map((w, i) => (
            <p key={i}>
              <Rich text={w} />
            </p>
          ))}
        </div>
      )}
      {feedback.reveal && <RevealBlock reveal={feedback.reveal} />}
      {feedback.explain && (
        <div className="gra-feedback__explain">
          <p className="gra-eyebrow">{t("Dlaczego tak")}</p>
          <p>
            <Rich text={feedback.explain} />
          </p>
        </div>
      )}
      {live && (
        <div className="gra-live">
          <figure>
            <figcaption>
              ✅ <Rich text={live.goodLabel ?? t("Dobrze")} />
            </figcaption>
            <GameFrame snippet={live.good} width={520} height={160} title={t("Przykład dobrego kodu")} />
          </figure>
          {live.bad && (
            <figure>
              <figcaption>
                ❌ <Rich text={live.badLabel ?? t("Źle")} />
              </figcaption>
              <GameFrame snippet={live.bad} width={520} height={160} title={t("Przykład złego kodu")} />
            </figure>
          )}
        </div>
      )}
      <div className="gra-row gra-feedback__actions">
        {feedback.slide && (
          <a className="gra-link" href={`/s/${feedback.slide.deck}#${feedback.slide.index}`} target="_blank" rel="noreferrer">
            {t("📖 Tu było to na zajęciach")}
          </a>
        )}
        {feedback.rematchScheduled && <span className="gra-muted">{t("🔁 Za chwilę rewanż z tego tematu.")}</span>}
        <button type="button" className="gra-btn gra-btn--primary gra-push" onClick={onNext} disabled={!canGo} autoFocus={canGo}>
          {canGo ? t("Jasne, dalej →") : t("Czytaj…")}
        </button>
      </div>
    </div>
  );
}
