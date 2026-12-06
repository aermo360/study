"use client";

import { useState } from "react";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { Icon, InfoTip, Unavailable } from "../ui";

/** Krok „Choose an objective”: pięć celów jedną listą (od 09.2026 bez grup lejka), opis po prawej. */
export function RedditObjectivePage({ platform, current, change, onExit, onPick }: { platform: PlatformDef; current: string | null; change: boolean; onExit: () => void; onPick: (id: string) => void }) {
  const t = useTx();
  const [sel, setSel] = useState<string | null>(current);
  const [hover, setHover] = useState<string | null>(null);
  const shown = platform.objectives.find((o) => o.id === (hover ?? sel));
  return (
    <div className="rd-page rd-objective">
      <div className="rd-card rd-objective__card">
        <div className="rd-objective__list">
          <h2>
            {change ? "Change objective" : "Choose an objective"}
            <InfoTip>{t("Cel kampanii mówi systemowi, kogo szukać i za co płacisz. Na Reddicie sprzedaż w sklepie to „Sales” z Reddit Pixel.")}</InfoTip>
          </h2>
          <div className="rd-objective__group" role="radiogroup" aria-label="Objective">
            {platform.objectives.map((o) => (
              <label key={o.id} className={`rd-objective__item${sel === o.id ? " is-on" : ""}`} onMouseEnter={() => setHover(o.id)} onMouseLeave={() => setHover(null)} onDoubleClick={() => onPick(o.id)}>
                <input type="radio" name="rd-objective" checked={sel === o.id} onChange={() => setSel(o.id)} onKeyDown={(e) => e.key === "Enter" && sel === o.id && onPick(o.id)} />
                <span>{o.label}</span>
                {current === o.id && <small className="ads-muted">{t("obecny cel")}</small>}
              </label>
            ))}
          </div>
          {!change && (
            <Unavailable className="rd-link" why={t("W zadaniu nie ma wcześniejszych kampanii do skopiowania: tworzysz nową od zera.")}>
              <Icon name="copy" size={14} /> Duplicate an existing campaign
            </Unavailable>
          )}
        </div>
        <div className="rd-objective__info">
          {shown ? (
            <>
              <h3>{shown.label}</h3>
              <p>{t(shown.help)}</p>
              <p className="ads-muted">{t("Dobre do:")}</p>
              <ul>
                {shown.goodFor.map((g) => (
                  <li key={g}>{t(g)}</li>
                ))}
              </ul>
              {change && <p className="ads-field__msg ads-field__msg--warn">{t("Zmiana celu przestawi cel optymalizacji w grupach reklam.")}</p>}
            </>
          ) : (
            <>
              <h3>{t("Wybierz cel, który pasuje do celu biznesowego klienta")}</h3>
              <p className="ads-muted">{t("Najedź na cel albo go zaznacz, żeby zobaczyć opis. Enter albo „{button}” przechodzi dalej.", { button: change ? "Change objective" : "Continue" })}</p>
            </>
          )}
        </div>
      </div>
      <footer className="rd-bar">
        <button type="button" className="rd-btn rd-btn--ghost" onClick={onExit}>
          Cancel
        </button>
        <span className="ads-toolbar__spacer" />
        {!sel && <span className="ads-muted">{t("Zaznacz cel, żeby przejść dalej.")}</span>}
        <button type="button" className="rd-btn rd-btn--primary" disabled={!sel} onClick={() => sel && onPick(sel)}>
          {change ? "Change objective" : "Continue"}
        </button>
      </footer>
    </div>
  );
}
