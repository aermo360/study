"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { creativeOf, libraryAspect } from "@/lib/ads/creatives/library";
import { GEOS, INTERESTS, LANGUAGES, geoOf, interestOf } from "@/lib/ads/geo";
import type { Ad, AdSet, Audience, Budget, Campaign, DeviceOs, Issue } from "@/lib/ads/model";
import { ALL_HOURS, PLACEMENT_HELP, TIKTOK_MIN_CAMPAIGN_DAILY, TIKTOK_MIN_DAILY } from "@/lib/ads/platforms/tiktok";
import type { Geo, Interest } from "@/lib/ads/geo";
import { objectiveOf, type PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";
import { MediaPicker } from "../meta/MediaPicker";
import { UrlParamsDialog } from "../meta/UrlParamsDialog";
import { Check, Field, Icon, InfoTip, Radio, Toggle } from "../ui";
import { DaypartGrid } from "./Dayparting";
import { AGE_BANDS, slugHandle } from "./labels";
import { Unavailable, useEscape } from "./menu";

export type FormProps<T> = { value: T; onChange: (v: T) => void; issues: Issue[]; base: string; platform: PlatformDef; scenario: PublicScenario; campaign: Campaign };

const find = (issues: Issue[], path: string, level: Issue["level"]) => issues.find((i) => i.path === path && i.level === level)?.message;
const errOf = (issues: Issue[], path: string) => find(issues, path, "error");
const warnOf = (issues: Issue[], path: string) => find(issues, path, "warning");

/** Kwoty w granicach, które przyjmuje zapis szkicu (ujemna albo absurdalna liczba blokowałaby autozapis). */
const amount = (raw: string, max: number) => Math.min(max, Math.max(0, Number(raw) || 0));

/** Komunikat błędu lub ostrzeżenia poza polem formularza (np. dotyczący całej kampanii). */
function Msg({ issues, path }: { issues: Issue[]; path: string }) {
  const e = errOf(issues, path);
  const w = warnOf(issues, path);
  if (!e && !w) return null;
  return (
    <div className={`ads-field__msg ads-field__msg--${e ? "error" : "warn"}`}>
      <Icon name={e ? "error" : "warn"} size={14} /> {e ?? w}
    </div>
  );
}

/** Biała karta sekcji z szarym odstępem, jak w kreatorze TikToka. */
export function Card({ title, sub, tip, children, aside }: { title: string; sub?: ReactNode; tip?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="tt-card">
      <header className="tt-card__head">
        <h3>
          {title}
          {tip && <InfoTip>{tip}</InfoTip>}
        </h3>
        {aside}
      </header>
      {sub && <p className="tt-card__sub">{sub}</p>}
      <div className="tt-card__body">{children}</div>
    </section>
  );
}

/** Przyciski segmentowe (Wszyscy / Mężczyźni / Kobiety, Android / iOS, Cały dzień / Wybrane godziny). */
function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tt-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "is-on" : ""} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function BudgetInput({ value, onChange, id, min }: { value: Budget | null; onChange: (b: Budget) => void; id: string; min: number }) {
  const t = useTx();
  const b = value ?? { kind: "daily" as const, amount: 0 };
  return (
    <div className="ads-row">
      <select className="tt-select" value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as Budget["kind"] })} aria-label={t("Rodzaj budżetu")}>
        <option value="daily">{t("Dzienny")}</option>
        <option value="lifetime">{t("Całkowity")}</option>
      </select>
      <div className="tt-money">
        <input id={id} className="tt-input" type="number" min={0} max={1_000_000} step={1} value={b.amount || ""} placeholder={t("Co najmniej {min}", { min })} onChange={(e) => onChange({ ...b, amount: amount(e.target.value, 1_000_000) })} aria-label={t("Kwota budżetu")} />
        <span>PLN</span>
      </div>
    </div>
  );
}

// ── Kampania ─────────────────────────────────────────────────────────────────

export function CampaignForm({ value: c, onChange, issues, platform, onChangeObjective }: FormProps<Campaign> & { onChangeObjective: () => void }) {
  const t = useTx();
  const objective = objectiveOf(platform, c.objective);
  return (
    <>
      {(errOf(issues, "adSets") || warnOf(issues, "adSets")) && (
        <Card title={t("Stan kampanii")}>
          <Msg issues={issues} path="adSets" />
          {!c.on && (
            <button type="button" className="tt-btn tt-btn--outline" onClick={() => onChange({ ...c, on: true })}>
              {t("Włącz kampanię")}
            </button>
          )}
        </Card>
      )}
      <Card title={t("Cel reklamowy")}>
        <div className="ads-row ads-row--between">
          <strong>{objective ? t(objective.label) : t("Nie wybrano")}</strong>
          <button type="button" className="tt-link" onClick={onChangeObjective}>
            {t("Zmień cel")}
          </button>
        </div>
        {errOf(issues, "objective") && <div className="ads-field__msg ads-field__msg--error">{errOf(issues, "objective")}</div>}
        <p className="ads-muted">{t("Typ kampanii: ręczna. (Kampanie Smart+ w nowym przepływie z 2026 r. nie są odtworzone w symulatorze.)")}</p>
      </Card>

      <Card title={t("Nazwa kampanii")}>
        <Field label="" error={errOf(issues, "name")}>
          <input className="tt-input" value={c.name} maxLength={200} placeholder={t("Np. Kropka | Sprzedaż | 01.2027")} onChange={(e) => onChange({ ...c, name: e.target.value })} aria-label={t("Nazwa kampanii")} />
        </Field>
      </Card>

      <Card title={t("Ustawienia kampanii")} tip={t("Kategorie reklam specjalnych dotyczą kredytów, ofert pracy i nieruchomości: wtedy targetowanie jest ograniczone (bez wieku i płci).")}>
        <Field label={t("Kategorie reklam specjalnych")} hint={t("Zaznacz, jeśli reklamujesz kredyty, oferty pracy lub nieruchomości. Przy kierowaniu na USA i Kanadę to obowiązkowe.")}>
          <div className="ads-stack">
            {platform.specialCategories.map((o) => (
              <Check
                key={o.id}
                label={t(o.label)}
                help={o.help && t(o.help)}
                checked={c.specialCategories.includes(o.id)}
                onChange={(v) => onChange({ ...c, specialCategories: v ? [...c.specialCategories, o.id] : c.specialCategories.filter((x) => x !== o.id) })}
              />
            ))}
          </div>
        </Field>
        <div className="tt-switchrow">
          <Toggle
            label={t("Optymalizacja budżetu kampanii")}
            on={c.campaignBudget}
            onChange={(on) => onChange({ ...c, campaignBudget: on, budget: on ? (c.budget ?? { kind: "daily", amount: 0 }) : c.budget })}
          />
          <span>
            <strong>{t("Optymalizacja budżetu kampanii")}</strong>
            <InfoTip>{t("Jeden budżet na całą kampanię (CBO, Campaign Budget Optimization): system sam przesuwa pieniądze do grup reklam, które działają najlepiej. Minimum {min} zł dziennie.", { min: TIKTOK_MIN_CAMPAIGN_DAILY })}</InfoTip>
          </span>
        </div>
        {c.campaignBudget && (
          <Field label={t("Budżet kampanii")} error={errOf(issues, "budget")}>
            <BudgetInput id="tt-campaign-budget" value={c.budget} min={TIKTOK_MIN_CAMPAIGN_DAILY} onChange={(b) => onChange({ ...c, budget: b })} />
          </Field>
        )}
      </Card>
    </>
  );
}

// ── Grupa reklam ─────────────────────────────────────────────────────────────

/**
 * Wyszukiwarka z listą podpowiedzi (lokalizacje, zainteresowania). Lista otwiera się po wejściu w pole (także bez
 * wpisywania), zamyka po wyjściu z pola, kliknięciu obok albo klawiszem Escape. Enter dodaje pierwszą pozycję,
 * strzałki przechodzą po liście.
 */
function SearchPick<T extends { id: string; label: string }>({ label, placeholder, search, onPick, render, full }: { label: string; placeholder: string; search: (q: string) => T[]; onPick: (x: T) => void; render: (x: T) => ReactNode; full?: string }) {
  const t = useTx();
  const list = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const found = open ? search(q.trim().toLowerCase()) : [];
  const pick = (x: T) => (onPick(x), setQ(""));
  const move = (from: HTMLElement, dir: 1 | -1) => {
    const all = [...(from.closest(".tt-pick")?.querySelectorAll<HTMLElement>("input, li button") ?? [])];
    all[all.indexOf(from) + dir]?.focus();
  };
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.currentTarget, e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      if (q) setQ("");
      else setOpen(false);
    }
  };
  return (
    <div className="tt-pick" onFocus={() => setOpen(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOpen(false)}>
      <div className="tt-search tt-search--wide">
        <Icon name="search" size={14} />
        <input
          className="tt-input tt-input--bare"
          placeholder={full ?? placeholder}
          disabled={!!full}
          value={q}
          onChange={(e) => (setQ(e.target.value), setOpen(true))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && found[0]) {
              e.preventDefault();
              pick(found[0]);
            } else keys(e);
          }}
          aria-label={label}
          aria-expanded={found.length > 0}
          aria-controls={list}
          aria-autocomplete="list"
          role="combobox"
        />
      </div>
      {found.length > 0 && (
        <ul id={list} className="ads-dropdown" role="listbox" aria-label={label}>
          {found.map((x) => (
            <li key={x.id}>
              <button type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)} onKeyDown={keys}>
                {render(x)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && q.trim() && found.length === 0 && <p className="ads-dropdown tt-pick__empty">{t("Brak wyników dla „{q}”.", { q: q.trim() })}</p>}
    </div>
  );
}

function Locations({ value, onChange, error, warning }: { value: Audience["locations"]; onChange: (v: Audience["locations"]) => void; error?: string; warning?: string }) {
  const t = useTx();
  return (
    <Field label={t("Lokalizacja")} tip={t("Gdzie mieszkają odbiorcy. Przy sklepie z wysyłką w całym kraju zostaw kraj.")} error={error} warning={warning}>
      <div className="tt-chipbox">
        {value.length === 0 && <span className="ads-muted">{t("Brak lokalizacji")}</span>}
        {value.map((l, i) => {
          const g = geoOf(l.id);
          return (
            <span key={`${l.id}-${i}`} className="tt-chip">
              {t(g?.label ?? l.id)}
              <button type="button" className="tt-chip__x" aria-label={t("Usuń lokalizację: {name}", { name: t(g?.label ?? l.id) })} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Icon name="close" size={11} />
              </button>
            </span>
          );
        })}
        {value.length > 1 && (
          <button type="button" className="tt-link" onClick={() => onChange([])}>
            {t("Wyczyść wszystko")}
          </button>
        )}
      </div>
      <SearchPick<Geo>
        label={t("Wyszukaj lokalizacje")}
        placeholder={t("Wyszukaj lub wybierz lokalizacje")}
        full={value.length >= 25 ? t("Osiągnięto limit 25 lokalizacji") : undefined}
        search={(q) => GEOS.filter((g) => g.kind !== "address" && !value.some((v) => v.id === g.id) && (!q || g.label.toLowerCase().includes(q) || t(g.label).toLowerCase().includes(q))).slice(0, 8)}
        onPick={(g) => onChange([...value, { id: g.id }])}
        render={(g) => (
          <>
            <strong>{t(g.label)}</strong> <small>{t(g.hint)}</small>
          </>
        )}
      />
    </Field>
  );
}

/** Pasma wieku: zaznaczony jest ciągły przedział (model trzyma wiek od–do). */
function AgeBands({ a, onChange, error, warning }: { a: Audience; onChange: (p: Partial<Audience>) => void; error?: string; warning?: string }) {
  const t = useTx();
  const isOn = (b: (typeof AGE_BANDS)[number]) => b.min >= a.ageMin && b.max <= a.ageMax;
  const click = (i: number) => {
    const b = AGE_BANDS[i];
    const on = AGE_BANDS.map(isOn);
    const first = on.indexOf(true);
    const last = on.lastIndexOf(true);
    if (!on[i]) return onChange({ ageMin: Math.min(a.ageMin, b.min), ageMax: Math.max(a.ageMax, b.max) });
    if (i === first && i !== last) return onChange({ ageMin: AGE_BANDS[i + 1].min });
    if (i === last && i !== first) return onChange({ ageMax: AGE_BANDS[i - 1].max });
    // Środek przedziału albo jedyne pasmo: zostaw samo to pasmo.
    return onChange({ ageMin: b.min, ageMax: b.max });
  };
  return (
    <Field label={t("Wiek")} error={error} warning={warning} hint={t("Zaznaczasz przedział od–do. Klik w zaznaczone pasmo na brzegu zawęża przedział.")}>
      <div className="tt-seg tt-seg--multi" role="group" aria-label={t("Wiek")}>
        {AGE_BANDS.map((b, i) => (
          <button key={b.label} type="button" aria-pressed={isOn(b)} className={isOn(b) ? "is-on" : ""} onClick={() => click(i)}>
            {b.label}
          </button>
        ))}
      </div>
    </Field>
  );
}

function Interests({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTx();
  return (
    <Field label={t("Zainteresowania i zachowania")} tip={t("Zainteresowania (stałe tematy) i zachowania (z jakimi filmami i hasztagami ktoś wchodził w interakcję w ostatnich 7 lub 15 dniach). Każda pozycja poszerza grupę (LUB).")}>
      <div className="tt-chipbox">
        {value.length === 0 && <span className="ads-muted">{t("Brak: algorytm szuka szeroko")}</span>}
        {value.map((id) => (
          <span key={id} className="tt-chip">
            {t(interestOf(id)?.label ?? id)}
            <small> · {t(interestOf(id)?.path.split(" › ")[0] ?? "")}</small>
            <button type="button" className="tt-chip__x" aria-label={t("Usuń: {name}", { name: t(interestOf(id)?.label ?? id) })} onClick={() => onChange(value.filter((x) => x !== id))}>
              <Icon name="close" size={11} />
            </button>
          </span>
        ))}
        {value.length > 1 && (
          <button type="button" className="tt-link" onClick={() => onChange([])}>
            {t("Wyczyść wszystko")}
          </button>
        )}
      </div>
      <SearchPick<Interest>
        label={t("Szukaj zainteresowań i zachowań")}
        placeholder={t("Szukaj zainteresowań, filmów, twórców")}
        full={value.length >= 30 ? t("Osiągnięto limit 30 pozycji") : undefined}
        search={(q) => INTERESTS.filter((i) => (!i.only || i.only === "tiktok") && !value.includes(i.id) && (!q || [i.label, i.path, t(i.label), t(i.path)].some((x) => x.toLowerCase().includes(q)))).slice(0, 10)}
        onPick={(i) => onChange([...value, i.id])}
        render={(i) => (
          <>
            <strong>{t(i.label)}</strong> <small>{t(i.path)}</small>
          </>
        )}
      />
    </Field>
  );
}

function Collapsible({ title, children, open: initial = true }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="tt-collapse">
      <button type="button" className="tt-collapse__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="chevron" size={13} className={open ? "ads-rot90" : ""} /> {title}
      </button>
      {open && <div className="tt-collapse__body">{children}</div>}
    </div>
  );
}

const TILE: Record<string, string> = { tiktok: "T", global_app_bundle: "G", pangle: "P" };

/** `onBidStrategy`: strategia stawek jest w modelu na kampanii, a w TikToku ustawia się ją w grupie reklam. */
export function AdGroupForm({ value: s, onChange, issues, base, platform, scenario, campaign, onBidStrategy }: FormProps<AdSet> & { onBidStrategy: (id: string) => void }) {
  const t = useTx();
  const objective = objectiveOf(platform, campaign.objective);
  const location = objective?.locations.find((l) => l.id === s.conversionLocation);
  const goal = location?.goals.find((g) => g.id === s.performanceGoal);
  const a = s.audience;
  const setA = (patch: Partial<Audience>) => onChange({ ...s, audience: { ...a, ...patch } });
  const needsBid = campaign.bidStrategy === "cost_cap" || campaign.bidStrategy === "bid_cap" || campaign.bidStrategy === "roas_goal";
  const showPixel = goal?.needsPixel || s.conversionLocation === "website";
  const daypart = s.dayparting ?? null;

  return (
    <>
      <Card title={t("Nazwa grupy reklam")}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="tt-input" value={s.name} maxLength={200} onChange={(e) => onChange({ ...s, name: e.target.value })} aria-label={t("Nazwa grupy reklam")} />
        </Field>
        <Msg issues={issues} path={`${base}.ads`} />
      </Card>

      {objective && !objective.hiddenLocation && (
        <Card title={t("Lokalizacja optymalizacji")} sub={t("Wybierz, dokąd chcesz kierować ruch.")}>
          <div className="ads-stack">
            {objective.locations.map((l) => (
              <Radio
                key={l.id}
                name={`${s.id}-loc`}
                label={t(l.label)}
                help={l.help && t(l.help)}
                checked={s.conversionLocation === l.id}
                onChange={() => onChange({ ...s, conversionLocation: l.id, performanceGoal: l.goals[0]?.id ?? "", pixel: s.pixel || !!l.goals[0]?.needsPixel })}
              />
            ))}
          </div>
          {errOf(issues, `${base}.conversionLocation`) && <div className="ads-field__msg ads-field__msg--error">{errOf(issues, `${base}.conversionLocation`)}</div>}
        </Card>
      )}

      <Card title={t("Umiejscowienia")} tip={t("Gdzie pokaże się reklama: kanał TikToka (Dla Ciebie), Global App Bundle (np. CapCut) albo TikTok Ad Network (dawniej Pangle, sieć aplikacji partnerskich). Dwie ostatnie nie działają przy kierowaniu na UE.")}>
        <div className="ads-stack">
          <Radio name={`${s.id}-pl`} label={t("Automatyczne umiejscowienie")} help={t("Automatycznie pokazuj reklamy we wszystkich obsługiwanych umiejscowieniach.")} checked={s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: true } })} />
          <Radio name={`${s.id}-pl`} label={t("Wybierz umiejscowienie")} help={t("Ręcznie wybierz umiejscowienia.")} checked={!s.placements.advantage} onChange={() => onChange({ ...s, placements: { advantage: false, selected: s.placements.selected.length ? s.placements.selected : ["tiktok"] } })} />
        </div>
        {!s.placements.advantage && (
          <div className="tt-placements">
            {platform.placements.map((p) => {
              const on = s.placements.selected.includes(p.id);
              return (
                <label key={p.id} className={`tt-placement${on ? " is-on" : ""}`}>
                  <Check checked={on} label="" onChange={(v) => onChange({ ...s, placements: { ...s.placements, selected: v ? [...s.placements.selected, p.id] : s.placements.selected.filter((x) => x !== p.id) } })} />
                  <span className={`tt-tile tt-tile--${p.id}`} aria-hidden>
                    {TILE[p.id]}
                  </span>
                  <span>
                    <strong>{p.label}</strong>
                    {p.id === "global_app_bundle" && <span className="tt-tag">{t("Obsługiwane przez TikTok Ad Network")}</span>}
                    <small>{PLACEMENT_HELP[p.id] && t(PLACEMENT_HELP[p.id])}</small>
                  </span>
                </label>
              );
            })}
            {errOf(issues, `${base}.placements`) && <div className="ads-field__msg ads-field__msg--error">{errOf(issues, `${base}.placements`)}</div>}
          </div>
        )}
      </Card>

      <Card title={t("Targetowanie")} tip={t("Automatyczne targetowanie: system sam szuka odbiorców na podstawie kreacji i danych z piksela. Własne: trzymasz się dokładnie swoich ustawień.")}>
        <div className="ads-stack">
          <Radio name={`${s.id}-tg`} label={t("Automatyczne targetowanie (zalecane)")} help={t("Lokalizację i wiek podajesz, resztę system dobiera sam.")} checked={a.advantagePlus} onChange={() => setA({ advantagePlus: true })} />
          <Radio name={`${s.id}-tg`} label={t("Własne targetowanie")} help={t("Demografia, zainteresowania, zachowania i urządzenia według Twoich ustawień.")} checked={!a.advantagePlus} onChange={() => setA({ advantagePlus: false })} />
        </div>
        <Collapsible title={t("Demografia")}>
          <Locations value={a.locations} onChange={(locations) => setA({ locations })} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)} />
          <AgeBands a={a} onChange={setA} error={errOf(issues, `${base}.audience.age`)} warning={warnOf(issues, `${base}.audience.age`)} />
          <Field label={t("Płeć")} error={errOf(issues, `${base}.audience.gender`)}>
            <Segmented
              label={t("Płeć")}
              value={a.gender}
              onChange={(gender) => setA({ gender })}
              options={[
                ["all", t("Wszyscy")],
                ["male", t("Mężczyźni")],
                ["female", t("Kobiety")],
              ]}
            />
          </Field>
          <Field label={t("Języki")} hint={t("Język ustawiony w aplikacji TikTok. Bez wyboru: wszystkie języki. W Polsce prawie wszyscy mają polski; sam angielski czy ukraiński mocno zawęża grupę.")}>
            <div className="tt-chipbox" role="group" aria-label={t("Języki")}>
              <button type="button" className={`tt-chip${!(a.languages?.length) ? " is-on" : ""}`} aria-pressed={!(a.languages?.length)} onClick={() => setA({ languages: undefined })}>
                {t("Wszystkie")}
              </button>
              {LANGUAGES.map((l) => {
                const on = a.languages?.includes(l.id) ?? false;
                return (
                  <button
                    key={l.id}
                    type="button"
                    className={`tt-chip${on ? " is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => {
                      const next = on ? (a.languages ?? []).filter((x) => x !== l.id) : [...(a.languages ?? []), l.id];
                      setA({ languages: next.length ? next : undefined });
                    }}
                  >
                    {t(l.label)}
                  </button>
                );
              })}
            </div>
          </Field>
        </Collapsible>
        {!a.advantagePlus && (
          <>
            <Collapsible title={t("Zainteresowania i zachowania")} open={a.interests.length > 0}>
              <Interests value={a.interests} onChange={(interests) => setA({ interests })} />
            </Collapsible>
            <Collapsible title={t("Urządzenie")} open={(s.devices ?? "all") !== "all"}>
              <Field label={t("System operacyjny")} hint={t("W Polsce ok. 60% użytkowników ma Androida.")}>
                <Segmented<DeviceOs>
                  label={t("System operacyjny")}
                  value={s.devices ?? "all"}
                  onChange={(devices) => onChange({ ...s, devices })}
                  options={[
                    ["all", t("Wszystkie")],
                    ["android", "Android"],
                    ["ios", "iOS"],
                  ]}
                />
              </Field>
              <Field label={t("Typ połączenia")}>
                <span className="ads-muted">{t("Wszystkie (Wi-Fi, 4G, 5G)")}</span>
              </Field>
            </Collapsible>
          </>
        )}
      </Card>

      <Card title={t("Budżet i harmonogram")}>
        {campaign.campaignBudget ? (
          <Field label={t("Budżet")}>
            <span>
              {campaign.budget?.kind === "lifetime"
                ? t("Używa budżetu kampanii: całkowity {amount} PLN", { amount: campaign.budget?.amount ?? 0 })
                : t("Używa budżetu kampanii: dzienny {amount} PLN", { amount: campaign.budget?.amount ?? 0 })}
            </span>
          </Field>
        ) : (
          <Field label={t("Budżet")} error={errOf(issues, `${base}.budget`)} hint={t("Minimalny budżet dzienny grupy reklam: {min} PLN.", { min: TIKTOK_MIN_DAILY })}>
            <BudgetInput id={`${s.id}-budget`} value={s.budget} min={TIKTOK_MIN_DAILY} onChange={(b) => onChange({ ...s, budget: b })} />
          </Field>
        )}
        <Field label={t("Harmonogram")} error={errOf(issues, `${base}.start`) ?? errOf(issues, `${base}.end`)}>
          <div className="ads-stack">
            <Radio name={`${s.id}-sch`} label={t("Ustaw czas rozpoczęcia i emituj grupę reklam bez końca")} checked={s.end === null} onChange={() => onChange({ ...s, end: null })} />
            <Radio name={`${s.id}-sch`} label={t("Ustaw czas rozpoczęcia i zakończenia")} checked={s.end !== null} onChange={() => onChange({ ...s, end: s.end ?? s.start })} />
          </div>
          <div className="ads-row">
            <input className="tt-input tt-input--date" type="date" required value={s.start} onChange={(e) => e.target.value && onChange({ ...s, start: e.target.value })} aria-label={t("Data rozpoczęcia")} />
            {s.end !== null && (
              <>
                <span>–</span>
                <input className="tt-input tt-input--date" type="date" required min={s.start} value={s.end} onChange={(e) => e.target.value && onChange({ ...s, end: e.target.value })} aria-label={t("Data zakończenia")} />
              </>
            )}
          </div>
          <span className="ads-field__hint">{t("Emisja według strefy czasowej konta (UTC+01:00, Warszawa). Dziś w kalendarzu zadania: {today}.", { today: scenario.today })}</span>
        </Field>
        <Field label="Dayparting" tip={t("Wybór godzin i dni emisji. Najwięcej osób ogląda TikToka wieczorem, ale sam wieczór to za wąsko: zawężanie godzin podnosi koszt wyświetleń.")} error={errOf(issues, `${base}.dayparting`)} warning={warnOf(issues, `${base}.dayparting`)}>
          <Segmented
            label="Dayparting"
            value={daypart ? "custom" : "all"}
            onChange={(v) => onChange({ ...s, dayparting: v === "all" ? null : daypart ?? ALL_HOURS })}
            options={[
              ["all", t("Cały dzień")],
              ["custom", t("Wybierz konkretne godziny")],
            ]}
          />
          {daypart && <DaypartGrid value={daypart} onChange={(dayparting) => onChange({ ...s, dayparting })} />}
        </Field>
      </Card>

      <Card title={t("Optymalizacja i stawki")} tip={t("Cel optymalizacji mówi systemowi, kogo szukać. Strategia stawek mówi, ile może zapłacić za wynik.")}>
        {objective?.hiddenLocation && <Msg issues={issues} path={`${base}.conversionLocation`} />}
        {location && (
          <Field label={t("Cel optymalizacji")} error={errOf(issues, `${base}.performanceGoal`)} hint={goal?.help && t(goal.help)}>
            <select className="tt-select tt-select--wide" aria-label={t("Cel optymalizacji")} value={s.performanceGoal} onChange={(e) => onChange({ ...s, performanceGoal: e.target.value })}>
              {!goal && <option value="">{t("Wybierz cel optymalizacji")}</option>}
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
            <Field label={goal?.needsPixel ? t("Piksel TikTok") : t("Piksel TikTok (opcjonalnie)")} tip={t("Piksel TikTok (i Events API) zbiera zdarzenia ze strony, np. ukończone płatności. Bez niego system nie wie, kto kupił.")} error={errOf(issues, `${base}.pixel`)}>
              <select className="tt-select tt-select--wide" aria-label={t("Piksel TikTok")} value={s.pixel ? "pixel" : ""} onChange={(e) => onChange({ ...s, pixel: e.target.value === "pixel" })}>
                <option value="">{t("Wybierz piksel")}</option>
                <option value="pixel">{t("Piksel: {client}", { client: scenario.client.name })}</option>
              </select>
            </Field>
            {s.pixel && (
              <Field label={t("Zdarzenie optymalizacji")} error={errOf(issues, `${base}.event`)}>
                <select className="tt-select tt-select--wide" aria-label={t("Zdarzenie optymalizacji")} value={s.event} onChange={(e) => onChange({ ...s, event: e.target.value })}>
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
        <Field label={t("Strategia określania stawek")} error={errOf(issues, `${base}.bidStrategy`)} hint={t("W symulatorze strategia jest wspólna dla wszystkich grup reklam w kampanii.")}>
          <div className="ads-stack">
            {platform.bidStrategies.map((b) => (
              <Radio key={b.id} name={`${s.id}-bid`} label={t(b.label)} help={b.help && t(b.help)} checked={campaign.bidStrategy === b.id} onChange={() => onBidStrategy(b.id)} />
            ))}
          </div>
        </Field>
        {needsBid && (
          <Field label={campaign.bidStrategy === "roas_goal" ? t("Minimalny ROAS") : campaign.bidStrategy === "bid_cap" ? t("Limit stawki") : t("Limit kosztów (na wynik)")} error={errOf(issues, `${base}.bidAmount`)}>
            <div className="tt-money">
              <input className="tt-input" type="number" min={0} max={100_000} step={0.01} value={s.bidAmount ?? ""} onChange={(e) => onChange({ ...s, bidAmount: e.target.value ? amount(e.target.value, 100_000) : null })} aria-label={t("Kwota strategii stawek")} />
              <span>{campaign.bidStrategy === "roas_goal" ? "×" : "PLN"}</span>
            </div>
          </Field>
        )}
        <Field label={t("Typ dostarczania")}>
          <span>{t("Standardowe")}</span>
        </Field>
      </Card>
    </>
  );
}

// ── Reklama ──────────────────────────────────────────────────────────────────

export function AdForm({ value: ad, onChange, issues, base, platform, scenario, campaign, adSet }: FormProps<Ad> & { adSet: AdSet }) {
  const t = useTx();
  const [picker, setPicker] = useState(false);
  const [params, setParams] = useState(false);
  const [sparkInfo, setSparkInfo] = useState(true);
  // Okna wyboru kreacji i parametrów URL zamykają się Escape także wtedy, gdy fokus nie wszedł do okna.
  useEscape(picker, () => setPicker(false));
  useEscape(params, () => setParams(false));
  const set = (patch: Partial<Ad>) => onChange({ ...ad, ...patch });
  const isVideo = (m: Ad["media"][number]) => (m.kind === "upload" ? m.declared.video : creativeOf(m.id)?.kind === "video");
  const website = adSet.conversionLocation === "website";
  const accounts = scenario.client.accounts ?? [slugHandle(scenario.client.name)];
  const videos = scenario.creatives.filter((id) => creativeOf(id)?.kind === "video" && libraryAspect(id) === "9:16");
  const creatorPosts = Object.values(scenario.client.posts ?? {}).flat();
  const postsOf = (handle: string) => scenario.client.posts?.[handle] ?? videos.filter((id) => !creatorPosts.includes(id));
  const posts = postsOf(ad.identity || accounts[0]);
  const spark = !!ad.spark;
  const toggleSpark = (on: boolean) =>
    set({ spark: on, identity: on ? accounts[0] : scenario.client.page, format: on ? "video" : ad.format, media: on ? ad.media.filter((m) => m.kind === "library" && postsOf(accounts[0]).includes(m.id)) : ad.media });

  return (
    <>
      <Card title={t("Nazwa reklamy")}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="tt-input" value={ad.name} maxLength={200} onChange={(e) => set({ name: e.target.value })} aria-label={t("Nazwa reklamy")} />
        </Field>
      </Card>

      <Card title={t("Tożsamość")} tip={t("W imieniu kogo wyświetla się reklama. Spark Ads używa prawdziwego konta TikTok i istniejącego posta (marki albo twórcy, który dał kod autoryzacji).")}>
        <div className="tt-switchrow">
          <Toggle label={t("Użyj konta TikTok do wyświetlania reklam Spark Ads")} on={spark} onChange={toggleSpark} />
          <strong role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={() => toggleSpark(!spark)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggleSpark(!spark))}>
            {t("Użyj konta TikTok do wyświetlania reklam Spark Ads")}
          </strong>
          <InfoTip>{t("Spark Ads to reklama z prawdziwego posta: polubienia, komentarze i obserwacje trafiają na konto, a reklama wygląda jak zwykły TikTok.")}</InfoTip>
        </div>
        {!spark && sparkInfo && (
          <div className="tt-hint">
            <button type="button" className="ads-iconbtn" aria-label={t("Zamknij")} onClick={() => setSparkInfo(false)}>
              <Icon name="close" size={13} />
            </button>
            <strong>{t("Spark Ads a reklamy bez Spark Ads: wyniki")}</strong>
            <p className="ads-muted">{t("Ten sam post jako Spark Ads zwykle daje niższy koszt na wynik niż jako zwykła reklama (według danych historycznych TikToka).")}</p>
          </div>
        )}
        {spark ? (
          <Field label={t("Konto TikTok")} error={errOf(issues, `${base}.identity`)} hint={t("Konto marki albo twórcy, który dał kod autoryzacji Spark Ads.")}>
            <select className="tt-select tt-select--wide" aria-label={t("Konto TikTok")} value={ad.identity} onChange={(e) => set({ identity: e.target.value, media: ad.media.filter((m) => m.kind === "library" && postsOf(e.target.value).includes(m.id)) })}>
              <option value="">{t("Wybierz konto")}</option>
              {accounts.map((h, i) => (
                <option key={h} value={h}>
                  {h} {i === 0 ? t("(konto marki)") : t("(autoryzacja Spark Ads)")}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label={t("Ustaw własną tożsamość")} error={errOf(issues, `${base}.identity`)} hint={t("Nazwa wyświetlana i zdjęcie profilowe tylko na potrzeby reklamy (bez konta TikTok). Od 2026 nowe kampanie w kanale TikToka muszą mieć połączone konto TikTok.")}>
            <select className="tt-select tt-select--wide" aria-label={t("Własna tożsamość")} value={ad.identity} onChange={(e) => set({ identity: e.target.value })}>
              <option value="">{t("Wybierz tożsamość")}</option>
              <option value={scenario.client.page}>{scenario.client.page}</option>
            </select>
          </Field>
        )}
      </Card>

      <Card title={t("Szczegóły reklamy")}>
        <Field label={t("Format reklamy")}>
          <div className="ads-stack">
            <Radio name={`${ad.id}-fmt`} label={t("Pojedyncze wideo")} help={t("Film w pionie, 9:16, 5–60 s (zalecane 9–15 s).")} checked={ad.format !== "carousel"} onChange={() => set({ format: "video", media: ad.media.filter(isVideo).slice(0, 1) })} />
            <Radio name={`${ad.id}-fmt`} label={t("Karuzela")} help={t("Od 2 do 35 obrazów z muzyką. Niedostępne w Spark Ads.")} checked={ad.format === "carousel"} disabled={spark} onChange={() => set({ format: "carousel", media: ad.media.filter((m) => !isVideo(m)) })} />
          </div>
        </Field>
        <Field label={spark ? t("Post TikTok") : ad.format === "carousel" ? t("Obrazy") : t("Wideo")} error={errOf(issues, `${base}.media`)} warning={warnOf(issues, `${base}.media`)}>
          <div className="ads-media-list">
            {ad.media.map((m, i) => (
              <div key={`${m.id}-${i}`} className="tt-media-item">
                <MediaThumb media={m} className="ads-media-item__img" />
                <button type="button" className="ads-chip__x" aria-label={t("Usuń: {name}", { name: m.kind === "upload" ? m.name : creativeOf(m.id)?.file ?? m.id })} onClick={() => set({ media: ad.media.filter((_, j) => j !== i) })}>
                  <Icon name="close" size={12} />
                </button>
              </div>
            ))}
          </div>
          <div className="ads-row">
            <button type="button" className="tt-btn tt-btn--grey" onClick={() => setPicker(true)}>
              <Icon name="plus" size={14} /> {spark ? (ad.media.length ? t("Zmień post") : t("Wybierz post")) : ad.format === "carousel" ? t("Dodaj obrazy") : ad.media.length ? t("Zmień wideo") : t("Dodaj wideo")}
            </button>
            {!spark && <span className="ads-muted">{t("Z biblioteki zasobów albo z komputera (zakładka „Prześlij własny plik”).")}</span>}
          </div>
        </Field>
        <Field
          label={t("Tekst")}
          tip={t("Tekst pod nazwą konta w kanale. Najwyżej 100 znaków; przy Spark Ads tekstem jest opis posta.")}
          error={errOf(issues, `${base}.primaryText`)}
          warning={warnOf(issues, `${base}.primaryText`)}
        >
          <div className="tt-counted">
            <input className="tt-input" value={ad.primaryText} maxLength={500} placeholder={spark ? t("Opis posta (opcjonalnie)") : t("Wpisz tekst reklamy")} onChange={(e) => set({ primaryText: e.target.value })} aria-label={t("Tekst reklamy")} />
            <span className={ad.primaryText.length > platform.limits.primaryText ? "is-over" : ""}>
              {ad.primaryText.length}/{platform.limits.primaryText}
            </span>
          </div>
        </Field>
        <Field label={t("Wezwanie do działania")} tip={t("Przycisk pod tekstem. Ma pasować do tego, co odbiorca ma zrobić.")}>
          <select className="tt-select tt-select--wide" aria-label={t("Wezwanie do działania")} value={ad.cta} onChange={(e) => set({ cta: e.target.value })}>
            {platform.ctas.map((o) => (
              <option key={o.id} value={o.id}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      <Card title={t("Miejsce docelowe")}>
        {website ? (
          <>
            <div className="tt-dest" role="radiogroup" aria-label={t("Miejsce docelowe")}>
              <span className="tt-dest__opt is-on" role="radio" aria-checked="true">
                <small>{t("Witryna")}</small>
                <strong>URL</strong>
              </span>
              <Unavailable className="tt-dest__opt" align="right" why={t("Błyskawiczne strony TikToka (Instant Page) nie są odtworzone w symulatorze. Kieruj ruch na adres URL witryny klienta.")}>
                <small>{t("Błyskawiczna strona TikTok")}</small>
                <strong>{t("Strona niestandardowa")}</strong>
              </Unavailable>
            </div>
            <Field label={t("Adres URL")} error={errOf(issues, `${base}.url`)}>
              <input className="tt-input" type="url" maxLength={500} aria-label={t("Adres URL")} value={ad.url} placeholder="https://www.example.com" onChange={(e) => set({ url: e.target.value.trim() })} />
            </Field>
            <Field label={t("Parametry URL")} tip={t("Parametry UTM dopisywane do adresu: dzięki nim Google Analytics wie, że wizyta przyszła z tej reklamy.")} warning={warnOf(issues, `${base}.urlParams`)}>
              <input className="tt-input" maxLength={500} aria-label={t("Parametry URL")} value={ad.urlParams} placeholder="utm_source=tiktok&utm_medium=paid_social" onChange={(e) => set({ urlParams: e.target.value.trim() })} />
              <button type="button" className="tt-link" onClick={() => setParams(true)}>
                {t("Utwórz parametry URL")}
              </button>
            </Field>
          </>
        ) : (
          <>
            <p className="ads-muted">{ad.url ? t("Ta lokalizacja optymalizacji nie kieruje do witryny, ale w reklamie został zapisany adres {url}.", { url: ad.url }) : t("Ta lokalizacja optymalizacji nie kieruje do witryny.")}</p>
            {ad.url && (
              <button type="button" className="tt-link" onClick={() => set({ url: "", urlParams: "" })}>
                {t("Usuń zapisany adres")}
              </button>
            )}
            <Msg issues={issues} path={`${base}.urlParams`} />
          </>
        )}
      </Card>

      <Card title={t("Śledzenie")}>
        <p className="ads-muted">{adSet.pixel ? t("Piksel TikTok: {client} (ustawiony w grupie reklam).", { client: scenario.client.name }) : t("Brak piksela w grupie reklam: zdarzenia na stronie nie są mierzone.")}</p>
      </Card>

      {picker && (
        <MediaPicker
          title={spark ? t("Wybierz post TikTok") : t("Wybierz wideo")}
          libraryLabel={spark ? t("Posty z konta {account}", { account: ad.identity || accounts[0] }) : t("Biblioteka zasobów")}
          allowUpload={!spark}
          available={spark ? posts : ad.format === "carousel" ? scenario.creatives.filter((id) => creativeOf(id)?.kind === "image") : scenario.creatives}
          selected={ad.media}
          multiple={ad.format === "carousel"}
          onClose={() => setPicker(false)}
          onDone={(media) => {
            set({ media });
            setPicker(false);
          }}
        />
      )}
      {params && <UrlParamsDialog source={platform.terms.utmSource} value={ad.urlParams} campaignName={campaign.name} onClose={() => setParams(false)} onDone={(v) => (set({ urlParams: v }), setParams(false))} />}
    </>
  );
}
