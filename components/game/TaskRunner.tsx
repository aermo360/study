"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { askTeam, giveUp, nextTask, skipTask, submitAnswer, takeHint, type TaskState } from "@/app/gra/actions";
import type { Feedback } from "@/lib/game/feedback";
import type { AnswerPayload } from "@/lib/game/judge";
import { SOLUTION_AFTER_FAILS } from "@/lib/game/scoring";
import { worldOf } from "@/lib/game/packs/types";
import type { WorldId } from "@/lib/game/types";
import { useT } from "./lang-context";
import { usePack } from "./pack-context";
import { ClozeView, ColorView, DuelView, HotspotView, MatchView, NumericView, OrderView, QuizView, RebusView, SpotView, SwipeView } from "./ClosedViews";
import { CodeView, SelectorView } from "./CodeViews";
import { FeedbackPanel } from "./FeedbackPanel";
import { GameFrame } from "./GameFrame";
import { CodeBlock, Rich } from "./Rich";

const typeLabels = (t: (pl: string) => string): Record<string, string> => ({
  quiz: t("Pytanie"),
  color: t("Zgadnij kolor"),
  duel: t("Wojna selektorów"),
  swipe: t("Fakt czy fejk"),
  match: t("Pary"),
  order: t("Ułóż kod"),
  cloze: t("Luka"),
  spot: t("Złap buga"),
  numeric: t("Kalkulator pudełka"),
  rebus: t("Emoji-rebus"),
  hotspot: t("Audyt"),
  selector: t("Snajper"),
  "code:fix": t("Napraw stronę"),
  "code:mimic": t("Odwzoruj"),
  "code:flex": t("Ustaw pudełka"),
  "code:responsive": t("Telefon"),
});

export function TaskRunner({ code, world, onExit, onToast }: { code: string; world: WorldId; onExit: () => void; onToast: (text: string) => void }) {
  const pack = usePack();
  const t = useT();
  const [state, setState] = useState<TaskState | null>(null);
  const [empty, setEmpty] = useState(false);
  const [error, setError] = useState("");
  const [, startBusy] = useTransition();
  const [round, setRound] = useState(0);

  const load = useCallback(() => {
    startBusy(async () => {
      const r = await nextTask(code, world);
      if (!r.ok) return setError(r.error);
      setError("");
      setState(r.state);
      setEmpty(!r.state);
      setRound((x) => x + 1);
    });
  }, [code, world]);

  useEffect(load, [load]);

  if (error)
    return (
      <div className="gra-card gra-center">
        <p>{t(error)}</p>
        <button type="button" className="gra-btn" onClick={onExit}>
          {t("← Mapa")}
        </button>
      </div>
    );
  if (empty) {
    const w = worldOf(pack, world)!;
    return (
      <div className="gra-card gra-center gra-stack">
        <div className="gra-rebus">{w.emoji}</div>
        <h2 className="gra-h2">{t("Świat „{world}” zaliczony!", { world: w.name })}</h2>
        <p className="gra-muted">{t("Wracaj na mapę po następny. Sprawdź też kolory pojęć: czerwone warto powtórzyć.")}</p>
        <button type="button" className="gra-btn gra-btn--primary" onClick={onExit}>
          {t("Mapa światów →")}
        </button>
      </div>
    );
  }
  if (!state) return <div className="gra-card gra-center gra-muted">{t("Ładuję zadanie…")}</div>;
  const skip = async () => {
    const r = await skipTask(code, state.task.id);
    if (!r.ok) return onToast(r.error);
    load();
  };
  return <TaskPanel key={round} code={code} initial={state} onNext={load} onToast={onToast} onExit={onExit} onSkip={skip} />;
}

/**
 * Jedno zadanie: treść, widok mechaniki, podpowiedzi i informacja zwrotna. Używane w trybie listy
 * (TaskRunner) i w starciu z potworem na mapie (adventure/Encounter).
 */
export function TaskPanel({
  code,
  initial,
  onNext,
  onToast,
  onExit,
  onSkip,
  onFinished,
  exitLabel,
}: {
  code: string;
  initial: TaskState;
  onNext: () => void;
  onToast: (text: string) => void;
  onExit?: () => void;
  onSkip?: () => void;
  onFinished?: (f: Feedback) => void;
  exitLabel?: string;
}) {
  const pack = usePack();
  const t = useT();
  const [state, setState] = useState<TaskState>(initial);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, startBusy] = useTransition();
  const { task } = state;
  const finish = (f: Feedback) => {
    setFeedback(f);
    if (f.finished) onFinished?.(f);
  };

  const submit = (p: AnswerPayload) =>
    startBusy(async () => {
      const r = await submitAnswer(code, task.id, p);
      if (!r.ok) return onToast(r.error);
      finish(r.feedback);
      if (!r.feedback.finished) {
        const attempts = r.feedback.attempts;
        setState((s) => ({ ...s, attempts, canGiveUp: task.isCode ? attempts >= SOLUTION_AFTER_FAILS : attempts >= 2 }));
      }
    });
  const hint = () =>
    startBusy(async () => {
      const r = await takeHint(code, task.id);
      if (!r.ok) return onToast(r.error);
      setState((s) => ({ ...s, hints: r.hints, hintsLeft: r.hintsLeft }));
    });
  const surrender = () =>
    startBusy(async () => {
      const r = await giveUp(code, task.id);
      if (!r.ok) return onToast(r.error);
      finish(r.feedback);
    });
  const help = () =>
    startBusy(async () => {
      const r = await askTeam(code, task.id);
      onToast(r.ok ? t("Drużyna dostała Twoje 🆘. Pogadajcie!") : r.error);
    });

  const props = { busy, feedback, onSubmit: submit };
  const view = (() => {
    switch (task.type) {
      case "quiz":
        return <QuizView task={task} {...props} />;
      case "color":
        return <ColorView task={task} {...props} />;
      case "duel":
        return <DuelView task={task} {...props} />;
      case "swipe":
        return <SwipeView task={task} {...props} />;
      case "match":
        return <MatchView task={task} {...props} />;
      case "order":
        return <OrderView task={task} {...props} />;
      case "cloze":
        return <ClozeView task={task} {...props} />;
      case "spot":
        return <SpotView task={task} {...props} />;
      case "numeric":
        return <NumericView task={task} {...props} />;
      case "rebus":
        return <RebusView task={task} {...props} />;
      case "hotspot":
        return <HotspotView task={task} {...props} />;
      case "code":
        return <CodeView task={task} {...props} />;
      case "selector":
        return <SelectorView task={task} {...props} />;
    }
  })();
  const typeKey = task.type === "code" ? `code:${task.variant}` : task.type;
  const label = pack.typeLabels?.[typeKey] ?? typeLabels(t)[typeKey];
  const finished = !!feedback?.finished;

  return (
    <div className="gra-task">
      <div className="gra-task__head">
        {onExit && (
          <button type="button" className="gra-link" onClick={onExit}>
            {exitLabel ?? t("← Mapa")}
          </button>
        )}
        <span className="gra-badge">{state.number}</span>
        <span className="gra-badge gra-badge--type">{label}</span>
        {state.isRematch && <span className="gra-badge gra-badge--rematch">{t("🔁 Rewanż · 50% pkt")}</span>}
        <span className="gra-badge gra-badge--diff">{"★".repeat(task.difficulty)}</span>
        {onSkip && !state.isRematch && !finished && (
          <button type="button" className="gra-link gra-push" onClick={onSkip} disabled={busy}>
            {t("Pomiń na później ⏭")}
          </button>
        )}
      </div>
      <h2 className="gra-prompt">
        <Rich text={task.prompt} />
      </h2>
      {task.preview && (
        <div className="gra-preview">
          <CodeBlock code={task.preview.html} />
          <GameFrame snippet={task.preview} width={560} height={200} title={t("Podgląd do pytania")} />
        </div>
      )}
      {view}
      {task.isCode && !finished && (
        <div className="gra-hints">
          {state.hints.map((h, i) => (
            <div key={i} className="gra-hintbox">
              <p className="gra-eyebrow">{t("Podpowiedź {n}", { n: i + 1 })}</p>
              {h.includes("\n") ? <CodeBlock code={h} lang={h.includes("{") ? "css" : "html"} /> : <p><Rich text={h} /></p>}
            </div>
          ))}
          <div className="gra-row">
            {state.hintsLeft > 0 && (
              <button type="button" className={`gra-btn gra-btn--ghost ${state.attempts >= 2 ? "gra-pulse" : ""}`} onClick={hint} disabled={busy}>
                {t("💡 Podpowiedź ({cost})", { cost: state.hintsLeft === 2 ? "−25%" : "−50%" })}
              </button>
            )}
            <button type="button" className="gra-btn gra-btn--ghost" onClick={help} disabled={busy}>
              {t("🆘 Zapytaj drużynę")}
            </button>
            {state.canGiveUp && (
              <button type="button" className="gra-btn gra-btn--ghost" onClick={surrender} disabled={busy}>
                {t("Pokaż rozwiązanie (0 pkt)")}
              </button>
            )}
          </div>
        </div>
      )}
      {feedback && !(task.isCode && !feedback.finished) && (
        <FeedbackPanel feedback={feedback} onNext={onNext} onAskTeam={help} onGiveUp={surrender} canGiveUp={state.canGiveUp} isCode={task.isCode} />
      )}
    </div>
  );
}
