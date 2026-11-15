"use client";

import { useState } from "react";
import { CAMPAIGN_TYPES, googlePlatform } from "@/lib/ads/platforms/google";
import { useTx } from "../i18n";
import { Icon } from "../ui";
import type { T } from "./parts";

const OBJECTIVE_ICON: Record<string, "tag" | "lead" | "cursor" | "gear"> = { sales: "tag", leads: "lead", traffic: "cursor", none: "gear" };

/** Pozostałe cele z okna Google, których symulator nie obsługuje (widoczne, wyszarzone; kliknięcie mówi dlaczego). */
const otherOf = (t: T) => [
  { label: t("Promocja aplikacji"), help: t("Zwiększ liczbę instalacji, zaangażowanie i rejestracje przed premierą aplikacji."), why: t("wymaga kampanii promującej aplikację") },
  { label: t("Świadomość i rozważanie"), help: t("Dotrzyj do szerokiego grona odbiorców i wzbudź zainteresowanie produktami lub marką."), why: t("prowadzi do kampanii wideo i w sieci reklamowej") },
  { label: t("Wizyty w sklepie lokalnym i promocje"), help: t("Zwiększ liczbę wizyt w sklepach stacjonarnych, w tym restauracjach i salonach."), why: t("prowadzi do kampanii Performance Max z lokalizacjami sklepów") },
];

/** „Nowa kampania”: cel i typ kampanii (w symulatorze działa sieć wyszukiwania), potem kreator. */
export function NewCampaign({ onCancel, onCreate }: { onCancel: () => void; onCreate: (objective: string, name: string) => void }) {
  const t = useTx();
  const [objective, setObjective] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [goalNote, setGoalNote] = useState<string | null>(null);
  const [typeNote, setTypeNote] = useState<string | null>(null);
  const [nextNote, setNextNote] = useState(false);
  const ready = !!objective && type === "search";
  const next = () => (ready ? onCreate(objective, name) : setNextNote(true));
  return (
    <div className="gg-main" style={{ maxWidth: 1180 }}>
      <h1 className="gg-h1">{t("Jaki jest cel Twojej kampanii?")}</h1>
      <section className="gg-card">
        <div className="gg-card__head">{t("Wybierz cel")}</div>
        <div className="gg-card__body">
          <p className="gg-sub">{t("Wybierz cel, aby dostosować ustawienia i wskazówki do tego, co najlepiej sprawdzi się w Twojej kampanii")}</p>
          <div className="gg-tiles">
            {googlePlatform.objectives.map((o) => (
              <button key={o.id} type="button" className={`gg-tile${objective === o.id ? " is-on" : ""}`} aria-pressed={objective === o.id} onClick={() => (setObjective(o.id), setGoalNote(null), setNextNote(false))}>
                <Icon name={OBJECTIVE_ICON[o.id] ?? "gear"} size={22} />
                <strong>{t(o.label)}</strong>
                <span>{t(o.help)}</span>
                {objective === o.id && (
                  <span className="gg-tile__check">
                    <Icon name="check" size={13} />
                  </span>
                )}
              </button>
            ))}
            {otherOf(t).map((o) => (
              <button key={o.label} type="button" className="gg-tile" aria-disabled="true" onClick={() => setGoalNote(t("Cel „{goal}” {why}, a symulator ćwiczy tylko kampanię w sieci wyszukiwania. Wybierz Sprzedaż, Potencjalnych klientów, Ruch w witrynie albo kampanię bez wskazówek.", { goal: o.label, why: o.why }))}>
                <Icon name="megaphone" size={22} />
                <strong>{o.label}</strong>
                <span>{o.help}</span>
              </button>
            ))}
          </div>
          {goalNote && (
            <p className="gg-note" role="status">
              <Icon name="info" size={18} />
              <span>{goalNote}</span>
            </p>
          )}
        </div>
      </section>

      {objective && (
        <section className="gg-card">
          <div className="gg-card__head">{t("Wybierz typ kampanii")}</div>
          <div className="gg-card__body">
            <div className="gg-tiles">
              {CAMPAIGN_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  className={`gg-tile${type === ct.id ? " is-on" : ""}`}
                  aria-disabled={ct.ready ? undefined : true}
                  aria-pressed={ct.ready ? type === ct.id : undefined}
                  onClick={() => (ct.ready ? (setType(ct.id), setTypeNote(null), setNextNote(false)) : setTypeNote(t("Typ „{type}” nie działa w symulatorze. Ćwiczymy kampanię w sieci wyszukiwania: słowa kluczowe, reklamy tekstowe, Wynik jakości i wyszukiwane hasła.", { type: t(ct.label) })))}
                >
                  <Icon name={ct.id === "search" ? "search" : "ad"} size={22} />
                  <strong>{t(ct.label)}</strong>
                  <span>{t(ct.help)}</span>
                  {type === ct.id && (
                    <span className="gg-tile__check">
                      <Icon name="check" size={13} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            {typeNote && (
              <p className="gg-note" role="status">
                <Icon name="info" size={18} />
                <span>{typeNote}</span>
              </p>
            )}
            {type && (
              <div className="gg-outlined" style={{ marginTop: 10 }}>
                <label htmlFor="gg-name">{t("Nazwa kampanii")}</label>
                <input id="gg-name" className="gg-input" maxLength={200} value={name} placeholder={t("np. Firma | Search | Miasto")} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && next()} />
              </div>
            )}
          </div>
        </section>
      )}

      <div className="gg-row" style={{ justifyContent: "flex-end" }}>
        {nextNote && !ready && (
          <span className="gg-err" role="status">
            <Icon name="error" size={14} /> {objective ? t("Wybierz typ kampanii: Sieć wyszukiwania.") : t("Najpierw wybierz cel kampanii.")}
          </span>
        )}
        <button type="button" className="gg-btn" onClick={onCancel}>
          {t("Anuluj")}
        </button>
        <button type="button" className="gg-btn gg-btn--primary" aria-disabled={!ready} onClick={next}>
          {t("Kontynuuj")}
        </button>
      </div>
    </div>
  );
}
