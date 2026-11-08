"use client";

import { useEffect, useState } from "react";
import { openTask, type AdventureState, type TaskState } from "@/app/gra/actions";
import { ACHIEVEMENTS } from "@/lib/game/adventure/achievements";
import type { QuestProgress } from "@/lib/game/adventure/quests";
import type { Feedback } from "@/lib/game/feedback";
import type { WorldId } from "@/lib/game/types";
import { useT } from "../lang-context";
import { usePack } from "../pack-context";
import { Rich } from "../Rich";
import { TaskPanel } from "../TaskRunner";

export type DialogChoice = { label: string; onPick: () => void; primary?: boolean };
export type Dialog = { speaker: string; emoji: string; role?: string; lines: string[]; choices?: DialogChoice[] };

/** Okno dialogu: portret, tekst pisany literka po literce, dalej Spacją/Enterem albo klikiem. */
export function DialogueBox({ dialog, onClose }: { dialog: Dialog; onClose: () => void }) {
  const t = useT();
  const [line, setLine] = useState(0);
  const [shown, setShown] = useState(0);
  const text = dialog.lines[line] ?? "";
  const typing = shown < text.length;
  const last = line >= dialog.lines.length - 1;

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setShown((n) => Math.min(text.length, n + 2)), 16);
    return () => clearTimeout(timer);
  }, [typing, shown, text.length]);

  const advance = () => {
    if (typing) return setShown(text.length);
    if (!last) {
      setLine((l) => l + 1);
      setShown(0);
    } else if (!dialog.choices?.length) onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, select")) return; // pisanie na czacie
      // Na linii z wyborami Enter/Spacja należą do przycisku z fokusem (np. „Przyjmuję questa”).
      if (last && !typing && dialog.choices?.length && (e.key === "Enter" || e.key === " ")) return;
      if (["Enter", " ", "e", "E"].includes(e.key)) {
        e.preventDefault();
        advance();
      }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="adv-dialog" role="dialog" aria-label={t("Rozmowa: {who}", { who: dialog.speaker })} onClick={advance}>
      <div className="adv-dialog__portrait" aria-hidden>
        {dialog.emoji}
      </div>
      <div className="adv-dialog__body">
        <p className="adv-dialog__speaker">
          {dialog.speaker}
          {dialog.role && <span className="gra-muted"> · {dialog.role}</span>}
        </p>
        <p className="adv-dialog__text">
          <Rich text={typing ? text.slice(0, shown) : text} />
        </p>
        {last && !typing && dialog.choices?.length ? (
          <div className="gra-row" onClick={(e) => e.stopPropagation()}>
            {dialog.choices.map((c) => (
              <button key={c.label} type="button" className={`gra-btn ${c.primary ? "gra-btn--primary" : ""}`} onClick={c.onPick} autoFocus={c.primary}>
                {c.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="adv-dialog__hint">{typing ? "…" : last ? t("▶ Zamknij (Spacja)") : t("▶ Dalej (Spacja)")}</p>
        )}
      </div>
    </div>
  );
}

export type Foe = { taskId: string; name: string; emoji: string; taunt: string; defeat: string };

/** Starcie: potwór, zaczepka, a w środku zwykłe zadanie (TaskPanel). */
export function Encounter({
  code,
  foe,
  onClose,
  onToast,
}: {
  code: string;
  foe: Foe;
  onClose: (result: Feedback | null) => void;
  onToast: (text: string) => void;
}) {
  const t = useT();
  const [state, setState] = useState<TaskState | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Feedback | null>(null);
  useEffect(() => {
    let live = true;
    void openTask(code, foe.taskId).then((r) => {
      if (!live) return;
      if (r.ok) setState(r.state);
      else setError(r.error);
    });
    return () => {
      live = false;
    };
  }, [code, foe.taskId]);

  return (
    <div className="gra-overlay adv-encounter-wrap">
      <div className="adv-encounter" role="dialog" aria-label={t("Starcie: {foe}", { foe: foe.name })}>
        <div className={`adv-encounter__foe ${result ? (result.correct ? "is-defeated" : "is-fled") : ""}`}>
          <span className="adv-encounter__emoji" aria-hidden>
            {foe.emoji}
          </span>
          <div>
            <p className="gra-eyebrow">{t("Dziki bug się pojawił!")}</p>
            <p className="gra-h2">{foe.name}</p>
            <p className="adv-encounter__taunt">
              „<Rich text={result ? (result.correct ? foe.defeat : t("Hehe. Skill issue. Jeszcze się zobaczymy…")) : foe.taunt}/>”
            </p>
          </div>
          {!result && (
            <button type="button" className="gra-btn gra-btn--ghost gra-push" onClick={() => onClose(null)}>
              {t("🏃 Uciekam")}
            </button>
          )}
        </div>
        {error && (
          <div className="gra-card gra-center">
            <p>{t(error)}</p>
            <button type="button" className="gra-btn" onClick={() => onClose(null)}>
              {t("Wracam na mapę")}
            </button>
          </div>
        )}
        {!state && !error && <p className="gra-muted gra-center">{t("Bug się ładuje… (on też ma słaby internet)")}</p>}
        {state && <TaskPanel code={code} initial={state} onToast={onToast} onFinished={setResult} onNext={() => onClose(result)} />}
      </div>
    </div>
  );
}

export function QuestLog({ progress, achievements, onClose }: { progress: QuestProgress[]; achievements: string[]; onClose: () => void }) {
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, select")) return; // pisanie na czacie
      if (e.key === "Escape" || e.key === "q" || e.key === "Q") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="gra-overlay" onClick={onClose}>
      <div className="gra-card adv-log" onClick={(e) => e.stopPropagation()}>
        <div className="gra-row">
          <h2 className="gra-h2">{t("📜 Dziennik questów")}</h2>
          <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm gra-push" onClick={onClose}>
            {t("Zamknij (Q)")}
          </button>
        </div>
        <ul className="adv-log__list">
          {progress.map(({ quest, done, total, complete, started }) => (
            <li key={quest.id} className={complete ? "is-done" : started ? "" : "is-new"}>
              <span className="adv-log__title">
                {complete ? "✅" : started ? "⚔️" : "❗"} {quest.title}
              </span>
              <span className="gra-muted gra-small">
                {started ? t("{done}/{total} bugów", { done, total }) : t("Pogadaj z NPC, żeby przyjąć")}
                {complete && ` · ${t("nagroda: {hat} {title}", { hat: quest.reward.hat, title: quest.reward.title })}`}
              </span>
              <span className="gra-bar">
                <span style={{ width: `${(done / total) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
        <h3 className="gra-h3">{t("🏆 Osiągnięcia")}</h3>
        <ul className="adv-ach">
          {Object.entries(ACHIEVEMENTS).map(([k, a]) => (
            <li key={k} className={achievements.includes(k) ? "is-on" : ""} title={t(a.text)}>
              <span>{achievements.includes(k) ? a.emoji : "🔒"}</span> {t(a.title)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function WorldMapModal({ adv, current, onTravel, onList, onClose }: { adv: AdventureState; current: WorldId; onTravel: (w: WorldId) => void; onList: (w: WorldId) => void; onClose: () => void }) {
  const { worlds: WORLDS, regions: REGIONS } = usePack();
  const t = useT();
  return (
    <div className="gra-overlay" onClick={onClose}>
      <div className="gra-card adv-log" onClick={(e) => e.stopPropagation()}>
        <div className="gra-row">
          <h2 className="gra-h2">{t("🗺️ Mapa świata")}</h2>
          <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm gra-push" onClick={onClose}>
            {t("Zamknij (M)")}
          </button>
        </div>
        <ul className="adv-log__list">
          {WORLDS.map((w) => {
            const p = adv.worlds.find((x) => x.world === w.id);
            const built = !!REGIONS[w.id];
            return (
              <li key={w.id} className={p?.complete ? "is-done" : ""}>
                <span className="adv-log__title">
                  {p?.unlocked ? w.emoji : "🔒"} {REGIONS[w.id]?.name ?? w.name} {w.id === current && <span className="gra-badge">{t("jesteś tu")}</span>}
                  {REGIONS[w.id] && <span className="gra-muted gra-small"> · {t("świat: {world}", { world: w.name })}</span>}
                </span>
                <span className="gra-muted gra-small">
                  {p ? t("{done}/{total} pokonanych", { done: p.done, total: p.total }) : ""} {p && !p.unlocked && t("· brama otworzy się przy 67% poprzedniego")}
                </span>
                {p?.unlocked && w.id !== current && (
                  <span className="gra-row">
                    {built ? (
                      <button type="button" className="gra-btn gra-btn--sm gra-btn--primary" onClick={() => onTravel(w.id)}>
                        {t("Teleport 🌀")}
                      </button>
                    ) : (
                      <button type="button" className="gra-btn gra-btn--sm" onClick={() => onList(w.id)}>
                        {t("🚧 W budowie: zagraj w trybie listy")}
                      </button>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
