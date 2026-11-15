"use client";

import { useState } from "react";
import { REDDIT_OBJECTIVE_GROUPS } from "@/lib/ads/platforms/reddit";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { Icon, InfoTip, Unavailable } from "../ui";
import type { T } from "./labels";

/** Objaśnienie grupy celów (Awareness / Consideration / Conversion) w języku gracza. */
function groupHelp(t: T, group: string): string {
  switch (group) {
    case "Awareness":
      return t("Świadomość: żeby jak najwięcej osób zobaczyło markę. Płacisz za wyświetlenia.");
    case "Consideration":
      return t("Rozważanie: kliknięcia, obejrzenia filmu, instalacje. Płacisz zwykle za kliknięcie albo obejrzenie.");
    case "Conversion":
      return t("Konwersja: kontakty i zakupy, mierzone przez Reddit Pixel albo formularz na Reddicie.");
    default:
      return "";
  }
}

/** Krok „Choose an objective”: cele w grupach Awareness / Consideration / Conversion, opis po prawej. */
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
            <InfoTip>{t("Cel kampanii mówi systemowi, kogo szukać i za co płacisz. Na Reddicie sprzedaż w sklepie to „Conversions” z Reddit Pixel.")}</InfoTip>
          </h2>
          {REDDIT_OBJECTIVE_GROUPS.map((g) => (
            <fieldset key={g.label} className="rd-objective__group">
              <legend>
                {g.label}
                <InfoTip>{groupHelp(t, g.label)}</InfoTip>
              </legend>
              {g.ids.map((id) => {
                const o = platform.objectives.find((x) => x.id === id);
                if (!o) return null;
                return (
                  <label key={id} className={`rd-objective__item${sel === id ? " is-on" : ""}`} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)} onDoubleClick={() => onPick(id)}>
                    <input type="radio" name="rd-objective" checked={sel === id} onChange={() => setSel(id)} onKeyDown={(e) => e.key === "Enter" && sel === id && onPick(id)} />
                    <span>{o.label}</span>
                    {current === id && <small className="ads-muted">{t("obecny cel")}</small>}
                  </label>
                );
              })}
            </fieldset>
          ))}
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
