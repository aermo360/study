"use client";

import { useRef, useState } from "react";
import { creativeOf } from "@/lib/ads/creatives/library";
import { DEFAULT_PIN_KM, GEOS, INTERESTS, geoOf, interestOf } from "@/lib/ads/geo";
import { META_RADII } from "@/lib/ads/ui-options";
import type { Ad, AdSet, Audience, Budget, Campaign, Issue, MediaRef } from "@/lib/ads/model";
import { objectiveOf, type PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { MediaThumb } from "../creative/CreativeArt";
import { AdvantagePill, Check, Counter, Field, Icon, Radio, Section, Toggle } from "../ui";
import { useDismiss } from "./helpers";
import { MediaPicker } from "./MediaPicker";
import { UrlParamsDialog } from "./UrlParamsDialog";

export type FormProps<T> = { value: T; onChange: (v: T) => void; issues: Issue[]; base: string; platform: PlatformDef; scenario: PublicScenario; campaign: Campaign };

function find(issues: Issue[], path: string, level: Issue["level"]): string | undefined {
  return issues.find((i) => i.path === path && i.level === level)?.message;
}
const errOf = (issues: Issue[], path: string) => find(issues, path, "error");
const warnOf = (issues: Issue[], path: string) => find(issues, path, "warning");

function BudgetInput({ value, onChange, id }: { value: Budget | null; onChange: (b: Budget) => void; id: string }) {
  const b = value ?? { kind: "daily" as const, amount: 0 };
  return (
    <div className="ads-row">
      <select className="ads-select" value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as Budget["kind"] })} aria-label="Rodzaj budżetu">
        <option value="daily">Budżet dzienny</option>
        <option value="lifetime">Budżet całkowity</option>
      </select>
      <div className="ads-money">
        <input id={id} className="ads-input" type="number" min={0} step={1} value={b.amount || ""} onChange={(e) => onChange({ ...b, amount: Number(e.target.value) })} aria-label="Kwota budżetu" />
        <span>zł</span>
      </div>
    </div>
  );
}

// ── Kampania ─────────────────────────────────────────────────────────────────

export function CampaignForm({ value: c, onChange, issues, platform, onChangeObjective }: FormProps<Campaign> & { onChangeObjective: () => void }) {
  const objective = objectiveOf(platform, c.objective);
  const [showSpecial, setShowSpecial] = useState(c.specialCategories.length > 0);
  return (
    <>
      <Section title="Nazwa kampanii" done={!!c.name.trim()} tip="Nazwę widzisz tylko Ty i Twój zespół. Dobra konwencja: Klient | Cel | Okres, np. „Szprycha | Sprzedaż | BF 2026”.">
        <Field label="" error={errOf(issues, "name")}>
          <input className="ads-input" value={c.name} onChange={(e) => onChange({ ...c, name: e.target.value })} aria-label="Nazwa kampanii" />
        </Field>
      </Section>

      <Section title="Szczegóły kampanii" done={!!objective}>
        <dl className="ads-dl">
          <dt>Typ zakupu</dt>
          <dd>Aukcja</dd>
        </dl>
        <Field label="Cel kampanii" tip="Cel to instrukcja dla algorytmu: system przyprowadzi dokładnie to, o co poprosisz." error={errOf(issues, "objective")}>
          <div className="ads-row ads-row--between">
            <span>{objective?.label ?? "Nie wybrano"}</span>
            <button type="button" className="ads-link" onClick={onChangeObjective}>
              Zmień cel
            </button>
          </div>
        </Field>
      </Section>

      <Section
        title="Budżet"
        done={!errOf(issues, "budget")}
        tip="Budżet kampanii Advantage+ (dawniej CBO) to jeden budżet na całą kampanię: system sam przesuwa pieniądze do zestawów, które działają najlepiej."
        aside={c.campaignBudget ? <AdvantagePill /> : undefined}
      >
        <Field label="Strategia budżetu" tip="Budżet zestawu reklam: każdy zestaw ma własną kwotę. Budżet kampanii Advantage+: jedna kwota, system rozdziela ją między zestawy.">
          <select
            className="ads-select"
            value={c.campaignBudget ? "campaign" : "adset"}
            onChange={(e) => {
              const on = e.target.value === "campaign";
              onChange({ ...c, campaignBudget: on, budget: on ? (c.budget ?? { kind: "daily", amount: 20 }) : c.budget });
            }}
          >
            <option value="adset">Budżet zestawu reklam</option>
            <option value="campaign">Budżet kampanii Advantage+</option>
          </select>
        </Field>
        {c.campaignBudget && (
          <Field label="Budżet kampanii" error={errOf(issues, "budget")} hint="Budżet kampanii Advantage+ rozdziela pieniądze między zestawy reklam, które aktualnie się wyświetlają, żeby uzyskać więcej wyników.">
            <BudgetInput id="campaign-budget" value={c.budget} onChange={(b) => onChange({ ...c, budget: b })} />
          </Field>
        )}
        <Field
          label="Strategia określania stawek"
          tip="Najwyższy wolumen = wydaj budżet i zdobądź jak najwięcej wyników. Pozostałe strategie kontrolują koszt, ale przy złej kwocie budżet nie zostanie wydany."
          error={errOf(issues, "bidStrategy")}
        >
          <select className="ads-select" value={c.bidStrategy} onChange={(e) => onChange({ ...c, bidStrategy: e.target.value })}>
            {platform.bidStrategies.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
          <div className="ads-field__hint">{platform.bidStrategies.find((b) => b.id === c.bidStrategy)?.help}</div>
        </Field>
      </Section>

      <Section
        title="Kategorie reklam specjalnych"
        tip="Reklamy kredytów, ofert pracy, mieszkań i polityki muszą być oznaczone. Wtedy targetowanie jest ograniczone (bez wieku, płci, małego promienia), żeby nie dyskryminować."
        aside={
          <label className="ads-row">
            <span className="ads-muted">Pokaż kategorie</span>
            <Toggle
              label="Pokaż kategorie"
              on={showSpecial || c.specialCategories.length > 0}
              onChange={(v) => {
                setShowSpecial(v);
                // Wyłączenie przełącznika = „reklamy nie dotyczą tych kategorii”: odznaczamy zaznaczone.
                if (!v && c.specialCategories.length) onChange({ ...c, specialCategories: [] });
              }}
            />
          </label>
        }
      >
        <p className="ads-muted">Zadeklaruj, czy Twoje reklamy dotyczą produktów i usług finansowych, zatrudnienia, mieszkalnictwa, kwestii społecznych, wyborów lub polityki, żeby uniknąć odrzucenia reklam. Wymagania różnią się w zależności od kraju.</p>
        {(showSpecial || c.specialCategories.length > 0) && (
          <div className="ads-stack">
            {platform.specialCategories.map((o) => (
              <Check
                key={o.id}
                label={o.label}
                help={o.help}
                checked={c.specialCategories.includes(o.id)}
                onChange={(v) => onChange({ ...c, specialCategories: v ? [...c.specialCategories, o.id] : c.specialCategories.filter((x) => x !== o.id) })}
              />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

/** „Wynik kampanii” (prawy panel): jak bardzo konfiguracja trzyma się zaleceń Meta. To nie jest ocena zadania. */
export function CampaignScore({ campaign: c }: { campaign: Campaign }) {
  const tips: string[] = [];
  const sets = c.adSets.filter((s) => s.on);
  if (sets.some((s) => !s.placements.advantage)) tips.push("Włącz umiejscowienia Advantage+.");
  if (sets.some((s) => !s.audience.advantagePlus)) tips.push("Użyj grupy odbiorców Advantage+.");
  if (sets.length > 2 && !c.campaignBudget) tips.push("Przy wielu zestawach rozważ budżet kampanii Advantage+.");
  if (sets.some((s) => s.ads.filter((a) => a.on).length < 2)) tips.push("Dodaj co najmniej 2 reklamy w zestawie.");
  const score = Math.max(40, 100 - tips.length * 15);
  const adv = !!c.adSets.length && sets.every((s) => s.placements.advantage && s.audience.advantagePlus);
  return (
    <div className="ads-side__card">
      <div className="ads-score">
        <svg viewBox="0 0 44 44" width="52" height="52" aria-hidden>
          <circle cx="22" cy="22" r="19" fill="none" stroke="var(--ads-line-2)" strokeWidth="4" />
          <circle cx="22" cy="22" r="19" fill="none" stroke={score >= 85 ? "var(--ads-green)" : "var(--ads-yellow)"} strokeWidth="4" strokeDasharray={`${(score / 100) * 119.4} 119.4`} transform="rotate(-90 22 22)" strokeLinecap="round" />
          <text x="22" y="26" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ads-ink)">
            {score}
          </text>
        </svg>
        <div>
          <strong>Wynik kampanii</strong>
          <p className="ads-muted">{tips.length ? "Masz zalecenia do sprawdzenia." : "Używasz zalecanej konfiguracji."}</p>
        </div>
      </div>
      <div className="ads-row ads-row--between">
        <span>
          <Icon name="spark" size={13} /> Kampania {c.objective === "sales" ? "sprzedażowa " : ""}Advantage+
        </span>
        <span className={`ads-adv${adv ? "" : " ads-adv--off"}`}>{adv ? "Wł." : "Wył."}</span>
      </div>
      {tips.length > 0 ? (
        <ul className="ads-tips">
          {tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <p className="ads-muted">Brak dodatkowych zaleceń.</p>
      )}
      <p className="ads-muted">Wynik kampanii to podpowiedź Meta, a nie ocena zadania: zalecenia nie znają briefu klienta.</p>
    </div>
  );
}

// ── Zestaw reklam ───────────────────────────────────────────────────────────

function Locations({ value, onChange, error, warning }: { value: Audience["locations"]; onChange: (v: Audience["locations"]) => void; error?: string; warning?: string }) {
  const [q, setQ] = useState("");
  const found = q.trim().length >= 2 ? GEOS.filter((g) => `${g.label} ${g.hint}`.toLowerCase().includes(q.trim().toLowerCase()) && !value.some((v) => v.id === g.id)).slice(0, 8) : [];
  return (
    <Field label="Lokalizacje" tip="Gdzie mieszkają albo ostatnio byli odbiorcy. Przy firmie lokalnej ustaw miasto z promieniem." error={error} warning={warning}>
      <div className="ads-chips">
        {value.map((l, i) => {
          const g = geoOf(l.id);
          return (
            <span key={`${l.id}-${i}`} className="ads-chip">
              <span>
                {g?.label ?? l.id}
                <small> · {g?.hint}</small>
              </span>
              {(g?.kind === "city" || g?.kind === "address") && (
                <select
                  className="ads-select ads-select--mini"
                  aria-label={`Promień wokół: ${g.label}`}
                  value={l.radiusKm ?? (g.kind === "address" ? DEFAULT_PIN_KM : 0)}
                  onChange={(e) => onChange(value.map((x, j) => (j === i ? { id: x.id, ...(Number(e.target.value) ? { radiusKm: Number(e.target.value) } : {}) } : x)))}
                >
                  {g.kind === "city" && <option value={0}>całe miasto</option>}
                  {META_RADII.map((r) => (
                    <option key={r} value={r}>
                      +{r} km
                    </option>
                  ))}
                </select>
              )}
              <button type="button" className="ads-chip__x" aria-label={`Usuń ${g?.label}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Icon name="close" size={12} />
              </button>
            </span>
          );
        })}
      </div>
      <div className="ads-search">
        <Icon name="search" size={14} />
        <input
          className="ads-input ads-input--bare"
          placeholder="Wyszukaj lokalizacje"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQ("");
            if (e.key !== "Enter" || !found[0]) return;
            e.preventDefault();
            onChange([...value, { id: found[0].id }]);
            setQ("");
          }}
          aria-label="Wyszukaj lokalizacje"
        />
      </div>
      {q.trim().length >= 2 && found.length === 0 && <div className="ads-field__hint">Brak pasujących lokalizacji (albo już są dodane).</div>}
      {found.length > 0 && (
        <ul className="ads-dropdown">
          {found.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => {
                  onChange([...value, { id: g.id }]);
                  setQ("");
                }}
              >
                <strong>{g.label}</strong> <small>{g.hint}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

function Interests({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) {
  const [q, setQ] = useState("");
  const found = INTERESTS.filter((i) => !i.only && !value.includes(i.id) && (q.trim() === "" ? false : i.label.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 8);
  return (
    <Field label={label} tip="Zainteresowania, dane demograficzne i zachowania. Każde dodane zainteresowanie poszerza grupę (LUB), a nie zawęża.">
      <div className="ads-chips">
        {value.map((id) => (
          <span key={id} className="ads-chip">
            <span>
              {interestOf(id)?.label ?? id}
              <small> · {interestOf(id)?.path}</small>
            </span>
            <button type="button" className="ads-chip__x" aria-label="Usuń" onClick={() => onChange(value.filter((x) => x !== id))}>
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="ads-search">
        <Icon name="search" size={14} />
        <input
          className="ads-input ads-input--bare"
          placeholder="Dodaj dane demograficzne, zainteresowania lub zachowania"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQ("");
            if (e.key !== "Enter" || !found[0]) return;
            e.preventDefault();
            onChange([...value, found[0].id]);
            setQ("");
          }}
          aria-label="Szukaj zainteresowań"
        />
      </div>
      {q.trim() && found.length === 0 && <div className="ads-field__hint">Brak pasujących pozycji (albo już są dodane).</div>}
      {found.length > 0 && (
        <ul className="ads-dropdown">
          {found.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => {
                  onChange([...value, i.id]);
                  setQ("");
                }}
              >
                <strong>{i.label}</strong> <small>{i.path}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

const AGES = Array.from({ length: 53 }, (_, i) => i + 13);

function AgeSelect({ value, onChange, label, max }: { value: number; onChange: (n: number) => void; label: string; max?: boolean }) {
  return (
    <select className="ads-select" aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {AGES.map((a) => (
        <option key={a} value={a}>
          {a === 65 && max ? "65+" : a}
        </option>
      ))}
    </select>
  );
}

export function AdSetForm({ value: s, onChange, issues, base, platform, scenario, campaign }: FormProps<AdSet>) {
  const objective = objectiveOf(platform, campaign.objective);
  const location = objective?.locations.find((l) => l.id === s.conversionLocation);
  const goal = location?.goals.find((g) => g.id === s.performanceGoal);
  const a = s.audience;
  const setA = (patch: Partial<Audience>) => onChange({ ...s, audience: { ...a, ...patch } });
  const groups = [...new Set(platform.placements.map((p) => p.group))];
  const needsBid = campaign.bidStrategy === "cost_cap" || campaign.bidStrategy === "bid_cap" || campaign.bidStrategy === "roas_goal";
  const [moreControls, setMoreControls] = useState(a.ageMin !== 18 || !!errOf(issues, `${base}.audience.age`) || !!warnOf(issues, `${base}.audience.age`));
  const [suggest, setSuggest] = useState(a.interests.length > 0 || a.ageMax !== 65 || a.gender !== "all" || a.ageMin !== 18);
  const has = (prefix: string) => issues.some((i) => i.level === "error" && i.path.startsWith(`${base}.${prefix}`));
  const showPixel = goal?.needsPixel || s.conversionLocation === "website";

  return (
    <>
      <Section title="Nazwa zestawu reklam" done={!!s.name.trim()}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="ads-input" value={s.name} onChange={(e) => onChange({ ...s, name: e.target.value })} aria-label="Nazwa zestawu reklam" />
        </Field>
      </Section>

      <Section
        title={objective?.hiddenLocation ? "Cel skuteczności" : "Konwersja"}
        done={!has("conversionLocation") && !has("performanceGoal") && !has("pixel") && !has("event")}
        tip="Lokalizacja konwersji to miejsce, w którym ma się wydarzyć wynik. Cel skuteczności mówi systemowi, kogo dokładnie szukać."
      >
        {objective?.hiddenLocation && errOf(issues, `${base}.conversionLocation`) && (
          <div className="ads-field__msg ads-field__msg--error">
            <Icon name="error" size={14} /> {errOf(issues, `${base}.conversionLocation`)} Zmień cel kampanii na poziomie kampanii.
          </div>
        )}
        {objective && !objective.hiddenLocation && (
          <Field label="Lokalizacja konwersji" tip="Gdzie ma się wydarzyć wynik: na stronie, w formularzu, w rozmowie, przez telefon." error={errOf(issues, `${base}.conversionLocation`)} hint={location?.help}>
            <select
              className="ads-select"
              value={s.conversionLocation}
              onChange={(e) => {
                const l = objective.locations.find((x) => x.id === e.target.value)!;
                onChange({ ...s, conversionLocation: l.id, performanceGoal: l.goals[0]?.id ?? "", pixel: s.pixel || !!l.goals[0]?.needsPixel });
              }}
            >
              {!location && <option value="">Wybierz lokalizację konwersji</option>}
              {objective.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        {location && (
          <Field label="Cel skuteczności" tip="Np. maksymalizacja liczby konwersji albo wartości konwersji." error={errOf(issues, `${base}.performanceGoal`)} hint={goal?.help}>
            <select className="ads-select" value={s.performanceGoal} onChange={(e) => onChange({ ...s, performanceGoal: e.target.value })}>
              {!goal && <option value="">Wybierz cel skuteczności</option>}
              {location.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        {showPixel && (
          <>
            <Field label={goal?.needsPixel ? "* Zbiór danych" : "Zbiór danych (opcjonalnie)"} tip="Zbiór danych (piksel + Conversions API) zbiera zdarzenia ze strony, np. zakupy. Bez niego system nie wie, kto kupił." hint="Śledź działania, które ludzie wykonują w Twojej witrynie." error={errOf(issues, `${base}.pixel`)}>
              <select className="ads-select" value={s.pixel ? "pixel" : ""} onChange={(e) => onChange({ ...s, pixel: e.target.value === "pixel" })}>
                <option value="">Wybierz zbiór danych</option>
                <option value="pixel">Piksel: {scenario.client.name}</option>
              </select>
            </Field>
            {s.pixel && (
              <Field label={goal?.needsPixel ? "* Zdarzenie konwersji" : "Zdarzenie konwersji"} hint="Działanie, które mają wykonać osoby po zobaczeniu Twoich reklam." error={errOf(issues, `${base}.event`)}>
                <select className="ads-select" value={s.event} onChange={(e) => onChange({ ...s, event: e.target.value })}>
                  <option value="">Wybierz zdarzenie</option>
                  {platform.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </>
        )}
      </Section>

      <Section title="Budżet i harmonogram" done={!has("budget") && !has("start") && !has("end") && !has("bidAmount")} tip="Budżet dzienny = średnio tyle dziennie. Budżet całkowity = tyle na cały okres (wymaga daty zakończenia).">
        {campaign.campaignBudget ? (
          <Field label="" error={errOf(issues, `${base}.budget`)}>
            <p className="ads-muted">Budżet ustawiasz na poziomie kampanii (Budżet kampanii Advantage+).</p>
          </Field>
        ) : (
          <Field label="Budżet" error={errOf(issues, `${base}.budget`)}>
            <BudgetInput id={`${s.id}-budget`} value={s.budget} onChange={(b) => onChange({ ...s, budget: b })} />
          </Field>
        )}
        {needsBid && (
          <Field label={campaign.bidStrategy === "roas_goal" ? "Docelowy ROAS" : campaign.bidStrategy === "bid_cap" ? "Limit stawki" : "Docelowy koszt na wynik"} error={errOf(issues, `${base}.bidAmount`)}>
            <div className="ads-money">
              <input className="ads-input" type="number" min={0} step={0.01} value={s.bidAmount ?? ""} onChange={(e) => onChange({ ...s, bidAmount: e.target.value ? Number(e.target.value) : null })} />
              <span>{campaign.bidStrategy === "roas_goal" ? "×" : "zł"}</span>
            </div>
          </Field>
        )}
        <div className="ads-row">
          <Field label="Data rozpoczęcia" error={errOf(issues, `${base}.start`)}>
            <input className="ads-input" type="date" min={scenario.today} value={s.start} onChange={(e) => e.target.value && onChange({ ...s, start: e.target.value })} aria-label="Data rozpoczęcia" />
          </Field>
          <Field label="Data zakończenia" error={errOf(issues, `${base}.end`)}>
            <Check label="Ustaw datę zakończenia" checked={s.end !== null} onChange={(v) => onChange({ ...s, end: v ? s.start : null })} />
            {s.end !== null && <input className="ads-input" type="date" min={s.start} value={s.end} onChange={(e) => e.target.value && onChange({ ...s, end: e.target.value })} aria-label="Data zakończenia" />}
          </Field>
        </div>
        <p className="ads-muted">Dziś w kalendarzu zadania: {scenario.today}.</p>
      </Section>

      {a.advantagePlus ? (
        <>
          <Section title="Kontrola grupy odbiorców" done={!has("audience.locations") && !has("audience.age")} tip="Twarde ograniczenia: reklama nigdy nie wyjdzie poza te ustawienia (lokalizacja, minimalny wiek).">
            <p className="ads-muted">Ustaw kryteria określające, gdzie mogą się wyświetlać reklamy z tej kampanii.</p>
            <Locations value={a.locations} onChange={(locations) => setA({ locations })} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)} />
            {moreControls ? (
              <Field label="Minimalny wiek" error={errOf(issues, `${base}.audience.age`)} warning={warnOf(issues, `${base}.audience.age`)}>
                <AgeSelect label="Minimalny wiek" value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
              </Field>
            ) : (
              <button type="button" className="ads-link" onClick={() => setMoreControls(true)}>
                Pokaż więcej opcji <Icon name="chevron" size={12} />
              </button>
            )}
          </Section>
          <Section title="Grupa odbiorców Advantage+" done tip="Podajesz sugestie (wiek, zainteresowania), a system szuka szerzej, jeśli znajdzie tam lepsze wyniki.">
            <p className="ads-muted">Nasza technologia reklamowa automatycznie znajduje odbiorców. Jeśli podasz sugestię, najpierw sprawdzimy osoby pasujące do tego profilu, a potem poszukamy szerzej.</p>
            {suggest ? (
              <div className="ads-suggest">
                <h4>Sugestia grupy odbiorców</h4>
                <p className="ads-muted">Dotrzemy do osób spoza tych ustawień, jeśli to prawdopodobnie poprawi wyniki.</p>
                <Field label="Wiek">
                  <div className="ads-row">
                    <AgeSelect label="Wiek od" value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
                    <span>–</span>
                    <AgeSelect label="Wiek do" max value={a.ageMax} onChange={(n) => setA({ ageMax: n, ageMin: Math.min(n, a.ageMin) })} />
                  </div>
                </Field>
                <GenderRadios id={s.id} value={a.gender} onChange={(gender) => setA({ gender })} error={errOf(issues, `${base}.audience.gender`)} />
                <Interests value={a.interests} onChange={(interests) => setA({ interests })} label="Szczegółowe opcje targetowania" />
              </div>
            ) : (
              <button type="button" className="ads-btn" onClick={() => setSuggest(true)}>
                <Icon name="plus" size={14} /> Sugestia grupy odbiorców (opcjonalnie)
              </button>
            )}
            <div className="ads-row ads-row--between ads-sep">
              <span />
              <button type="button" className="ads-link" onClick={() => setA({ advantagePlus: false })}>
                Przełącz na pierwotne opcje grupy odbiorców
              </button>
            </div>
          </Section>
        </>
      ) : (
        <Section title="Grupa odbiorców" done={!has("audience")} tip="Pierwotne opcje: system trzyma się dokładnie tych ustawień, nawet jeśli poza nimi byłoby taniej.">
          <p className="ads-muted">Opcje pierwotnej grupy odbiorców: reklama trafi wyłącznie do osób spełniających te kryteria.</p>
          <Locations value={a.locations} onChange={(locations) => setA({ locations })} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)} />
          <Field label="Wiek" error={errOf(issues, `${base}.audience.age`)} warning={warnOf(issues, `${base}.audience.age`)}>
            <div className="ads-row">
              <AgeSelect label="Wiek od" value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
              <span>–</span>
              <AgeSelect label="Wiek do" max value={a.ageMax} onChange={(n) => setA({ ageMax: n, ageMin: Math.min(n, a.ageMin) })} />
            </div>
          </Field>
          <GenderRadios id={s.id} value={a.gender} onChange={(gender) => setA({ gender })} error={errOf(issues, `${base}.audience.gender`)} />
          <Interests value={a.interests} onChange={(interests) => setA({ interests })} label="Szczegółowe opcje targetowania" />
          <div className="ads-row ads-row--between ads-sep">
            <span />
            <button type="button" className="ads-link" onClick={() => setA({ advantagePlus: true })}>
              <Icon name="spark" size={13} /> Przełącz na grupę odbiorców Advantage+
            </button>
          </div>
        </Section>
      )}

      <Section
        title="Umiejscowienia"
        done={!has("placements")}
        aside={<AdvantagePill on={s.placements.advantage} />}
        tip="Miejsca, w których pokaże się reklama: kanały, relacje, rolki, wyniki wyszukiwania, aplikacje i witryny. Advantage+ pozwala systemowi wybrać najtańsze miejsca dla każdej kreacji."
      >
        <p className="ads-muted">Automatycznie pokażemy reklamy w miejscach, w których ludzie najchętniej na nie reagują.</p>
        <div className="ads-stack">
          <Radio name={`${s.id}-pl`} label="Umiejscowienia Advantage+ (zalecane)" help="System rozdziela budżet tam, gdzie reklama działa najlepiej." checked={s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: true } })} />
          <Radio name={`${s.id}-pl`} label="Ręczne umiejscowienia" help="Sam wybierasz miejsca. Mniej miejsc = zwykle drożej." checked={!s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: false } })} />
        </div>
        {!s.placements.advantage && (
          <div className="ads-placements">
            {errOf(issues, `${base}.placements`) && <div className="ads-field__msg ads-field__msg--error">{errOf(issues, `${base}.placements`)}</div>}
            {groups.map((g) => {
              const items = platform.placements.filter((p) => p.group === g);
              const all = items.every((p) => s.placements.selected.includes(p.id));
              return (
                <fieldset key={g}>
                  <legend>
                    <Check
                      label={g}
                      help={GROUP_HELP[g]}
                      checked={all}
                      onChange={(v) => {
                        const ids = items.map((p) => p.id);
                        const rest = s.placements.selected.filter((x) => !ids.includes(x));
                        onChange({ ...s, placements: { ...s.placements, selected: v ? [...rest, ...ids] : rest } });
                      }}
                    />
                  </legend>
                  {items.map((p) => (
                    <Check
                      key={p.id}
                      label={p.label}
                      checked={s.placements.selected.includes(p.id)}
                      onChange={(v) => onChange({ ...s, placements: { ...s.placements, selected: v ? [...s.placements.selected, p.id] : s.placements.selected.filter((x) => x !== p.id) } })}
                    />
                  ))}
                </fieldset>
              );
            })}
          </div>
        )}
        <div className="ads-note">
          <strong>
            <Icon name="info" size={14} /> Zmiany w ustawieniach umiejscowień
          </strong>
          <p>Meta zapowiedziała (sierpień 2026), że wykluczanie umiejscowień w zestawie reklam zniknie. Zostaną reguły wartości umiejscowień, dopasowanie kreacji do umiejscowienia i wykluczenia na poziomie konta. W symulatorze ręczne umiejscowienia jeszcze działają.</p>
        </div>
      </Section>
    </>
  );
}

const GROUP_HELP: Record<string, string> = {
  Kanały: "Duża widoczność reklam w kanałach.",
  "Relacje, status i rolki": "Pełnoekranowe, pionowe reklamy (zalecane 9:16).",
  Wiadomości: "Reklamy w skrzynce odbiorczej Messengera.",
  "Aplikacje i witryny": "Większy zasięg w zewnętrznych aplikacjach i witrynach (Audience Network).",
};

function GenderRadios({ id, value, onChange, error }: { id: string; value: Audience["gender"]; onChange: (g: Audience["gender"]) => void; error?: string }) {
  return (
    <Field label="Płeć" error={error}>
      <div className="ads-row">
        {(
          [
            ["all", "Wszyscy"],
            ["male", "Mężczyźni"],
            ["female", "Kobiety"],
          ] as const
        ).map(([g, label]) => (
          <Radio key={g} name={`${id}-gender`} label={label} checked={value === g} onChange={() => onChange(g)} />
        ))}
      </div>
    </Field>
  );
}

// ── Reklama ─────────────────────────────────────────────────────────────────

export function AdForm({ value: ad, onChange, issues, base, platform, scenario, campaign, adSet }: FormProps<Ad> & { adSet: AdSet }) {
  const [picker, setPicker] = useState<false | "all" | "image" | "video">(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);
  useDismiss(menuRef, menu, () => setMenu(false));
  const [params, setParams] = useState(false);
  const website = adSet.conversionLocation === "website";
  const set = (patch: Partial<Ad>) => onChange({ ...ad, ...patch });
  const igHandle = `@${scenario.client.name.toLowerCase().replace(/\s+/g, "")}`;

  return (
    <>
      <Section title="Nazwa reklamy" done={!!ad.name.trim()}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="ads-input" value={ad.name} onChange={(e) => set({ name: e.target.value })} aria-label="Nazwa reklamy" />
        </Field>
      </Section>

      <Section title="Tożsamość" done={!!ad.identity} tip="Strona na Facebooku i konto na Instagramie, w imieniu których wyświetla się reklama.">
        <Field label="Strona na Facebooku" error={errOf(issues, `${base}.identity`)}>
          <select className="ads-select" value={ad.identity} onChange={(e) => set({ identity: e.target.value })}>
            <option value="">Wybierz stronę</option>
            <option value={scenario.client.page}>{scenario.client.page}</option>
          </select>
        </Field>
        <Field label="Konto na Instagramie" hint="W symulatorze reklama zawsze używa konta na Instagramie połączonego ze stroną klienta.">
          <div className="ads-input ads-input--static">{igHandle}</div>
        </Field>
      </Section>

      <Section title="Konfiguracja reklamy" done>
        <Field label="Format">
          <div className="ads-stack">
            <Radio name={`${ad.id}-fmt`} label="Pojedynczy obraz lub film" help="Jeden obraz albo jeden film." checked={ad.format !== "carousel"} onChange={() => set({ format: formatOf(ad.media.slice(0, 1), false), media: ad.media.slice(0, 1) })} />
            <Radio name={`${ad.id}-fmt`} label="Karuzela" help="Od 2 do 10 przewijanych obrazów lub filmów, każdy z własnym linkiem." checked={ad.format === "carousel"} onChange={() => set({ format: "carousel" })} />
          </div>
        </Field>
      </Section>

      <Section title="Kreacja reklamy" done={ad.media.length > 0 && !!ad.primaryText.trim()} tip="Kreacja decyduje dziś, komu system pokaże reklamę. Pierwsze sekundy, pion na telefonie, styl treści zamiast spotu.">
        <Field label="Multimedia" error={errOf(issues, `${base}.media`)} warning={warnOf(issues, `${base}.media`)}>
          <div className="ads-media-list">
            {ad.media.map((m, i) => (
              <div key={`${m.id}-${i}`} className="ads-media-item">
                <MediaThumb media={m} className="ads-media-item__img" />
                <button type="button" className="ads-chip__x" aria-label="Usuń multimedia" onClick={() => set({ media: ad.media.filter((_, j) => j !== i) })}>
                  <Icon name="close" size={12} />
                </button>
              </div>
            ))}
            {ad.media.length ? (
              <button type="button" className="ads-btn" onClick={() => setPicker("all")}>
                <Icon name="pencil" size={14} /> Edytuj multimedia
              </button>
            ) : (
              <span className="ads-menu" ref={menuRef}>
                <button type="button" className="ads-btn ads-btn--soft" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                  Skonfiguruj kreację <Icon name="chevron" size={12} className="ads-rot90" />
                </button>
                {menu && (
                  <span className="ads-menu__list" role="menu">
                    <button type="button" role="menuitem" onClick={() => (setPicker("image"), setMenu(false))}>
                      <Icon name="ad" size={16} /> Reklama z obrazem
                    </button>
                    <button type="button" role="menuitem" onClick={() => (setPicker("video"), setMenu(false))}>
                      <Icon name="megaphone" size={16} /> Reklama wideo
                    </button>
                  </span>
                )}
              </span>
            )}
          </div>
        </Field>
        <Field label="Tekst główny" tip="Pierwsze ~125 znaków widać bez rozwijania. Najważniejsze na początek." error={errOf(issues, `${base}.primaryText`)} warning={warnOf(issues, `${base}.primaryText`)}>
          <textarea className="ads-input ads-textarea" rows={3} value={ad.primaryText} placeholder="Powiedz ludziom, o czym jest Twoja reklama" onChange={(e) => set({ primaryText: e.target.value })} />
          <Counter value={ad.primaryText} limit={platform.limits.primaryText} />
        </Field>
        <Field label="Nagłówek" warning={warnOf(issues, `${base}.headline`)}>
          <input className="ads-input" value={ad.headline} placeholder="Napisz krótki nagłówek" onChange={(e) => set({ headline: e.target.value })} />
          <Counter value={ad.headline} limit={platform.limits.headline} />
        </Field>
        <Field label="Opis" warning={warnOf(issues, `${base}.description`)}>
          <input className="ads-input" value={ad.description} placeholder="Dodaj dodatkowe szczegóły" onChange={(e) => set({ description: e.target.value })} />
          <Counter value={ad.description} limit={platform.limits.description} />
        </Field>
        <Field label="Wezwanie do działania" tip="Przycisk pod reklamą. Ma pasować do tego, co odbiorca ma zrobić.">
          <select className="ads-select" value={ad.cta} onChange={(e) => set({ cta: e.target.value })}>
            {platform.ctas.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Miejsce docelowe" done={!website || (!!ad.url && !errOf(issues, `${base}.url`))}>
        {website ? (
          <>
            <Field label="Adres URL witryny" error={errOf(issues, `${base}.url`)}>
              <input className="ads-input" type="url" value={ad.url} placeholder="https://www.example.com/page" onChange={(e) => set({ url: e.target.value.trim() })} />
            </Field>
            <Field label="Parametry adresu URL" tip="Parametry UTM dopisywane do adresu: dzięki nim Google Analytics wie, że wizyta przyszła z tej reklamy." warning={warnOf(issues, `${base}.urlParams`)}>
              <input className="ads-input" value={ad.urlParams} placeholder="klucz1=wartość1&klucz2=wartość2" onChange={(e) => set({ urlParams: e.target.value.trim() })} />
              <button type="button" className="ads-link" onClick={() => setParams(true)}>
                Utwórz parametr adresu URL
              </button>
            </Field>
          </>
        ) : (
          <p className="ads-muted">Ta lokalizacja konwersji nie kieruje do witryny{ad.url ? ", ale adres jest zapisany." : "."}</p>
        )}
      </Section>

      {picker && (
        <MediaPicker
          available={picker === "all" ? scenario.creatives : scenario.creatives.filter((id) => (creativeOf(id)?.kind === "video") === (picker === "video"))}
          selected={ad.media}
          multiple={ad.format === "carousel"}
          onClose={() => setPicker(false)}
          onDone={(media) => {
            set({ media, format: formatOf(media, ad.format === "carousel") });
            setPicker(false);
          }}
        />
      )}
      {params && <UrlParamsDialog value={ad.urlParams} campaignName={campaign.name} onClose={() => setParams(false)} onDone={(v) => (set({ urlParams: v }), setParams(false))} />}
    </>
  );
}

/** Format reklamy po wyborze multimediów: karuzela zostaje karuzelą, jeden film = „video”, reszta = „single”. */
function formatOf(media: MediaRef[], carousel: boolean): Ad["format"] {
  if (carousel) return "carousel";
  const m = media[0];
  const video = media.length === 1 && ((m.kind === "library" && creativeOf(m.id)?.kind === "video") || (m.kind === "upload" && m.declared.video));
  return video ? "video" : "single";
}
