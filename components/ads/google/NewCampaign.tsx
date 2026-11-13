"use client";

import { useState } from "react";
import { CAMPAIGN_TYPES, googlePlatform } from "@/lib/ads/platforms/google";
import { Icon } from "../ui";

const OBJECTIVE_ICON: Record<string, "tag" | "lead" | "cursor" | "gear"> = { sales: "tag", leads: "lead", traffic: "cursor", none: "gear" };

/** Pozostałe cele z okna Google, których symulator nie obsługuje (widoczne, ale wyłączone). */
const OTHER = [
  { label: "Promocja aplikacji", help: "Zwiększ liczbę instalacji, zaangażowanie i rejestracje przed premierą aplikacji." },
  { label: "Świadomość i rozważanie", help: "Dotrzyj do szerokiego grona odbiorców i wzbudź zainteresowanie produktami lub marką." },
  { label: "Wizyty w sklepie lokalnym i promocje", help: "Zwiększ liczbę wizyt w sklepach stacjonarnych, w tym restauracjach i salonach." },
];

/** „Nowa kampania”: cel i typ kampanii (w symulatorze działa sieć wyszukiwania), potem kreator. */
export function NewCampaign({ onCancel, onCreate }: { onCancel: () => void; onCreate: (objective: string, name: string) => void }) {
  const [objective, setObjective] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [name, setName] = useState("");
  return (
    <div className="gg-main" style={{ maxWidth: 1180 }}>
      <h1 className="gg-h1">Jaki jest cel Twojej kampanii?</h1>
      <section className="gg-card">
        <div className="gg-card__head">Wybierz cel</div>
        <div className="gg-card__body">
          <p className="gg-sub">Wybierz cel, aby dostosować ustawienia i wskazówki do tego, co najlepiej sprawdzi się w Twojej kampanii</p>
          <div className="gg-tiles">
            {googlePlatform.objectives.map((o) => (
              <button key={o.id} type="button" className={`gg-tile${objective === o.id ? " is-on" : ""}`} aria-pressed={objective === o.id} onClick={() => setObjective(o.id)}>
                <Icon name={OBJECTIVE_ICON[o.id] ?? "gear"} size={22} />
                <strong>{o.label}</strong>
                <span>{o.help}</span>
                {objective === o.id && (
                  <span className="gg-tile__check">
                    <Icon name="check" size={13} />
                  </span>
                )}
              </button>
            ))}
            {OTHER.map((o) => (
              <button key={o.label} type="button" className="gg-tile" disabled title="Niedostępne w symulatorze">
                <Icon name="megaphone" size={22} />
                <strong>{o.label}</strong>
                <span>{o.help}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {objective && (
        <section className="gg-card">
          <div className="gg-card__head">Wybierz typ kampanii</div>
          <div className="gg-card__body">
            <div className="gg-tiles">
              {CAMPAIGN_TYPES.map((t) => (
                <button key={t.id} type="button" className={`gg-tile${type === t.id ? " is-on" : ""}`} disabled={!t.ready} title={t.ready ? undefined : "Niedostępne w symulatorze"} aria-pressed={type === t.id} onClick={() => setType(t.id)}>
                  <Icon name={t.id === "search" ? "search" : "ad"} size={22} />
                  <strong>{t.label}</strong>
                  <span>{t.help}</span>
                  {type === t.id && (
                    <span className="gg-tile__check">
                      <Icon name="check" size={13} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            {type && (
              <div className="gg-outlined" style={{ marginTop: 10 }}>
                <label htmlFor="gg-name">Nazwa kampanii</label>
                <input id="gg-name" className="gg-input" value={name} placeholder="np. Firma | Search | Miasto" onChange={(e) => setName(e.target.value)} />
              </div>
            )}
          </div>
        </section>
      )}

      <div className="gg-row" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="gg-btn" onClick={onCancel}>
          Anuluj
        </button>
        <button type="button" className="gg-btn gg-btn--primary" disabled={!objective || type !== "search"} onClick={() => objective && onCreate(objective, name)}>
          Kontynuuj
        </button>
      </div>
    </div>
  );
}
