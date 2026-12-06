"use client";

import { useState } from "react";
import { LI_FUNNEL } from "@/lib/ads/platforms/linkedin";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { InfoTip, Unavailable } from "../ui";

/** Krok „Wybierz cel”: cele w trzech grupach lejka (Świadomość marki, Zainteresowanie, Konwersje), opis po prawej. */
export function LinkedInObjectivePage({ platform, current, change, onExit, onPick }: { platform: PlatformDef; current: string | null; change: boolean; onExit: () => void; onPick: (id: string) => void }) {
  const t = useTx();
  const [sel, setSel] = useState<string | null>(current);
  const [hover, setHover] = useState<string | null>(null);
  const shown = platform.objectives.find((o) => o.id === (hover ?? sel));
  return (
    <div className="rd-page rd-objective">
      <div className="rd-card rd-objective__card">
        <div className="rd-objective__list">
          <h2>
            {change ? t("Zmień cel") : t("Wybierz cel")}
            <InfoTip>{t("Cel mówi LinkedIn, kogo szukać i za co płacisz. Kontakty od firm zbierane w LinkedIn to „Generowanie potencjalnych klientów”, zgłoszenia na Twojej stronie to „Konwersje w witrynie”.")}</InfoTip>
          </h2>
          {LI_FUNNEL.map((g) => (
            <div key={g.id} className="li-funnel">
              <h3 className="li-funnel__title">{t(g.label)}</h3>
              <div className="rd-objective__group" role="radiogroup" aria-label={t(g.label)}>
                {g.objectives.map((id) => {
                  const o = platform.objectives.find((x) => x.id === id);
                  if (!o) return null;
                  return (
                    <label key={o.id} className={`rd-objective__item${sel === o.id ? " is-on" : ""}`} onMouseEnter={() => setHover(o.id)} onMouseLeave={() => setHover(null)} onDoubleClick={() => onPick(o.id)}>
                      <input type="radio" name="li-objective" checked={sel === o.id} onChange={() => setSel(o.id)} onKeyDown={(e) => e.key === "Enter" && sel === o.id && onPick(o.id)} />
                      <span>{t(o.label)}</span>
                      {current === o.id && <small className="ads-muted">{t("obecny cel")}</small>}
                    </label>
                  );
                })}
                {g.id === "conversions" && (
                  <>
                    <Unavailable className="rd-objective__item li-objective__off" why={t("Cel „Kandydaci” promuje ogłoszenia o pracę z LinkedIn Jobs. Klient z zadania nie rekrutuje.")}>
                      {t("Kandydaci")}
                    </Unavailable>
                    <Unavailable className="rd-objective__item li-objective__off" why={t("Cel „Potencjalni kandydaci” wymaga umowy LinkedIn Recruiter. Klient z zadania jej nie ma.")}>
                      {t("Potencjalni kandydaci")}
                    </Unavailable>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="rd-objective__info">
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
              {change && <p className="ads-field__msg ads-field__msg--warn">{t("Zmiana celu przestawi cel optymalizacji w grupach reklam.")}</p>}
            </>
          ) : (
            <>
              <h3>{t("Wybierz cel, który pasuje do celu biznesowego klienta")}</h3>
              <p className="ads-muted">{t("Najedź na cel albo go zaznacz, żeby zobaczyć opis. Enter albo „{button}” przechodzi dalej.", { button: change ? t("Zmień cel") : t("Dalej") })}</p>
            </>
          )}
        </div>
      </div>
      <footer className="rd-bar">
        <button type="button" className="rd-btn rd-btn--ghost" onClick={onExit}>
          {t("Anuluj")}
        </button>
        <span className="ads-toolbar__spacer" />
        {!sel && <span className="ads-muted">{t("Zaznacz cel, żeby przejść dalej.")}</span>}
        <button type="button" className="rd-btn rd-btn--primary" disabled={!sel} onClick={() => sel && onPick(sel)}>
          {change ? t("Zmień cel") : t("Dalej")}
        </button>
      </footer>
    </div>
  );
}
