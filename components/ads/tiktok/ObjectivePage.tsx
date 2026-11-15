"use client";

import { useState } from "react";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import type { T } from "./labels";
import { Unavailable } from "./menu";

const groups = (t: T): { label: string; ids: string[] }[] => [
  { label: t("Świadomość"), ids: ["reach"] },
  { label: t("Rozważanie"), ids: ["traffic", "video_views", "community"] },
  { label: t("Konwersja"), ids: ["leads", "sales"] },
];

/** Krok „Cel reklamowy”: cele pogrupowane w Świadomość / Rozważanie / Konwersja, opis po prawej. */
export function ObjectivePage({ platform, current, change, onExit, onPick }: { platform: PlatformDef; current: string | null; change: boolean; onExit: () => void; onPick: (id: string) => void }) {
  const t = useTx();
  const [sel, setSel] = useState<string | null>(current);
  const [hover, setHover] = useState<string | null>(null);
  const shown = platform.objectives.find((o) => o.id === (hover ?? sel));
  return (
    <div className="tt-objective">
      <div className="tt-objective__tabs">
        <span className="is-active">{change ? t("Zmień cel") : t("Utwórz nową")}</span>
        {!change && (
          <Unavailable className="tt-objective__tab" why={t("W zadaniu nie ma wcześniejszych kampanii do skopiowania: tworzysz nową od zera.")}>
            {t("Użyj istniejącej")}
          </Unavailable>
        )}
      </div>
      <div className="tt-card tt-objective__card">
        <div className="tt-objective__list">
          <h2>{t("Cel reklamowy")}</h2>
          {groups(t).map((g) => (
            <div key={g.label} className="tt-objective__group">
              <h4>{g.label}</h4>
              {g.ids.map((id) => {
                const o = platform.objectives.find((x) => x.id === id);
                if (!o) return null;
                return (
                  <label
                    key={id}
                    className={`tt-objective__item${sel === id ? " is-on" : ""}`}
                    onMouseEnter={() => setHover(id)}
                    onMouseLeave={() => setHover(null)}
                    onDoubleClick={() => onPick(id)}
                  >
                    <input type="radio" name="tt-objective" checked={sel === id} onChange={() => setSel(id)} onKeyDown={(e) => e.key === "Enter" && sel === id && onPick(id)} />
                    <span className="tt-radio" />
                    <span>{t(o.label)}</span>
                    {current === id && <small className="ads-muted">{t("obecny cel")}</small>}
                  </label>
                );
              })}
            </div>
          ))}
        </div>
        <div className="tt-objective__info">
          {shown ? (
            <>
              <h3>{t(shown.label)}</h3>
              <p>{t(shown.help)}</p>
              <p className="ads-muted">{t("Dobre do:")}</p>
              <ul>
                {shown.goodFor.map((g) => (
                  <li key={g}>{t(g)}</li>
                ))}
              </ul>
              {change && <p className="ads-field__msg ads-field__msg--warn">{t("Zmiana celu przestawi lokalizację i cel optymalizacji w grupach reklam.")}</p>}
            </>
          ) : (
            <>
              <svg viewBox="0 0 120 90" width="160" aria-hidden className="tt-objective__art">
                <rect x="22" y="14" width="56" height="62" rx="6" fill="var(--ads-tiktok-teal-soft)" />
                <circle cx="78" cy="52" r="20" fill="none" stroke="var(--ads-tiktok-pink)" strokeWidth="6" />
                <path d="M92 66 l14 14" stroke="var(--ads-tiktok-pink)" strokeWidth="7" strokeLinecap="round" />
                <circle cx="30" cy="20" r="5" fill="var(--ads-tiktok-pink)" />
              </svg>
              <h3>{t("Wybierz cel reklamowy, który najlepiej pasuje do celu biznesowego")}</h3>
              <p className="ads-muted">{t("Najedź na cel albo go zaznacz, żeby zobaczyć opis. Enter albo „{button}” przechodzi dalej.", { button: change ? t("Zmień cel") : t("Kontynuuj") })}</p>
            </>
          )}
        </div>
      </div>
      <footer className="tt-bar">
        <button type="button" className="tt-btn tt-btn--grey" onClick={onExit}>
          {t("Wyjdź")}
        </button>
        <span className="ads-toolbar__spacer" />
        {!sel && <span className="ads-muted">{t("Zaznacz cel reklamowy, żeby przejść dalej.")}</span>}
        <button type="button" className="tt-btn tt-btn--primary" disabled={!sel} onClick={() => sel && onPick(sel)}>
          {change ? t("Zmień cel") : t("Kontynuuj")}
        </button>
      </footer>
    </div>
  );
}
