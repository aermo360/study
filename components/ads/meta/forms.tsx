"use client";

import { useRef, useState } from "react";
import { creativeOf } from "@/lib/ads/creatives/library";
import { DEFAULT_PIN_KM, GEOS, INTERESTS, geoOf, interestOf } from "@/lib/ads/geo";
import { META_RADII } from "@/lib/ads/ui-options";
import type { Ad, AdSet, Audience, Budget, Campaign, Issue, MediaRef } from "@/lib/ads/model";
import { objectiveOf, type PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { MediaThumb } from "../creative/CreativeArt";
import type { Vars } from "@/lib/ads/i18n";
import { useTx } from "../i18n";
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
  const t = useTx();
  const b = value ?? { kind: "daily" as const, amount: 0 };
  return (
    <div className="ads-row">
      <select className="ads-select" value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as Budget["kind"] })} aria-label={t("Rodzaj budżetu")}>
        <option value="daily">{t("Budżet dzienny")}</option>
        <option value="lifetime">{t("Budżet całkowity")}</option>
      </select>
      <div className="ads-money">
        <input id={id} className="ads-input" type="number" min={0} step={1} value={b.amount || ""} onChange={(e) => onChange({ ...b, amount: Number(e.target.value) })} aria-label={t("Kwota budżetu")} />
        <span>zł</span>
      </div>
    </div>
  );
}

// ── Kampania ─────────────────────────────────────────────────────────────────

export function CampaignForm({ value: c, onChange, issues, platform, onChangeObjective }: FormProps<Campaign> & { onChangeObjective: () => void }) {
  const t = useTx();
  const objective = objectiveOf(platform, c.objective);
  const [showSpecial, setShowSpecial] = useState(c.specialCategories.length > 0);
  const bidHelp = platform.bidStrategies.find((b) => b.id === c.bidStrategy)?.help;
  return (
    <>
      <Section title={t("Nazwa kampanii")} done={!!c.name.trim()} tip={t("Nazwę widzisz tylko Ty i Twój zespół. Dobra konwencja: Klient | Cel | Okres, np. „Szprycha | Sprzedaż | BF 2026”.")}>
        <Field label="" error={errOf(issues, "name")}>
          <input className="ads-input" value={c.name} onChange={(e) => onChange({ ...c, name: e.target.value })} aria-label={t("Nazwa kampanii")} />
        </Field>
      </Section>

      <Section title={t("Szczegóły kampanii")} done={!!objective}>
        <dl className="ads-dl">
          <dt>{t("Typ zakupu")}</dt>
          <dd>{t("Aukcja")}</dd>
        </dl>
        <Field label={t("Cel kampanii")} tip={t("Cel to instrukcja dla algorytmu: system przyprowadzi dokładnie to, o co poprosisz.")} error={errOf(issues, "objective")}>
          <div className="ads-row ads-row--between">
            <span>{objective ? t(objective.label) : t("Nie wybrano")}</span>
            <button type="button" className="ads-link" onClick={onChangeObjective}>
              {t("Zmień cel")}
            </button>
          </div>
        </Field>
      </Section>

      <Section
        title={t("Budżet")}
        done={!errOf(issues, "budget")}
        tip={t("Budżet kampanii Advantage+ (dawniej CBO) to jeden budżet na całą kampanię: system sam przesuwa pieniądze do zestawów, które działają najlepiej.")}
        aside={c.campaignBudget ? <AdvantagePill /> : undefined}
      >
        <Field label={t("Strategia budżetu")} tip={t("Budżet zestawu reklam: każdy zestaw ma własną kwotę. Budżet kampanii Advantage+: jedna kwota, system rozdziela ją między zestawy.")}>
          <select
            className="ads-select"
            value={c.campaignBudget ? "campaign" : "adset"}
            onChange={(e) => {
              const on = e.target.value === "campaign";
              onChange({ ...c, campaignBudget: on, budget: on ? (c.budget ?? { kind: "daily", amount: 20 }) : c.budget });
            }}
          >
            <option value="adset">{t("Budżet zestawu reklam")}</option>
            <option value="campaign">{t("Budżet kampanii Advantage+")}</option>
          </select>
        </Field>
        {c.campaignBudget && (
          <Field label={t("Budżet kampanii")} error={errOf(issues, "budget")} hint={t("Budżet kampanii Advantage+ rozdziela pieniądze między zestawy reklam, które aktualnie się wyświetlają, żeby uzyskać więcej wyników.")}>
            <BudgetInput id="campaign-budget" value={c.budget} onChange={(b) => onChange({ ...c, budget: b })} />
          </Field>
        )}
        <Field
          label={t("Strategia określania stawek")}
          tip={t("Najwyższy wolumen = wydaj budżet i zdobądź jak najwięcej wyników. Pozostałe strategie kontrolują koszt, ale przy złej kwocie budżet nie zostanie wydany.")}
          error={errOf(issues, "bidStrategy")}
        >
          <select className="ads-select" value={c.bidStrategy} onChange={(e) => onChange({ ...c, bidStrategy: e.target.value })}>
            {platform.bidStrategies.map((b) => (
              <option key={b.id} value={b.id}>
                {t(b.label)}
              </option>
            ))}
          </select>
          <div className="ads-field__hint">{bidHelp ? t(bidHelp) : null}</div>
        </Field>
      </Section>

      <Section
        title={t("Kategorie reklam specjalnych")}
        tip={t("Reklamy kredytów, ofert pracy, mieszkań i polityki muszą być oznaczone. Wtedy targetowanie jest ograniczone (bez wieku, płci, małego promienia), żeby nie dyskryminować.")}
        aside={
          <label className="ads-row">
            <span className="ads-muted">{t("Pokaż kategorie")}</span>
            <Toggle
              label={t("Pokaż kategorie")}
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
        <p className="ads-muted">{t("Zadeklaruj, czy Twoje reklamy dotyczą produktów i usług finansowych, zatrudnienia, mieszkalnictwa, kwestii społecznych, wyborów lub polityki, żeby uniknąć odrzucenia reklam. Wymagania różnią się w zależności od kraju.")}</p>
        {(showSpecial || c.specialCategories.length > 0) && (
          <div className="ads-stack">
            {platform.specialCategories.map((o) => (
              <Check
                key={o.id}
                label={t(o.label)}
                help={o.help ? t(o.help) : undefined}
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
  const t = useTx();
  const tips: string[] = [];
  const sets = c.adSets.filter((s) => s.on);
  if (sets.some((s) => !s.placements.advantage)) tips.push(t("Włącz umiejscowienia Advantage+."));
  if (sets.some((s) => !s.audience.advantagePlus)) tips.push(t("Użyj grupy odbiorców Advantage+."));
  if (sets.length > 2 && !c.campaignBudget) tips.push(t("Przy wielu zestawach rozważ budżet kampanii Advantage+."));
  if (sets.some((s) => s.ads.filter((a) => a.on).length < 2)) tips.push(t("Dodaj co najmniej 2 reklamy w zestawie."));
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
          <strong>{t("Wynik kampanii")}</strong>
          <p className="ads-muted">{tips.length ? t("Masz zalecenia do sprawdzenia.") : t("Używasz zalecanej konfiguracji.")}</p>
        </div>
      </div>
      <div className="ads-row ads-row--between">
        <span>
          <Icon name="spark" size={13} /> {c.objective === "sales" ? t("Kampania sprzedażowa Advantage+") : t("Kampania Advantage+")}
        </span>
        <span className={`ads-adv${adv ? "" : " ads-adv--off"}`}>{adv ? t("Wł.") : t("Wył.")}</span>
      </div>
      {tips.length > 0 ? (
        <ul className="ads-tips">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      ) : (
        <p className="ads-muted">{t("Brak dodatkowych zaleceń.")}</p>
      )}
      <p className="ads-muted">{t("Wynik kampanii to podpowiedź Meta, a nie ocena zadania: zalecenia nie znają briefu klienta.")}</p>
    </div>
  );
}

// ── Zestaw reklam ───────────────────────────────────────────────────────────

function Locations({ value, onChange, error, warning }: { value: Audience["locations"]; onChange: (v: Audience["locations"]) => void; error?: string; warning?: string }) {
  const t = useTx();
  const [q, setQ] = useState("");
  const found = q.trim().length >= 2 ? GEOS.filter((g) => `${g.label} ${t(g.label)} ${g.hint} ${t(g.hint)}`.toLowerCase().includes(q.trim().toLowerCase()) && !value.some((v) => v.id === g.id)).slice(0, 8) : [];
  return (
    <Field label={t("Lokalizacje")} tip={t("Gdzie mieszkają albo ostatnio byli odbiorcy. Przy firmie lokalnej ustaw miasto z promieniem.")} error={error} warning={warning}>
      <div className="ads-chips">
        {value.map((l, i) => {
          const g = geoOf(l.id);
          return (
            <span key={`${l.id}-${i}`} className="ads-chip">
              <span>
                {g ? t(g.label) : l.id}
                <small> · {g ? t(g.hint) : ""}</small>
              </span>
              {(g?.kind === "city" || g?.kind === "address") && (
                <select
                  className="ads-select ads-select--mini"
                  aria-label={t("Promień wokół: {place}", { place: t(g.label) })}
                  value={l.radiusKm ?? (g.kind === "address" ? DEFAULT_PIN_KM : 0)}
                  onChange={(e) => onChange(value.map((x, j) => (j === i ? { id: x.id, ...(Number(e.target.value) ? { radiusKm: Number(e.target.value) } : {}) } : x)))}
                >
                  {g.kind === "city" && <option value={0}>{t("całe miasto")}</option>}
                  {META_RADII.map((r) => (
                    <option key={r} value={r}>
                      +{r} km
                    </option>
                  ))}
                </select>
              )}
              <button type="button" className="ads-chip__x" aria-label={t("Usuń {name}", { name: g ? t(g.label) : l.id })} onClick={() => onChange(value.filter((_, j) => j !== i))}>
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
          placeholder={t("Wyszukaj lokalizacje")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQ("");
            if (e.key !== "Enter" || !found[0]) return;
            e.preventDefault();
            onChange([...value, { id: found[0].id }]);
            setQ("");
          }}
          aria-label={t("Wyszukaj lokalizacje")}
        />
      </div>
      {q.trim().length >= 2 && found.length === 0 && <div className="ads-field__hint">{t("Brak pasujących lokalizacji (albo już są dodane).")}</div>}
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
                <strong>{t(g.label)}</strong> <small>{t(g.hint)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

function Interests({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) {
  const t = useTx();
  const [q, setQ] = useState("");
  const found = INTERESTS.filter((i) => !i.only && !value.includes(i.id) && (q.trim() === "" ? false : `${i.label} ${t(i.label)}`.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 8);
  return (
    <Field label={label} tip={t("Zainteresowania, dane demograficzne i zachowania. Każde dodane zainteresowanie poszerza grupę (LUB), a nie zawęża.")}>
      <div className="ads-chips">
        {value.map((id) => (
          <span key={id} className="ads-chip">
            <span>
              {interestOf(id) ? t(interestOf(id)!.label) : id}
              <small> · {interestOf(id) ? t(interestOf(id)!.path) : ""}</small>
            </span>
            <button type="button" className="ads-chip__x" aria-label={t("Usuń")} onClick={() => onChange(value.filter((x) => x !== id))}>
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="ads-search">
        <Icon name="search" size={14} />
        <input
          className="ads-input ads-input--bare"
          placeholder={t("Dodaj dane demograficzne, zainteresowania lub zachowania")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQ("");
            if (e.key !== "Enter" || !found[0]) return;
            e.preventDefault();
            onChange([...value, found[0].id]);
            setQ("");
          }}
          aria-label={t("Szukaj zainteresowań")}
        />
      </div>
      {q.trim() && found.length === 0 && <div className="ads-field__hint">{t("Brak pasujących pozycji (albo już są dodane).")}</div>}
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
                <strong>{t(i.label)}</strong> <small>{t(i.path)}</small>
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
  const t = useTx();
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
      <Section title={t("Nazwa zestawu reklam")} done={!!s.name.trim()}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="ads-input" value={s.name} onChange={(e) => onChange({ ...s, name: e.target.value })} aria-label={t("Nazwa zestawu reklam")} />
        </Field>
      </Section>

      <Section
        title={objective?.hiddenLocation ? t("Cel skuteczności") : t("Konwersja")}
        done={!has("conversionLocation") && !has("performanceGoal") && !has("pixel") && !has("event")}
        tip={t("Lokalizacja konwersji to miejsce, w którym ma się wydarzyć wynik. Cel skuteczności mówi systemowi, kogo dokładnie szukać.")}
      >
        {objective?.hiddenLocation && errOf(issues, `${base}.conversionLocation`) && (
          <div className="ads-field__msg ads-field__msg--error">
            <Icon name="error" size={14} /> {errOf(issues, `${base}.conversionLocation`)} {t("Zmień cel kampanii na poziomie kampanii.")}
          </div>
        )}
        {objective && !objective.hiddenLocation && (
          <Field label={t("Lokalizacja konwersji")} tip={t("Gdzie ma się wydarzyć wynik: na stronie, w formularzu, w rozmowie, przez telefon.")} error={errOf(issues, `${base}.conversionLocation`)} hint={location?.help ? t(location.help) : undefined}>
            <select
              className="ads-select"
              value={s.conversionLocation}
              onChange={(e) => {
                const l = objective.locations.find((x) => x.id === e.target.value)!;
                onChange({ ...s, conversionLocation: l.id, performanceGoal: l.goals[0]?.id ?? "", pixel: s.pixel || !!l.goals[0]?.needsPixel });
              }}
            >
              {!location && <option value="">{t("Wybierz lokalizację konwersji")}</option>}
              {objective.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {t(l.label)}
                </option>
              ))}
            </select>
          </Field>
        )}
        {location && (
          <Field label={t("Cel skuteczności")} tip={t("Np. maksymalizacja liczby konwersji albo wartości konwersji.")} error={errOf(issues, `${base}.performanceGoal`)} hint={goal?.help ? t(goal.help) : undefined}>
            <select className="ads-select" value={s.performanceGoal} onChange={(e) => onChange({ ...s, performanceGoal: e.target.value })}>
              {!goal && <option value="">{t("Wybierz cel skuteczności")}</option>}
              {location.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {t(g.label)}
                </option>
              ))}
            </select>
          </Field>
        )}
        {showPixel && (
          <>
            <Field label={goal?.needsPixel ? t("* Zbiór danych") : t("Zbiór danych (opcjonalnie)")} tip={t("Zbiór danych (piksel + Conversions API) zbiera zdarzenia ze strony, np. zakupy. Bez niego system nie wie, kto kupił.")} hint={t("Śledź działania, które ludzie wykonują w Twojej witrynie.")} error={errOf(issues, `${base}.pixel`)}>
              <select className="ads-select" value={s.pixel ? "pixel" : ""} onChange={(e) => onChange({ ...s, pixel: e.target.value === "pixel" })}>
                <option value="">{t("Wybierz zbiór danych")}</option>
                <option value="pixel">{t("Piksel: {client}", { client: scenario.client.name })}</option>
              </select>
            </Field>
            {s.pixel && (
              <Field label={goal?.needsPixel ? t("* Zdarzenie konwersji") : t("Zdarzenie konwersji")} hint={t("Działanie, które mają wykonać osoby po zobaczeniu Twoich reklam.")} error={errOf(issues, `${base}.event`)}>
                <select className="ads-select" value={s.event} onChange={(e) => onChange({ ...s, event: e.target.value })}>
                  <option value="">{t("Wybierz zdarzenie")}</option>
                  {platform.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {t(ev.label)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </>
        )}
      </Section>

      <Section title={t("Budżet i harmonogram")} done={!has("budget") && !has("start") && !has("end") && !has("bidAmount")} tip={t("Budżet dzienny = średnio tyle dziennie. Budżet całkowity = tyle na cały okres (wymaga daty zakończenia).")}>
        {campaign.campaignBudget ? (
          <Field label="" error={errOf(issues, `${base}.budget`)}>
            <p className="ads-muted">{t("Budżet ustawiasz na poziomie kampanii (Budżet kampanii Advantage+).")}</p>
          </Field>
        ) : (
          <Field label={t("Budżet")} error={errOf(issues, `${base}.budget`)}>
            <BudgetInput id={`${s.id}-budget`} value={s.budget} onChange={(b) => onChange({ ...s, budget: b })} />
          </Field>
        )}
        {needsBid && (
          <Field label={campaign.bidStrategy === "roas_goal" ? t("Docelowy ROAS") : campaign.bidStrategy === "bid_cap" ? t("Limit stawki") : t("Docelowy koszt na wynik")} error={errOf(issues, `${base}.bidAmount`)}>
            <div className="ads-money">
              <input className="ads-input" type="number" min={0} step={0.01} value={s.bidAmount ?? ""} onChange={(e) => onChange({ ...s, bidAmount: e.target.value ? Number(e.target.value) : null })} />
              <span>{campaign.bidStrategy === "roas_goal" ? "×" : "zł"}</span>
            </div>
          </Field>
        )}
        <div className="ads-row">
          <Field label={t("Data rozpoczęcia")} error={errOf(issues, `${base}.start`)}>
            <input className="ads-input" type="date" min={scenario.today} value={s.start} onChange={(e) => e.target.value && onChange({ ...s, start: e.target.value })} aria-label={t("Data rozpoczęcia")} />
          </Field>
          <Field label={t("Data zakończenia")} error={errOf(issues, `${base}.end`)}>
            <Check label={t("Ustaw datę zakończenia")} checked={s.end !== null} onChange={(v) => onChange({ ...s, end: v ? s.start : null })} />
            {s.end !== null && <input className="ads-input" type="date" min={s.start} value={s.end} onChange={(e) => e.target.value && onChange({ ...s, end: e.target.value })} aria-label={t("Data zakończenia")} />}
          </Field>
        </div>
        <p className="ads-muted">{t("Dziś w kalendarzu zadania: {date}.", { date: scenario.today })}</p>
      </Section>

      {a.advantagePlus ? (
        <>
          <Section title={t("Kontrola grupy odbiorców")} done={!has("audience.locations") && !has("audience.age")} tip={t("Twarde ograniczenia: reklama nigdy nie wyjdzie poza te ustawienia (lokalizacja, minimalny wiek).")}>
            <p className="ads-muted">{t("Ustaw kryteria określające, gdzie mogą się wyświetlać reklamy z tej kampanii.")}</p>
            <Locations value={a.locations} onChange={(locations) => setA({ locations })} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)} />
            {moreControls ? (
              <Field label={t("Minimalny wiek")} error={errOf(issues, `${base}.audience.age`)} warning={warnOf(issues, `${base}.audience.age`)}>
                <AgeSelect label={t("Minimalny wiek")} value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
              </Field>
            ) : (
              <button type="button" className="ads-link" onClick={() => setMoreControls(true)}>
                {t("Pokaż więcej opcji")} <Icon name="chevron" size={12} />
              </button>
            )}
          </Section>
          <Section title={t("Grupa odbiorców Advantage+")} done tip={t("Podajesz sugestie (wiek, zainteresowania), a system szuka szerzej, jeśli znajdzie tam lepsze wyniki.")}>
            <p className="ads-muted">{t("Nasza technologia reklamowa automatycznie znajduje odbiorców. Jeśli podasz sugestię, najpierw sprawdzimy osoby pasujące do tego profilu, a potem poszukamy szerzej.")}</p>
            {suggest ? (
              <div className="ads-suggest">
                <h4>{t("Sugestia grupy odbiorców")}</h4>
                <p className="ads-muted">{t("Dotrzemy do osób spoza tych ustawień, jeśli to prawdopodobnie poprawi wyniki.")}</p>
                <Field label={t("Wiek")}>
                  <div className="ads-row">
                    <AgeSelect label={t("Wiek od")} value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
                    <span>–</span>
                    <AgeSelect label={t("Wiek do")} max value={a.ageMax} onChange={(n) => setA({ ageMax: n, ageMin: Math.min(n, a.ageMin) })} />
                  </div>
                </Field>
                <GenderRadios id={s.id} value={a.gender} onChange={(gender) => setA({ gender })} error={errOf(issues, `${base}.audience.gender`)} />
                <Interests value={a.interests} onChange={(interests) => setA({ interests })} label={t("Szczegółowe opcje targetowania")} />
              </div>
            ) : (
              <button type="button" className="ads-btn" onClick={() => setSuggest(true)}>
                <Icon name="plus" size={14} /> {t("Sugestia grupy odbiorców (opcjonalnie)")}
              </button>
            )}
            <div className="ads-row ads-row--between ads-sep">
              <span />
              <button type="button" className="ads-link" onClick={() => setA({ advantagePlus: false })}>
                {t("Przełącz na pierwotne opcje grupy odbiorców")}
              </button>
            </div>
          </Section>
        </>
      ) : (
        <Section title={t("Grupa odbiorców")} done={!has("audience")} tip={t("Pierwotne opcje: system trzyma się dokładnie tych ustawień, nawet jeśli poza nimi byłoby taniej.")}>
          <p className="ads-muted">{t("Opcje pierwotnej grupy odbiorców: reklama trafi wyłącznie do osób spełniających te kryteria.")}</p>
          <Locations value={a.locations} onChange={(locations) => setA({ locations })} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)} />
          <Field label={t("Wiek")} error={errOf(issues, `${base}.audience.age`)} warning={warnOf(issues, `${base}.audience.age`)}>
            <div className="ads-row">
              <AgeSelect label={t("Wiek od")} value={a.ageMin} onChange={(n) => setA({ ageMin: n, ageMax: Math.max(n, a.ageMax) })} />
              <span>–</span>
              <AgeSelect label={t("Wiek do")} max value={a.ageMax} onChange={(n) => setA({ ageMax: n, ageMin: Math.min(n, a.ageMin) })} />
            </div>
          </Field>
          <GenderRadios id={s.id} value={a.gender} onChange={(gender) => setA({ gender })} error={errOf(issues, `${base}.audience.gender`)} />
          <Interests value={a.interests} onChange={(interests) => setA({ interests })} label={t("Szczegółowe opcje targetowania")} />
          <div className="ads-row ads-row--between ads-sep">
            <span />
            <button type="button" className="ads-link" onClick={() => setA({ advantagePlus: true })}>
              <Icon name="spark" size={13} /> {t("Przełącz na grupę odbiorców Advantage+")}
            </button>
          </div>
        </Section>
      )}

      <Section
        title={t("Umiejscowienia")}
        done={!has("placements")}
        aside={<AdvantagePill on={s.placements.advantage} />}
        tip={t("Miejsca, w których pokaże się reklama: kanały, relacje, rolki, wyniki wyszukiwania, aplikacje i witryny. Advantage+ pozwala systemowi wybrać najtańsze miejsca dla każdej kreacji.")}
      >
        <p className="ads-muted">{t("Automatycznie pokażemy reklamy w miejscach, w których ludzie najchętniej na nie reagują.")}</p>
        <div className="ads-stack">
          <Radio name={`${s.id}-pl`} label={t("Umiejscowienia Advantage+ (zalecane)")} help={t("System rozdziela budżet tam, gdzie reklama działa najlepiej.")} checked={s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: true } })} />
          <Radio name={`${s.id}-pl`} label={t("Ręczne umiejscowienia")} help={t("Sam wybierasz miejsca. Mniej miejsc = zwykle drożej.")} checked={!s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: false } })} />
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
                      label={t(g)}
                      help={groupHelp(g, t)}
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
                      label={t(p.label)}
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
            <Icon name="info" size={14} /> {t("Zmiany w ustawieniach umiejscowień")}
          </strong>
          <p>{t("Meta zapowiedziała (sierpień 2026), że wykluczanie umiejscowień w zestawie reklam zniknie. Zostaną reguły wartości umiejscowień, dopasowanie kreacji do umiejscowienia i wykluczenia na poziomie konta. W symulatorze ręczne umiejscowienia jeszcze działają.")}</p>
        </div>
      </Section>
    </>
  );
}

/** Opis grupy umiejscowień (nazwy grup z lib/ads/platforms/meta.ts). */
function groupHelp(group: string, t: (pl: string, vars?: Vars) => string): string | undefined {
  const help: Record<string, string> = {
    Kanały: t("Duża widoczność reklam w kanałach."),
    "Relacje, status i rolki": t("Pełnoekranowe, pionowe reklamy (zalecane 9:16)."),
    Wiadomości: t("Reklamy w skrzynce odbiorczej Messengera."),
    "Aplikacje i witryny": t("Większy zasięg w zewnętrznych aplikacjach i witrynach (Audience Network)."),
  };
  return help[group];
}

function GenderRadios({ id, value, onChange, error }: { id: string; value: Audience["gender"]; onChange: (g: Audience["gender"]) => void; error?: string }) {
  const t = useTx();
  return (
    <Field label={t("Płeć")} error={error}>
      <div className="ads-row">
        {(
          [
            ["all", t("Wszyscy")],
            ["male", t("Mężczyźni")],
            ["female", t("Kobiety")],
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
  const t = useTx();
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
      <Section title={t("Nazwa reklamy")} done={!!ad.name.trim()}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="ads-input" value={ad.name} onChange={(e) => set({ name: e.target.value })} aria-label={t("Nazwa reklamy")} />
        </Field>
      </Section>

      <Section title={t("Tożsamość")} done={!!ad.identity} tip={t("Strona na Facebooku i konto na Instagramie, w imieniu których wyświetla się reklama.")}>
        <Field label={t("Strona na Facebooku")} error={errOf(issues, `${base}.identity`)}>
          <select className="ads-select" value={ad.identity} onChange={(e) => set({ identity: e.target.value })}>
            <option value="">{t("Wybierz stronę")}</option>
            <option value={scenario.client.page}>{scenario.client.page}</option>
          </select>
        </Field>
        <Field label={t("Konto na Instagramie")} hint={t("W symulatorze reklama zawsze używa konta na Instagramie połączonego ze stroną klienta.")}>
          <div className="ads-input ads-input--static">{igHandle}</div>
        </Field>
      </Section>

      <Section title={t("Konfiguracja reklamy")} done>
        <Field label={t("Format")}>
          <div className="ads-stack">
            <Radio name={`${ad.id}-fmt`} label={t("Pojedynczy obraz lub film")} help={t("Jeden obraz albo jeden film.")} checked={ad.format !== "carousel"} onChange={() => set({ format: formatOf(ad.media.slice(0, 1), false), media: ad.media.slice(0, 1) })} />
            <Radio name={`${ad.id}-fmt`} label={t("Karuzela")} help={t("Od 2 do 10 przewijanych obrazów lub filmów, każdy z własnym linkiem.")} checked={ad.format === "carousel"} onChange={() => set({ format: "carousel" })} />
          </div>
        </Field>
      </Section>

      <Section title={t("Kreacja reklamy")} done={ad.media.length > 0 && !!ad.primaryText.trim()} tip={t("Kreacja decyduje dziś, komu system pokaże reklamę. Pierwsze sekundy, pion na telefonie, styl treści zamiast spotu.")}>
        <Field label={t("Multimedia")} error={errOf(issues, `${base}.media`)} warning={warnOf(issues, `${base}.media`)}>
          <div className="ads-media-list">
            {ad.media.map((m, i) => (
              <div key={`${m.id}-${i}`} className="ads-media-item">
                <MediaThumb media={m} className="ads-media-item__img" />
                <button type="button" className="ads-chip__x" aria-label={t("Usuń multimedia")} onClick={() => set({ media: ad.media.filter((_, j) => j !== i) })}>
                  <Icon name="close" size={12} />
                </button>
              </div>
            ))}
            {ad.media.length ? (
              <button type="button" className="ads-btn" onClick={() => setPicker("all")}>
                <Icon name="pencil" size={14} /> {t("Edytuj multimedia")}
              </button>
            ) : (
              <span className="ads-menu" ref={menuRef}>
                <button type="button" className="ads-btn ads-btn--soft" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                  {t("Skonfiguruj kreację")} <Icon name="chevron" size={12} className="ads-rot90" />
                </button>
                {menu && (
                  <span className="ads-menu__list" role="menu">
                    <button type="button" role="menuitem" onClick={() => (setPicker("image"), setMenu(false))}>
                      <Icon name="ad" size={16} /> {t("Reklama z obrazem")}
                    </button>
                    <button type="button" role="menuitem" onClick={() => (setPicker("video"), setMenu(false))}>
                      <Icon name="megaphone" size={16} /> {t("Reklama wideo")}
                    </button>
                  </span>
                )}
              </span>
            )}
          </div>
        </Field>
        <Field label={t("Tekst główny")} tip={t("Pierwsze ~125 znaków widać bez rozwijania. Najważniejsze na początek.")} error={errOf(issues, `${base}.primaryText`)} warning={warnOf(issues, `${base}.primaryText`)}>
          <textarea className="ads-input ads-textarea" rows={3} value={ad.primaryText} placeholder={t("Powiedz ludziom, o czym jest Twoja reklama")} onChange={(e) => set({ primaryText: e.target.value })} />
          <Counter value={ad.primaryText} limit={platform.limits.primaryText} />
        </Field>
        <Field label={t("Nagłówek")} warning={warnOf(issues, `${base}.headline`)}>
          <input className="ads-input" value={ad.headline} placeholder={t("Napisz krótki nagłówek")} onChange={(e) => set({ headline: e.target.value })} />
          <Counter value={ad.headline} limit={platform.limits.headline} />
        </Field>
        <Field label={t("Opis")} warning={warnOf(issues, `${base}.description`)}>
          <input className="ads-input" value={ad.description} placeholder={t("Dodaj dodatkowe szczegóły")} onChange={(e) => set({ description: e.target.value })} />
          <Counter value={ad.description} limit={platform.limits.description} />
        </Field>
        <Field label={t("Wezwanie do działania")} tip={t("Przycisk pod reklamą. Ma pasować do tego, co odbiorca ma zrobić.")}>
          <select className="ads-select" value={ad.cta} onChange={(e) => set({ cta: e.target.value })}>
            {platform.ctas.map((o) => (
              <option key={o.id} value={o.id}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title={t("Miejsce docelowe")} done={!website || (!!ad.url && !errOf(issues, `${base}.url`))}>
        {website ? (
          <>
            <Field label={t("Adres URL witryny")} error={errOf(issues, `${base}.url`)}>
              <input className="ads-input" type="url" value={ad.url} placeholder="https://www.example.com/page" onChange={(e) => set({ url: e.target.value.trim() })} />
            </Field>
            <Field label={t("Parametry adresu URL")} tip={t("Parametry UTM dopisywane do adresu: dzięki nim Google Analytics wie, że wizyta przyszła z tej reklamy.")} warning={warnOf(issues, `${base}.urlParams`)}>
              <input className="ads-input" value={ad.urlParams} placeholder={t("klucz1=wartość1&klucz2=wartość2")} onChange={(e) => set({ urlParams: e.target.value.trim() })} />
              <button type="button" className="ads-link" onClick={() => setParams(true)}>
                {t("Utwórz parametr adresu URL")}
              </button>
            </Field>
          </>
        ) : (
          <p className="ads-muted">{ad.url ? t("Ta lokalizacja konwersji nie kieruje do witryny, ale adres jest zapisany.") : t("Ta lokalizacja konwersji nie kieruje do witryny.")}</p>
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
