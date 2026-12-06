"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { communityOf, searchCommunities, type Community } from "@/lib/ads/communities";
import { creativeOf } from "@/lib/ads/creatives/library";
import { short } from "@/lib/ads/format";
import { GEOS, INTERESTS, geoOf, interestOf, type Geo, type Interest } from "@/lib/ads/geo";
import type { Ad, AdSet, Audience, Budget, Campaign, DeviceOs, Issue } from "@/lib/ads/model";
import { REDDIT_BODY_LIMIT, REDDIT_CAROUSEL_MAX, REDDIT_MAX_COMMUNITIES, REDDIT_MIN_DAILY, REDDIT_PLACEMENT_HELP, redditTone } from "@/lib/ads/platforms/reddit";
import { objectiveOf, type PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { REDDIT_LOCATION_KINDS } from "@/lib/ads/ui-options";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";
import { MediaPicker } from "../meta/MediaPicker";
import { UrlParamsDialog } from "../meta/UrlParamsDialog";
import { useEscape } from "../tiktok/menu";
import { Check, Field, Icon, InfoTip, Radio, Toggle, Unavailable } from "../ui";
import type { T } from "./labels";

export type FormProps<T> = { value: T; onChange: (v: T) => void; issues: Issue[]; base: string; platform: PlatformDef; scenario: PublicScenario; campaign: Campaign };

export const find = (issues: Issue[], path: string, level: Issue["level"]) => issues.find((i) => i.path === path && i.level === level)?.message;
export const errOf = (issues: Issue[], path: string) => find(issues, path, "error");
export const warnOf = (issues: Issue[], path: string) => find(issues, path, "warning");
/** Kwoty w granicach, które przyjmuje zapis szkicu. */
export const amount = (raw: string, max: number) => Math.min(max, Math.max(0, Number(raw) || 0));

export function Msg({ issues, path }: { issues: Issue[]; path: string }) {
  const e = errOf(issues, path);
  const w = warnOf(issues, path);
  if (!e && !w) return null;
  return (
    <div className={`ads-field__msg ads-field__msg--${e ? "error" : "warn"}`}>
      <Icon name={e ? "error" : "warn"} size={14} /> {e ?? w}
    </div>
  );
}

/** Biała karta sekcji kreatora. */
export function Card({ title, tip, children, sub }: { title: string; tip?: ReactNode; children: ReactNode; sub?: ReactNode }) {
  return (
    <section className="rd-card">
      <header className="rd-card__head">
        <h3>
          {title}
          {tip && <InfoTip>{tip}</InfoTip>}
        </h3>
      </header>
      {sub && <p className="rd-card__sub">{sub}</p>}
      <div className="rd-card__body">{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="rd-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "is-on" : ""} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function BudgetInput({ value, onChange, id }: { value: Budget | null; onChange: (b: Budget) => void; id: string }) {
  const b = value ?? { kind: "daily" as const, amount: 0 };
  return (
    <div className="ads-row">
      <select className="rd-select" value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as Budget["kind"] })} aria-label="Budget type">
        <option value="daily">Daily</option>
        <option value="lifetime">Lifetime</option>
      </select>
      <span className="rd-money">
        <input id={id} className="rd-input" type="number" min={0} max={1_000_000} step={1} value={b.amount || ""} placeholder={`Min. ${REDDIT_MIN_DAILY}`} onChange={(e) => onChange({ ...b, amount: amount(e.target.value, 1_000_000) })} aria-label="Budget amount" />
        <span>PLN</span>
      </span>
    </div>
  );
}

/** Wyszukiwarka z listą podpowiedzi (lokalizacje, społeczności, zainteresowania). Enter dodaje pierwszą pozycję. */
export function SearchPick<T extends { id: string }>({ label, placeholder, search, onPick, render, full }: { label: string; placeholder: string; search: (q: string) => T[]; onPick: (x: T) => void; render: (x: T) => ReactNode; full?: string }) {
  const t = useTx();
  const list = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const found = open ? search(q.trim().toLowerCase()).slice(0, 10) : [];
  const pick = (x: T) => (onPick(x), setQ(""));
  const move = (from: HTMLElement, dir: 1 | -1) => {
    const all = [...(from.closest(".rd-pick")?.querySelectorAll<HTMLElement>("input, li button") ?? [])];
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
    <div className="rd-pick" onFocus={() => setOpen(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOpen(false)}>
      <div className="rd-search rd-search--wide">
        <Icon name="search" size={14} />
        <input
          className="rd-input rd-input--bare"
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
        <ul id={list} className="ads-dropdown rd-dropdown" role="listbox" aria-label={label}>
          {found.map((x) => (
            <li key={x.id}>
              <button type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)} onKeyDown={keys}>
                {render(x)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && q.trim() && found.length === 0 && <p className="ads-dropdown rd-pick__empty">{t("Brak wyników dla „{q}”.", { q: q.trim() })}</p>}
    </div>
  );
}

export function Chips({ items, onRemove, empty, onClear, clearLabel = "Clear all" }: { items: { id: string; label: ReactNode; aria: string }[]; onRemove: (id: string) => void; empty: string; onClear?: () => void; clearLabel?: string }) {
  const t = useTx();
  return (
    <div className="rd-chipbox">
      {items.length === 0 && <span className="ads-muted">{empty}</span>}
      {items.map((x) => (
        <span key={x.id} className="rd-chip">
          {x.label}
          <button type="button" className="rd-chip__x" aria-label={t("Usuń: {name}", { name: x.aria })} onClick={() => onRemove(x.id)}>
            <Icon name="close" size={11} />
          </button>
        </span>
      ))}
      {items.length > 1 && onClear && (
        <button type="button" className="rd-link" onClick={onClear}>
          {clearLabel}
        </button>
      )}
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
        <Card title="Campaign status">
          <Msg issues={issues} path="adSets" />
          {!c.on && (
            <button type="button" className="rd-btn rd-btn--ghost" onClick={() => onChange({ ...c, on: true })}>
              {t("Włącz kampanię")}
            </button>
          )}
        </Card>
      )}
      <Card title="Objective" tip={t("Cel kampanii to instrukcja dla systemu: przyprowadzi to, o co poprosisz. Sprzedaż w sklepie = „Sales”.")}>
        <div className="ads-row ads-row--between">
          <strong>{objective?.label ?? "Not selected"}</strong>
          <button type="button" className="rd-link" onClick={onChangeObjective}>
            Change objective
          </button>
        </div>
        <Msg issues={issues} path="objective" />
      </Card>
      <Card title="Campaign name">
        <Field label="" error={errOf(issues, "name")}>
          <input className="rd-input" value={c.name} maxLength={200} placeholder={t("Np. KlawiszLab | Sales | 01.2027")} onChange={(e) => onChange({ ...c, name: e.target.value })} aria-label="Campaign name" />
        </Field>
      </Card>
      <Card title="Budget" tip={t("Na Reddicie budżet ustawiasz zwykle w grupach reklam. Campaign budget optimization (CBO) to jeden budżet kampanii, który system sam przesuwa do lepszych grup.")}>
        <div className="rd-switchrow">
          <Toggle label="Campaign budget optimization" on={c.campaignBudget} onChange={(on) => onChange({ ...c, campaignBudget: on, budget: on ? (c.budget ?? { kind: "daily", amount: 0 }) : c.budget })} />
          <span>
            <strong>Campaign budget optimization</strong>
            <InfoTip>{t("Jeden budżet na całą kampanię: system sam dzieli go między grupy reklam, które działają najlepiej. Minimum {min} zł dziennie.", { min: REDDIT_MIN_DAILY })}</InfoTip>
          </span>
        </div>
        {c.campaignBudget && (
          <Field label="Campaign budget" error={errOf(issues, "budget")}>
            <BudgetInput id="rd-campaign-budget" value={c.budget} onChange={(b) => onChange({ ...c, budget: b })} />
          </Field>
        )}
        <p className="ads-muted">{t("Reddit ma jedno pole kategorii specjalnej: „This is a housing, employment, or credit campaign”. Zaznacza się je przy reklamach mieszkań, ofert pracy i kredytów; wtedy kierowanie jest ograniczone. Inne branże (np. alkohol) regulują zasady reklamowe.")}</p>
      </Card>
    </>
  );
}

// ── Grupa reklam ─────────────────────────────────────────────────────────────

function Keywords({ value, onChange, warning }: { value: string[]; onChange: (v: string[]) => void; warning?: string }) {
  const t = useTx();
  const [text, setText] = useState("");
  const add = () => {
    const words = text
      .split(/[,\n]/)
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w && w.length <= 120 && !value.includes(w));
    if (words.length) onChange([...value, ...words].slice(0, 200));
    setText("");
  };
  return (
    <Field label="Keywords" tip={t("Słowa, które ludzie wpisują i czytają w postach. Reklama trafia do osób, które oglądają posty z tymi słowami (w kanale i w wątkach). Działają tylko po angielsku, niemiecku, francusku, włosku, hiszpańsku i niderlandzku: polskich słów Reddit nie obsługuje.")} warning={warning}>
      <Chips items={value.map((k) => ({ id: k, label: k, aria: k }))} empty={t("Brak słów kluczowych")} onRemove={(k) => onChange(value.filter((x) => x !== k))} onClear={() => onChange([])} />
      <div className="ads-row">
        <input className="rd-input" value={text} maxLength={300} placeholder={t("Np. mechanical keyboard, keycaps")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} aria-label={t("Dodaj słowa kluczowe")} />
        <button type="button" className="rd-btn rd-btn--ghost" onClick={add} disabled={!text.trim()}>
          Add
        </button>
      </div>
      <span className="ads-field__hint">{t("Kilka słów naraz: rozdziel przecinkami. Enter dodaje.")}</span>
    </Field>
  );
}

/** `onBidStrategy`: strategia stawek jest w modelu na kampanii, a w Reddicie ustawia się ją w grupie reklam. */
export function AdGroupForm({ value: s, onChange, issues, base, platform, scenario, campaign, onBidStrategy }: FormProps<AdSet> & { onBidStrategy: (id: string) => void }) {
  const t = useTx();
  const objective = objectiveOf(platform, campaign.objective);
  const location = objective?.locations.find((l) => l.id === s.conversionLocation);
  const goal = location?.goals.find((g) => g.id === s.performanceGoal);
  const a = s.audience;
  const setA = (patch: Partial<Audience>) => onChange({ ...s, audience: { ...a, ...patch } });
  const communities = s.communities ?? [];
  const needsBid = campaign.bidStrategy === "cost_cap" || campaign.bidStrategy === "manual";
  const showPixel = goal?.needsPixel || s.conversionLocation === "website";

  return (
    <>
      <Card title="Ad group name">
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="rd-input" value={s.name} maxLength={200} onChange={(e) => onChange({ ...s, name: e.target.value })} aria-label="Ad group name" />
        </Field>
        <Msg issues={issues} path={`${base}.ads`} />
      </Card>

      <Card title="Optimization" tip={t("Cel optymalizacji mówi systemowi, kogo szukać w ramach celu kampanii. Przy sprzedaży: „Conversion events” i zdarzenie Purchase z Reddit Pixel.")}>
        {objective && !objective.hiddenLocation && (
          <Field label="Conversion location" error={errOf(issues, `${base}.conversionLocation`)}>
            <div className="ads-stack">
              {objective.locations.map((l) => (
                <Radio key={l.id} name={`${s.id}-loc`} label={l.label} help={t(l.help)} checked={s.conversionLocation === l.id} onChange={() => onChange({ ...s, conversionLocation: l.id, performanceGoal: l.goals[0]?.id ?? "", pixel: s.pixel || !!l.goals[0]?.needsPixel })} />
              ))}
            </div>
          </Field>
        )}
        {objective?.hiddenLocation && <Msg issues={issues} path={`${base}.conversionLocation`} />}
        {location && (
          <Field label="Optimization goal" error={errOf(issues, `${base}.performanceGoal`)} hint={goal ? t(goal.help) : undefined}>
            <select className="rd-select rd-select--wide" aria-label="Optimization goal" value={s.performanceGoal} onChange={(e) => onChange({ ...s, performanceGoal: e.target.value })}>
              {!goal && <option value="">Select a goal</option>}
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
            <Field label={goal?.needsPixel ? "Reddit Pixel" : "Reddit Pixel (optional)"} tip={t("Reddit Pixel to kod na stronie klienta; Conversions API (CAPI) wysyła te same zdarzenia z serwera, więc mniej ginie przez blokery i zgody na cookies. Bez nich system nie wie, kto kupił.")} error={errOf(issues, `${base}.pixel`)}>
              <select className="rd-select rd-select--wide" aria-label="Reddit Pixel" value={s.pixel ? "pixel" : ""} onChange={(e) => onChange({ ...s, pixel: e.target.value === "pixel" })}>
                <option value="">Select a pixel</option>
                <option value="pixel">{scenario.client.name} Pixel (+ Conversions API)</option>
              </select>
            </Field>
            {s.pixel && (
              <Field label="Conversion event" error={errOf(issues, `${base}.event`)}>
                <select className="rd-select rd-select--wide" aria-label="Conversion event" value={s.event} onChange={(e) => onChange({ ...s, event: e.target.value })}>
                  <option value="">Select an event</option>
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
      </Card>

      <Card title="Targeting" tip={t("Na Reddicie najważniejsze są społeczności (subreddity): tam ludzie rozmawiają o konkretnych tematach. Społeczności, zainteresowania i słowa kluczowe łączą się przez LUB: każde poszerza grupę.")}>
        <Field label="Communities" tip={t("Subreddity, w których ma się pojawiać reklama (i ich użytkownicy). Wybieraj tematyczne, w których mówi się o produkcie; ogromne ogólne (r/memes, r/funny) dają zasięg bez intencji zakupu.")} error={errOf(issues, `${base}.communities`)} warning={warnOf(issues, `${base}.communities`)}>
          <Chips
            items={communities.map((id) => {
              const c = communityOf(id);
              return { id, aria: id, label: <>{c?.id ?? id}<small> · {c ? short(c.members) : "?"}</small></> };
            })}
            empty={t("Brak społeczności")}
            onRemove={(id) => onChange({ ...s, communities: communities.filter((x) => x !== id) })}
            onClear={() => onChange({ ...s, communities: [] })}
          />
          <SearchPick<Community>
            label={t("Szukaj społeczności")}
            placeholder={t("Search communities (np. keyboards, 3d, rpg)")}
            full={communities.length >= REDDIT_MAX_COMMUNITIES ? t("Limit {max} społeczności", { max: REDDIT_MAX_COMMUNITIES }) : undefined}
            search={(q) => searchCommunities(q, communities)}
            onPick={(c) => onChange({ ...s, communities: [...communities, c.id] })}
            render={(c) => (
              <>
                <strong>{c.id}</strong> <small>{short(c.members)} members · {t("ok. {n} w Polsce", { n: short(c.pl) })} · {t(c.about)}</small>
              </>
            )}
          />
        </Field>
        <Field label="Interests" tip={t("Kategorie zainteresowań Reddita: na podstawie tego, jakie społeczności ktoś odwiedza. Szersze niż społeczności.")}>
          <Chips items={a.interests.map((id) => ({ id, label: t(interestOf(id)?.label ?? id), aria: t(interestOf(id)?.label ?? id) }))} empty={t("Brak zainteresowań")} onRemove={(id) => setA({ interests: a.interests.filter((x) => x !== id) })} onClear={() => setA({ interests: [] })} />
          <SearchPick<Interest>
            label={t("Szukaj zainteresowań")}
            placeholder="Search interests"
            full={a.interests.length >= 30 ? t("Limit {max} zainteresowań", { max: 30 }) : undefined}
            search={(q) => INTERESTS.filter((i) => i.only === "reddit" && !a.interests.includes(i.id) && (!q || i.label.toLowerCase().includes(q) || i.path.toLowerCase().includes(q)))}
            onPick={(i) => setA({ interests: [...a.interests, i.id] })}
            render={(i) => (
              <>
                <strong>{i.label}</strong> <small>{i.path}</small>
              </>
            )}
          />
        </Field>
        <Keywords value={s.keywords ?? []} warning={warnOf(issues, `${base}.keywords`)} onChange={(keywords) => onChange({ ...s, keywords })} />
        <div className="rd-switchrow">
          <Toggle label="Automated targeting" on={a.advantagePlus} onChange={(advantagePlus) => setA({ advantagePlus })} />
          <span>
            <strong>Automated targeting</strong>
            <InfoTip>{t("Reddit może pokazać reklamę także osobom spoza Twojego wyboru, które zachowują się podobnie. Więcej zasięgu, ale trafna lista społeczności się rozmywa.")}</InfoTip>
          </span>
        </div>
      </Card>

      <Card title="Audience" tip={t("Reddit nie ma kierowania po wieku (zasady zabraniają kierowania reklam do osób poniżej 18 lat) ani na miasto, adres czy promień. Lokalizacja: kraj albo region.")}>
        <Field label="Location" error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)}>
          <Chips items={a.locations.map((l) => ({ id: l.id, label: t(geoOf(l.id)?.label ?? l.id), aria: t(geoOf(l.id)?.label ?? l.id) }))} empty={t("Brak lokalizacji")} onRemove={(id) => setA({ locations: a.locations.filter((x) => x.id !== id) })} onClear={() => setA({ locations: [] })} />
          <SearchPick<Geo>
            label={t("Szukaj lokalizacji")}
            placeholder="Search locations"
            full={a.locations.length >= 25 ? t("Limit {max} lokalizacji", { max: 25 }) : undefined}
            search={(q) => GEOS.filter((g) => REDDIT_LOCATION_KINDS.includes(g.kind) && !a.locations.some((v) => v.id === g.id) && (!q || g.label.toLowerCase().includes(q) || t(g.label).toLowerCase().includes(q)))}
            onPick={(g) => setA({ locations: [...a.locations, { id: g.id }] })}
            render={(g) => (
              <>
                <strong>{t(g.label)}</strong> <small>{t(g.hint)}</small>
              </>
            )}
          />
        </Field>
        <Field label="Gender" error={errOf(issues, `${base}.audience.gender`)}>
          <Segmented
            label="Gender"
            value={a.gender}
            onChange={(gender) => setA({ gender })}
            options={[
              ["all", "All"],
              ["male", "Male"],
              ["female", "Female"],
            ]}
          />
        </Field>
        <Field label="Devices" hint={t("Na Reddicie dużo osób czyta z komputera; ten wybór zawęża tylko do systemu telefonu.")}>
          <Segmented<DeviceOs>
            label="Devices"
            value={s.devices ?? "all"}
            onChange={(devices) => onChange({ ...s, devices })}
            options={[
              ["all", "All devices"],
              ["android", "Android"],
              ["ios", "iOS"],
            ]}
          />
        </Field>
      </Card>

      <Card title="Placements" tip={t("Feed: między postami w kanale Home, Popular i w subredditach. Conversation: na stronie wątku, pod postem i między komentarzami.")}>
        <div className="ads-stack">
          <Radio name={`${s.id}-pl`} label="Automatic placement (Recommended)" help={t("Reddit sam wybiera, gdzie reklama działa najlepiej.")} checked={s.placements.advantage} onChange={() => onChange({ ...s, placements: { ...s.placements, advantage: true } })} />
          <Radio name={`${s.id}-pl`} label="Manual placement" help={t("Wybierasz Feed, Conversation albo oba.")} checked={!s.placements.advantage} onChange={() => onChange({ ...s, placements: { advantage: false, selected: s.placements.selected.length ? s.placements.selected : ["feed"] } })} />
        </div>
        {!s.placements.advantage && (
          <div className="ads-stack rd-indent">
            {platform.placements.map((p) => (
              <Check key={p.id} label={p.label} help={t(REDDIT_PLACEMENT_HELP[p.id] ?? "")} checked={s.placements.selected.includes(p.id)} onChange={(v) => onChange({ ...s, placements: { ...s.placements, selected: v ? [...s.placements.selected, p.id] : s.placements.selected.filter((x) => x !== p.id) } })} />
            ))}
            <Msg issues={issues} path={`${base}.placements`} />
          </div>
        )}
      </Card>

      <Card title="Budget & schedule">
        {campaign.campaignBudget ? (
          <Field label="Budget">
            <span>
              Campaign budget optimization: {campaign.budget?.kind === "lifetime" ? "lifetime" : "daily"} {campaign.budget?.amount ?? 0} PLN
            </span>
          </Field>
        ) : (
          <Field label="Budget" error={errOf(issues, `${base}.budget`)} hint={t("Minimalny budżet dzienny grupy reklam: {min} PLN (ok. 5 USD).", { min: REDDIT_MIN_DAILY })}>
            <BudgetInput id={`${s.id}-budget`} value={s.budget} onChange={(b) => onChange({ ...s, budget: b })} />
          </Field>
        )}
        <Field label="Schedule" error={errOf(issues, `${base}.start`) ?? errOf(issues, `${base}.end`)}>
          <div className="ads-row">
            <label className="rd-date">
              <span>Start date</span>
              <input className="rd-input rd-input--date" type="date" required value={s.start} onChange={(e) => e.target.value && onChange({ ...s, start: e.target.value })} />
            </label>
            {s.end !== null && (
              <label className="rd-date">
                <span>End date</span>
                <input className="rd-input rd-input--date" type="date" required min={s.start} value={s.end} onChange={(e) => e.target.value && onChange({ ...s, end: e.target.value })} />
              </label>
            )}
          </div>
          <Check label="Set an end date" checked={s.end !== null} onChange={(v) => onChange({ ...s, end: v ? (s.end ?? s.start) : null })} />
          <span className="ads-field__hint">{t("Czas konta: Europe/Warsaw. Dziś w kalendarzu zadania: {today}.", { today: scenario.today })}</span>
        </Field>
      </Card>

      <Card title="Bidding" tip={t("Strategia stawek mówi, ile system może zapłacić w aukcji. Na start zostaw „Lowest cost”: Reddit sam dobiera stawki pod budżet.")}>
        <Field label="Bid strategy" error={errOf(issues, `${base}.bidStrategy`)} hint={t("W symulatorze strategia jest wspólna dla wszystkich grup reklam w kampanii.")}>
          <div className="ads-stack">
            {platform.bidStrategies.map((b) => (
              <Radio key={b.id} name={`${s.id}-bid`} label={b.label} help={b.help ? t(b.help) : undefined} checked={campaign.bidStrategy === b.id} onChange={() => onBidStrategy(b.id)} />
            ))}
          </div>
        </Field>
        {needsBid && (
          <Field label={campaign.bidStrategy === "manual" ? "Bid amount" : "Cost cap (per result)"} error={errOf(issues, `${base}.bidAmount`)} warning={warnOf(issues, `${base}.bidAmount`)}>
            <span className="rd-money">
              <input className="rd-input" type="number" min={0} max={100_000} step={0.01} value={s.bidAmount ?? ""} onChange={(e) => onChange({ ...s, bidAmount: e.target.value ? amount(e.target.value, 100_000) : null })} aria-label="Bid amount" />
              <span>PLN</span>
            </span>
          </Field>
        )}
      </Card>
    </>
  );
}

// ── Reklama ──────────────────────────────────────────────────────────────────

const POST_TYPES: { id: Ad["format"]; label: string }[] = [
  { id: "single", label: "Image" },
  { id: "video", label: "Video" },
  { id: "carousel", label: "Carousel" },
  { id: "text", label: "Free-form" },
];

/** Opis typu posta w języku gracza (podpowiedź pod przełącznikiem i w dymku przycisku). */
function postTypeHelp(t: T, id: Ad["format"]): string {
  switch (id) {
    case "video":
      return t("Film od 2 s do 15 min, zalecane 5–30 s; najlepiej kwadrat albo 4:5, dźwięk włącza widz.");
    case "carousel":
      return t("Od 2 do {max} obrazów, każdy z podpisem.", { max: REDDIT_CAROUSEL_MAX });
    case "text":
      return t("Post tekstowy (free-form): nagłówek i treść, jak zwykły post na Reddicie.");
    default:
      return t("Jedno zdjęcie: najlepiej 4:3, 1:1 albo 4:5.");
  }
}

export function AdForm({ value: ad, onChange, issues, base, platform, scenario, campaign, adSet }: FormProps<Ad> & { adSet: AdSet }) {
  const t = useTx();
  const [picker, setPicker] = useState(false);
  const [params, setParams] = useState(false);
  useEscape(picker, () => setPicker(false));
  useEscape(params, () => setParams(false));
  const set = (patch: Partial<Ad>) => onChange({ ...ad, ...patch });
  const kindOf = (id: string) => creativeOf(id)?.kind;
  const isVideo = (m: Ad["media"][number]) => (m.kind === "upload" ? m.declared.video : kindOf(m.id) === "video");
  const website = adSet.conversionLocation === "website";
  const tone = redditTone(ad);
  const body = ad.body ?? "";
  const available = ad.format === "video" ? scenario.creatives.filter((id) => kindOf(id) === "video") : scenario.creatives.filter((id) => kindOf(id) === "image");

  const setFormat = (format: Ad["format"]) => {
    const media = format === "text" ? [] : format === "video" ? ad.media.filter(isVideo).slice(0, 1) : format === "carousel" ? ad.media.filter((m) => !isVideo(m)).slice(0, REDDIT_CAROUSEL_MAX) : ad.media.filter((m) => !isVideo(m)).slice(0, 1);
    set({ format, media });
  };

  return (
    <>
      <Card title="Ad name">
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="rd-input" value={ad.name} maxLength={200} onChange={(e) => set({ name: e.target.value })} aria-label="Ad name" />
        </Field>
      </Card>

      <Card title="Post" tip={t("Reklama na Reddicie to post z profilu marki z etykietą „Promoted”. Wygląda jak zwykły post, więc działa, gdy brzmi jak post, a nie jak ulotka.")}>
        <Field label="Post as" error={errOf(issues, `${base}.identity`)} hint={t("Profil marki na Reddicie (u/…), z którego publikujesz reklamę.")}>
          <select className="rd-select rd-select--wide" aria-label="Post as" value={ad.identity} onChange={(e) => set({ identity: e.target.value })}>
            <option value="">Select a profile</option>
            <option value={scenario.client.page}>{scenario.client.page}</option>
          </select>
        </Field>
        <Field label="Post type">
          <div className="rd-seg" role="radiogroup" aria-label="Post type">
            {POST_TYPES.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={ad.format === p.id} className={ad.format === p.id ? "is-on" : ""} onClick={() => setFormat(p.id)} title={postTypeHelp(t, p.id)}>
                {p.label}
              </button>
            ))}
          </div>
          <span className="ads-field__hint">{postTypeHelp(t, ad.format)}</span>
        </Field>
        {ad.format !== "text" && (
          <Field label={ad.format === "video" ? "Video" : ad.format === "carousel" ? "Images" : "Image"} error={errOf(issues, `${base}.media`)} warning={warnOf(issues, `${base}.media`)}>
            <div className="ads-media-list">
              {ad.media.map((m, i) => (
                <div key={`${m.id}-${i}`} className="ads-media-item">
                  <MediaThumb media={m} className="ads-media-item__img" />
                  <button type="button" className="ads-chip__x" aria-label={t("Usuń: {name}", { name: m.kind === "upload" ? m.name : creativeOf(m.id)?.file ?? m.id })} onClick={() => set({ media: ad.media.filter((_, j) => j !== i) })}>
                    <Icon name="close" size={12} />
                  </button>
                </div>
              ))}
            </div>
            <div className="ads-row">
              <button type="button" className="rd-btn rd-btn--ghost" onClick={() => setPicker(true)}>
                <Icon name="plus" size={14} /> {ad.media.length ? "Change media" : "Upload media"}
              </button>
              <span className="ads-muted">{t("Z biblioteki zasobów albo z komputera (zakładka „Prześlij własny plik”).")}</span>
            </div>
          </Field>
        )}
        <Field label="Headline" tip={t("Nagłówek posta: najważniejszy tekst reklamy, najwyżej 300 znaków. Pisz jak człowiek z firmy: konkret, pierwsza osoba, bez haseł sprzedażowych.")} error={errOf(issues, `${base}.primaryText`)} warning={warnOf(issues, `${base}.primaryText`)}>
          <textarea className="rd-input rd-textarea" rows={2} value={ad.primaryText} maxLength={600} placeholder={t("Np. Składamy klawiatury w Krakowie. Posłuchajcie sound testu i pytajcie o szczegóły.")} onChange={(e) => set({ primaryText: e.target.value })} aria-label="Headline" />
          <span className={`ads-counter${ad.primaryText.length > platform.limits.primaryText ? " is-over" : ""}`}>
            {ad.primaryText.length}/{platform.limits.primaryText}
          </span>
        </Field>
        <Field label={ad.format === "text" ? "Body text" : "Body text (optional)"} tip={t("Treść posta pod nagłówkiem. W poście tekstowym to cała treść: można opisać historię firmy, specyfikację, zaprosić do pytań.")} error={errOf(issues, `${base}.body`)}>
          <textarea className="rd-input rd-textarea" rows={4} value={body} maxLength={REDDIT_BODY_LIMIT} onChange={(e) => set({ body: e.target.value || undefined })} aria-label="Body text" />
          <span className="ads-counter">
            {body.length}/{REDDIT_BODY_LIMIT}
          </span>
        </Field>
        {(tone.salesy.length > 0 || tone.caps) && (
          <p className="ads-field__msg ads-field__msg--warn">
            <Icon name="warn" size={14} /> {t("Ton jak z ulotki ({words}). Na Reddicie to zbiera minusy.", { words: [...tone.salesy, ...(tone.caps ? [t("WIELKIE LITERY")] : [])].map((w) => `„${w}”`).join(", ") })}
          </p>
        )}
        <div className="rd-switchrow">
          <Toggle label="Allow comments on Reddit post" on={!!ad.allowComments} onChange={(allowComments) => set({ allowComments })} />
          <span>
            <strong>Allow comments on Reddit post</strong>
            <InfoTip>{t("Komentarze pod reklamą to szansa i ryzyko. Gdy marka odpowiada na pytania, rozmowa działa jak opinie i podnosi zaufanie. Pod nachalnym postem pierwsze, co widać, to drwiny. Włączaj, gdy ktoś w firmie będzie odpowiadał.")}</InfoTip>
          </span>
        </div>
        <Field label="Call to action" tip={t("Przycisk w pasku linku pod postem. Ma pasować do tego, co odbiorca ma zrobić.")}>
          <select className="rd-select rd-select--wide" aria-label="Call to action" value={ad.cta} onChange={(e) => set({ cta: e.target.value })}>
            {platform.ctas.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      <Card title="Destination">
        {website ? (
          <>
            <Field label="Destination URL" error={errOf(issues, `${base}.url`)}>
              <input className="rd-input" type="url" maxLength={500} aria-label="Destination URL" value={ad.url} placeholder="https://www.example.com" onChange={(e) => set({ url: e.target.value.trim() })} />
            </Field>
            <Field label="URL parameters" tip={t("Parametry UTM dopisywane do adresu: dzięki nim Google Analytics wie, że wizyta przyszła z tej reklamy na Reddicie.")} warning={warnOf(issues, `${base}.urlParams`)}>
              <input className="rd-input" maxLength={500} aria-label="URL parameters" value={ad.urlParams} placeholder="utm_source=reddit&utm_medium=paid_social" onChange={(e) => set({ urlParams: e.target.value.trim() })} />
              <button type="button" className="rd-link" onClick={() => setParams(true)}>
                Create URL parameters
              </button>
            </Field>
          </>
        ) : (
          <>
            <p className="ads-muted">{ad.url ? t("Ta grupa reklam nie kieruje do witryny, ale w reklamie został zapisany adres {url}.", { url: ad.url }) : t("Ta grupa reklam nie kieruje do witryny.")}</p>
            {ad.url && (
              <button type="button" className="rd-link" onClick={() => set({ url: "", urlParams: "" })}>
                {t("Usuń zapisany adres")}
              </button>
            )}
            <Msg issues={issues} path={`${base}.urlParams`} />
          </>
        )}
        <Unavailable className="rd-link" why={t("Własne linki śledzące firm zewnętrznych (third-party tracking) nie są odtworzone w symulatorze. Pomiar robią Reddit Pixel i UTM.")}>
          Third-party tracking
        </Unavailable>
      </Card>

      <Card title="Tracking">
        <p className="ads-muted">{adSet.pixel ? t("Reddit Pixel: {client} (ustawiony w grupie reklam).", { client: scenario.client.name }) : t("Brak Reddit Pixel w grupie reklam: zdarzenia na stronie nie są mierzone.")}</p>
      </Card>

      {picker && (
        <MediaPicker
          title={ad.format === "video" ? "Choose a video" : ad.format === "carousel" ? "Choose images" : "Choose an image"}
          libraryLabel="Media library"
          available={available}
          selected={ad.media}
          multiple={ad.format === "carousel"}
          onClose={() => setPicker(false)}
          onDone={(media) => {
            set({ media: ad.format === "carousel" ? media.slice(0, REDDIT_CAROUSEL_MAX) : media.slice(0, 1) });
            setPicker(false);
          }}
        />
      )}
      {params && <UrlParamsDialog source={platform.terms.utmSource} value={ad.urlParams} campaignName={campaign.name} onClose={() => setParams(false)} onDone={(v) => (set({ urlParams: v }), setParams(false))} />}
    </>
  );
}
