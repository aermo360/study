"use client";

import { useState, type ReactNode } from "react";
import { creativeOf } from "@/lib/ads/creatives/library";
import { short } from "@/lib/ads/format";
import { GEOS, geoOf, type Geo } from "@/lib/ads/geo";
import { LI_FORM_FIELDS, LI_FUNCTIONS, LI_INDUSTRIES, LI_MAX_FIELDS, LI_MAX_QUESTIONS, LI_SENIORITIES, LI_SIZES, LI_TITLES, EMPTY_LI, emptyLeadForm, linkedinAudience, type LiValue } from "@/lib/ads/linkedin-audience";
import type { Ad, AdSet, Budget, Campaign, LeadForm, LinkedInTargeting } from "@/lib/ads/model";
import { LI_CAROUSEL_MAX, LI_HEADLINE_REC, LI_INTRO_VISIBLE, LI_MIN_DAILY, LI_NETWORK } from "@/lib/ads/platforms/linkedin";
import { objectiveOf } from "@/lib/ads/platforms/types";
import { LINKEDIN_LOCATION_KINDS } from "@/lib/ads/ui-options";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";
import { MediaPicker } from "../meta/MediaPicker";
import { UrlParamsDialog } from "../meta/UrlParamsDialog";
import { amount, Card, Chips, errOf, Msg, SearchPick, warnOf, type FormProps } from "../reddit/forms";
import type { T } from "../reddit/labels";
import { useEscape } from "../tiktok/menu";
import { Check, Field, Icon, InfoTip, Radio, Toggle, Unavailable } from "../ui";

function BudgetInput({ value, onChange, id }: { value: Budget | null; onChange: (b: Budget) => void; id: string }) {
  const t = useTx();
  const b = value ?? { kind: "daily" as const, amount: 0 };
  return (
    <div className="ads-row">
      <select className="rd-select" value={b.kind} onChange={(e) => onChange({ ...b, kind: e.target.value as Budget["kind"] })} aria-label={t("Rodzaj budżetu")}>
        <option value="daily">{t("Budżet dzienny")}</option>
        <option value="lifetime">{t("Budżet całkowity")}</option>
      </select>
      <span className="rd-money">
        <input id={id} className="rd-input" type="number" min={0} max={1_000_000} step={1} value={b.amount || ""} placeholder={`Min. ${LI_MIN_DAILY}`} onChange={(e) => onChange({ ...b, amount: amount(e.target.value, 1_000_000) })} aria-label={t("Kwota budżetu")} />
        <span>PLN</span>
      </span>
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
            <button type="button" className="rd-btn rd-btn--ghost" onClick={() => onChange({ ...c, on: true })}>
              {t("Włącz kampanię")}
            </button>
          )}
        </Card>
      )}
      <Card title={t("Cel")} tip={t("Cel mówi LinkedIn, kogo szukać i za co płacisz. Na LinkedIn cel wybierasz dla całej kampanii, a grupy reklam go dziedziczą.")}>
        <div className="ads-row ads-row--between">
          <strong>{objective ? t(objective.label) : t("Nie wybrano")}</strong>
          <button type="button" className="rd-link" onClick={onChangeObjective}>
            {t("Zmień cel")}
          </button>
        </div>
        <Msg issues={issues} path="objective" />
      </Card>
      <Card title={t("Nazwa kampanii")}>
        <Field label="" error={errOf(issues, "name")}>
          <input className="rd-input" value={c.name} maxLength={200} placeholder={t("Np. Kadrowo | Leady | Demo 01.2027")} onChange={(e) => onChange({ ...c, name: e.target.value })} aria-label={t("Nazwa kampanii")} />
        </Field>
      </Card>
      <Card title={t("Budżet kampanii")} tip={t("Kampania (dawniej „grupa kampanii”) zbiera grupy reklam. Budżet ustawiasz zwykle w grupach reklam; dynamiczny budżet grupy to jeden budżet kampanii, który LinkedIn sam dzieli między grupy reklam.")}>
        <div className="rd-switchrow">
          <Toggle label={t("Dynamiczny budżet grupy")} on={c.campaignBudget} onChange={(on) => onChange({ ...c, campaignBudget: on, budget: on ? (c.budget ?? { kind: "daily", amount: 0 }) : c.budget })} />
          <span>
            <strong>{t("Dynamiczny budżet grupy")}</strong>
            <InfoTip>{t("Jeden budżet na całą kampanię: LinkedIn przesuwa go do grup reklam, które działają najlepiej. Grupy reklam nie mają wtedy własnych budżetów.")}</InfoTip>
          </span>
        </div>
        {c.campaignBudget && (
          <Field label={t("Budżet kampanii")} error={errOf(issues, "budget")}>
            <BudgetInput id="li-campaign-budget" value={c.budget} onChange={(b) => onChange({ ...c, budget: b })} />
          </Field>
        )}
      </Card>
    </>
  );
}

// ── Grupa reklam: odbiorcy ─────────────────────────────────────────────────────

/** Jeden atrybut odbiorców: wybrane wartości (LUB) i wyszukiwarka z liczbą członków. */
function Attribute({ label, tip, values, list, onChange, placeholder }: { label: string; tip: string; values: string[]; list: LiValue[]; onChange: (v: string[]) => void; placeholder: string }) {
  const t = useTx();
  const name = (id: string) => t(list.find((x) => x.id === id)?.label ?? id);
  return (
    <Field label={label} tip={tip}>
      <Chips items={values.map((id) => ({ id, label: name(id), aria: name(id) }))} empty={t("Brak: wszyscy")} onRemove={(id) => onChange(values.filter((x) => x !== id))} onClear={() => onChange([])} clearLabel={t("Wyczyść")} />
      <SearchPick<LiValue>
        label={label}
        placeholder={placeholder}
        search={(q) => list.filter((x) => !values.includes(x.id) && (!q || x.label.toLowerCase().includes(q) || t(x.label).toLowerCase().includes(q)))}
        onPick={(x) => onChange([...values, x.id])}
        render={(x) => (
          <>
            <strong>{t(x.label)}</strong> <small>{t("ok. {n} członków w Polsce", { n: short(Math.round(6_500_000 * x.share)) })}</small>
          </>
        )}
      />
    </Field>
  );
}

/** Checkboxy dla krótkich list (poziom w hierarchii, rozmiar firmy). */
function CheckList({ label, tip, values, list, onChange }: { label: string; tip: string; values: string[]; list: LiValue[]; onChange: (v: string[]) => void }) {
  const t = useTx();
  return (
    <Field label={label} tip={tip}>
      <div className="li-checks">
        {list.map((x) => (
          <Check key={x.id} label={t(x.label)} checked={values.includes(x.id)} onChange={(v) => onChange(v ? [...values, x.id] : values.filter((y) => y !== x.id))} />
        ))}
      </div>
      <span className="ads-field__hint">{values.length ? t("Wybrane wartości łączą się przez LUB.") : t("Nic nie zaznaczono: wszystkie wartości.")}</span>
    </Field>
  );
}

const And = ({ t }: { t: T }) => (
  <div className="li-and" aria-hidden>
    <span>{t("I (Zawęź)")}</span>
  </div>
);

/** `onBidStrategy`: strategia stawek jest w modelu na kampanii, a w LinkedIn ustawia się ją w grupie reklam. */
export function AdGroupForm({ value: s, onChange, issues, base, platform, scenario, campaign, onBidStrategy }: FormProps<AdSet> & { onBidStrategy: (id: string) => void }) {
  const t = useTx();
  const objective = objectiveOf(platform, campaign.objective);
  const location = objective?.locations.find((l) => l.id === s.conversionLocation);
  const goal = location?.goals.find((g) => g.id === s.performanceGoal);
  const a = s.audience;
  const li = s.linkedin ?? EMPTY_LI;
  const setLi = (patch: Partial<LinkedInTargeting>) => onChange({ ...s, linkedin: { ...li, ...patch } });
  const needsBid = campaign.bidStrategy === "cost_cap" || campaign.bidStrategy === "manual";
  const website = s.conversionLocation === "website";
  const network = s.placements.selected.includes(LI_NETWORK);
  const users = linkedinAudience(s);

  return (
    <>
      <Card title={t("Nazwa grupy reklam")}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="rd-input" value={s.name} maxLength={200} onChange={(e) => onChange({ ...s, name: e.target.value })} aria-label={t("Nazwa grupy reklam")} />
        </Field>
        <Msg issues={issues} path={`${base}.ads`} />
        <Msg issues={issues} path={`${base}.conversionLocation`} />
      </Card>

      <Card title={t("Kto jest Twoją grupą docelową?")} tip={t("Na LinkedIn kierujesz reklamę do roli zawodowej: stanowiska, poziomu w hierarchii i firmy. W obrębie jednego atrybutu wartości łączą się przez LUB, a kolejne atrybuty („Zawęź”) przez I, więc każdy zawęża grupę.")}>
        <Field label={t("Lokalizacja")} error={errOf(issues, `${base}.audience.locations`)} warning={warnOf(issues, `${base}.audience.locations`)}>
          <Chips items={a.locations.map((l) => ({ id: l.id, label: t(geoOf(l.id)?.label ?? l.id), aria: t(geoOf(l.id)?.label ?? l.id) }))} empty={t("Brak lokalizacji")} onRemove={(id) => onChange({ ...s, audience: { ...a, locations: a.locations.filter((x) => x.id !== id) } })} onClear={() => onChange({ ...s, audience: { ...a, locations: [] } })} clearLabel={t("Wyczyść")} />
          <SearchPick<Geo>
            label={t("Szukaj lokalizacji")}
            placeholder={t("Np. Polska, Mazowieckie, Wrocław")}
            full={a.locations.length >= 25 ? t("Limit {max} lokalizacji", { max: 25 }) : undefined}
            search={(q) => GEOS.filter((g) => LINKEDIN_LOCATION_KINDS.includes(g.kind) && !a.locations.some((v) => v.id === g.id) && (!q || g.label.toLowerCase().includes(q) || t(g.label).toLowerCase().includes(q)))}
            onPick={(g) => onChange({ ...s, audience: { ...a, locations: [...a.locations, { id: g.id }] } })}
            render={(g) => (
              <>
                <strong>{t(g.label)}</strong> <small>{t(g.hint)}</small>
              </>
            )}
          />
          <div className="ads-row">
            <select className="rd-select rd-select--wide" aria-label={t("Rodzaj lokalizacji")} value={li.locationType} onChange={(e) => setLi({ locationType: e.target.value as LinkedInTargeting["locationType"] })}>
              <option value="recent_or_permanent">{t("Ostatnia lub stała lokalizacja (zalecane)")}</option>
              <option value="permanent">{t("Stała lokalizacja (z profilu)")}</option>
              <option value="recent">{t("Ostatnia lokalizacja (adres IP)")}</option>
            </select>
          </div>
        </Field>
        <Field label={t("Język profilu")} tip={t("LinkedIn wymaga dokładnie jednego języka: to język interfejsu, którego członek używa. Część osób w Polsce ma LinkedIn po angielsku.")}>
          <select className="rd-select" aria-label={t("Język profilu")} value={li.language} onChange={(e) => setLi({ language: e.target.value as LinkedInTargeting["language"] })}>
            <option value="pl">{t("polski")}</option>
            <option value="en">{t("angielski")}</option>
          </select>
        </Field>

        <h4 className="li-sub">{t("Atrybuty odbiorców")}</h4>
        <p className="ads-muted">{t("Firma")}</p>
        <CheckList label={t("Rozmiar firmy")} tip={t("Liczba pracowników firmy z jej strony na LinkedIn.")} values={li.sizes} list={LI_SIZES} onChange={(sizes) => setLi({ sizes })} />
        <And t={t} />
        <Attribute label={t("Branża firmy")} tip={t("Branża firmy, w której członek pracuje. Zawężaj tylko wtedy, gdy klient sprzedaje do konkretnej branży.")} values={li.industries} list={LI_INDUSTRIES} onChange={(industries) => setLi({ industries })} placeholder={t("Szukaj branży")} />
        <And t={t} />
        <p className="ads-muted">{t("Doświadczenie zawodowe")}</p>
        <Attribute label={t("Funkcja stanowiska pracy")} tip={t("Dział, w którym członek pracuje (np. Zasoby ludzkie, Finanse). Szerzej niż pojedyncze stanowiska.")} values={li.functions} list={LI_FUNCTIONS} onChange={(functions) => setLi({ functions })} placeholder={t("Szukaj funkcji")} />
        <Attribute label={t("Stanowisko")} tip={t("Konkretne nazwy stanowisk. Łączą się z funkcjami przez LUB: dodają osoby, a nie zawężają.")} values={li.titles} list={LI_TITLES} onChange={(titles) => setLi({ titles })} placeholder={t("Szukaj stanowiska")} />
        <And t={t} />
        <CheckList label={t("Poziom w hierarchii")} tip={t("Poziom stanowiska: od stażu po właściciela. O zakupie dla firmy decydują zwykle kierownicy i wyżej.")} values={li.seniorities} list={LI_SENIORITIES} onChange={(seniorities) => setLi({ seniorities })} />
        <div className="ads-row li-more">
          <Unavailable className="rd-link" why={t("Umiejętności członka, lata doświadczenia i wykształcenie są w panelu, ale symulator ich nie odtwarza: w zadaniach wystarczą stanowisko, poziom i firma.")}>
            {t("Umiejętności członka")}
          </Unavailable>
          <Unavailable className="rd-link" why={t("Zainteresowania członka są w panelu, ale symulator ich nie odtwarza: w B2B ważniejsza jest rola zawodowa.")}>
            {t("Zainteresowania członka")}
          </Unavailable>
          <Unavailable className="rd-link" why={t("Grupy członkowskie są niedostępne przy kierowaniu na Europejski Obszar Gospodarczy (od 2024 r., akt o usługach cyfrowych).")}>
            {t("Grupy członkowskie")}
          </Unavailable>
          <Unavailable className="rd-link" why={t("Wykluczanie atrybutów jest w panelu, ale symulator go nie odtwarza.")}>
            {t("Wyklucz")}
          </Unavailable>
        </div>
        <Msg issues={issues} path={`${base}.audience`} />

        <div className="li-expand">
          <Check label={t("Włącz rozszerzenie grupy odbiorców")} checked={a.advantagePlus} onChange={(v) => onChange({ ...s, audience: { ...a, advantagePlus: v } })} />
          <InfoTip>{t("LinkedIn pokaże reklamę także osobom „podobnym” do wybranych, spoza Twoich atrybutów. Domyślnie zaznaczone. Więcej zasięgu, ale precyzyjne kierowanie B2B się rozmywa.")}</InfoTip>
        </div>
        <p className="ads-muted">{t("Prognozowana grupa odbiorców: ok. {n} członków", { n: short(users) })}</p>
      </Card>

      <Card title={t("Umiejscowienia")} tip={t("Kanał LinkedIn to reklama między postami w aplikacji i na stronie. Sieć odbiorców LinkedIn to aplikacje i strony partnerów: tańsze wyświetlenia, ale ludzie nie są tam w roli zawodowej.")}>
        <div className="ads-stack">
          <Check label="LinkedIn" help={t("Kanał LinkedIn: zawsze włączony.")} checked disabled onChange={() => undefined} />
          <Check
            label={t("Sieć odbiorców LinkedIn")}
            help={t("Aplikacje i strony partnerów LinkedIn. Domyślnie włączona dla obrazów, karuzel i wideo.")}
            checked={network}
            onChange={(v) => onChange({ ...s, placements: { advantage: false, selected: v ? ["li_feed", LI_NETWORK] : ["li_feed"] } })}
          />
          <Msg issues={issues} path={`${base}.placements`} />
        </div>
      </Card>

      <Card title={t("Cel optymalizacji")} tip={t("Wynik, pod który LinkedIn optymalizuje wyświetlenia. Przy formularzach: Potencjalni klienci. Przy zgłoszeniach na stronie: Konwersje w witrynie z Insight Tagu.")}>
        {location && (
          <Field label={t("Cel optymalizacji")} error={errOf(issues, `${base}.performanceGoal`)} hint={goal ? t(goal.help) : undefined}>
            <select className="rd-select rd-select--wide" aria-label={t("Cel optymalizacji")} value={s.performanceGoal} onChange={(e) => onChange({ ...s, performanceGoal: e.target.value })}>
              {!goal && <option value="">{t("Wybierz cel optymalizacji")}</option>}
              {location.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {t(g.label)}
                </option>
              ))}
            </select>
          </Field>
        )}
        {website && (
          <>
            <Field label={goal?.needsPixel ? t("Konwersje") : t("Konwersje (opcjonalnie)")} tip={t("LinkedIn Insight Tag to kod na stronie klienta, który mierzy działania (np. wysłany formularz). API konwersji wysyła te same zdarzenia z serwera.")} error={errOf(issues, `${base}.pixel`)}>
              <select className="rd-select rd-select--wide" aria-label={t("Źródło konwersji")} value={s.pixel ? "tag" : ""} onChange={(e) => onChange({ ...s, pixel: e.target.value === "tag" })}>
                <option value="">{t("Brak konwersji")}</option>
                <option value="tag">{t("{client}: LinkedIn Insight Tag", { client: scenario.client.name })}</option>
              </select>
            </Field>
            {s.pixel && (
              <Field label={t("Typ konwersji")} error={errOf(issues, `${base}.event`)}>
                <select className="rd-select rd-select--wide" aria-label={t("Typ konwersji")} value={s.event} onChange={(e) => onChange({ ...s, event: e.target.value })}>
                  <option value="">{t("Wybierz konwersję")}</option>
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
      </Card>

      <Card title={t("Budżet i plan")}>
        {campaign.campaignBudget ? (
          <Field label={t("Budżet")}>
            <span>
              {t("Dynamiczny budżet grupy")}: {campaign.budget?.amount ?? 0} PLN
            </span>
          </Field>
        ) : (
          <Field label={t("Budżet")} error={errOf(issues, `${base}.budget`)} hint={t("Minimalny budżet dzienny: {min} PLN (ok. 10 USD).", { min: LI_MIN_DAILY })}>
            <BudgetInput id={`${s.id}-budget`} value={s.budget} onChange={(b) => onChange({ ...s, budget: b })} />
          </Field>
        )}
        <Field label={t("Plan")} error={errOf(issues, `${base}.start`) ?? errOf(issues, `${base}.end`)}>
          <div className="ads-row">
            <label className="rd-date">
              <span>{t("Data rozpoczęcia")}</span>
              <input className="rd-input rd-input--date" type="date" required value={s.start} onChange={(e) => e.target.value && onChange({ ...s, start: e.target.value })} />
            </label>
            {s.end !== null && (
              <label className="rd-date">
                <span>{t("Data zakończenia")}</span>
                <input className="rd-input rd-input--date" type="date" required min={s.start} value={s.end} onChange={(e) => e.target.value && onChange({ ...s, end: e.target.value })} />
              </label>
            )}
          </div>
          <Check label={t("Ustaw datę zakończenia")} checked={s.end !== null} onChange={(v) => onChange({ ...s, end: v ? (s.end ?? s.start) : null })} />
          <span className="ads-field__hint">{t("Czas konta: Europe/Warsaw. Dziś w kalendarzu zadania: {today}.", { today: scenario.today })}</span>
        </Field>
      </Card>

      <Card title={t("Strategia określania stawek")} tip={t("Ile LinkedIn może zapłacić w aukcji. Na start zostaw „Maksymalne dostarczanie”: LinkedIn sam dobiera stawki pod budżet.")}>
        <Field label="" error={errOf(issues, `${base}.bidStrategy`)} hint={t("W symulatorze strategia jest wspólna dla wszystkich grup reklam w kampanii.")}>
          <div className="ads-stack">
            {platform.bidStrategies.map((b) => (
              <Radio key={b.id} name={`${s.id}-bid`} label={t(b.label)} help={b.help ? t(b.help) : undefined} checked={campaign.bidStrategy === b.id} onChange={() => onBidStrategy(b.id)} />
            ))}
          </div>
        </Field>
        {needsBid && (
          <Field label={campaign.bidStrategy === "manual" ? t("Stawka") : t("Limit kosztu wyniku")} error={errOf(issues, `${base}.bidAmount`)} warning={warnOf(issues, `${base}.bidAmount`)}>
            <span className="rd-money">
              <input className="rd-input" type="number" min={0} max={100_000} step={0.01} value={s.bidAmount ?? ""} onChange={(e) => onChange({ ...s, bidAmount: e.target.value ? amount(e.target.value, 100_000) : null })} aria-label={t("Kwota stawki")} />
              <span>PLN</span>
            </span>
          </Field>
        )}
      </Card>
    </>
  );
}

// ── Reklama ──────────────────────────────────────────────────────────────────

const FORMATS: { id: Ad["format"]; label: string }[] = [
  { id: "single", label: "Pojedynczy obraz" },
  { id: "carousel", label: "Karuzela" },
  { id: "video", label: "Wideo" },
];

function formatHelp(t: T, id: Ad["format"]): string {
  switch (id) {
    case "video":
      return t("Film od 3 s do 30 min; najczęściej działają krótkie (do 30 s), z napisami, bo wiele osób ogląda bez dźwięku.");
    case "carousel":
      return t("Od 2 do {max} kart, każda z własnym obrazem i podpisem.", { max: LI_CAROUSEL_MAX });
    default:
      return t("Jeden obraz: 1,91:1 (1200 × 628), kwadrat 1:1 albo pion 4:5.");
  }
}

/** Formularz generowania potencjalnych klientów: nagłówek, szczegóły, pola z profilu, pytania, prywatność, potwierdzenie. */
function LeadFormEditor({ value: f, onChange, issues, base }: { value: LeadForm; onChange: (f: LeadForm) => void; issues: FormProps<Ad>["issues"]; base: string }) {
  const t = useTx();
  const set = (patch: Partial<LeadForm>) => onChange({ ...f, ...patch });
  const groups: ("Kontakt" | "Praca" | "Firma")[] = ["Kontakt", "Praca", "Firma"];
  const total = f.fields.length + f.questions.length;
  return (
    <Card title={t("Formularz generowania potencjalnych klientów")} tip={t("Formularz otwiera się w LinkedIn po kliknięciu reklamy i wypełnia się danymi z profilu. Odbiorca sprawdza je i wysyła jednym kliknięciem.")}>
      <Msg issues={issues} path={`${base}.leadForm`} />
      <Field label={t("Nazwa formularza")} hint={t("Widzisz ją tylko Ty, na liście formularzy.")}>
        <input className="rd-input" value={f.name} maxLength={200} onChange={(e) => set({ name: e.target.value })} aria-label={t("Nazwa formularza")} />
      </Field>
      <h4 className="li-sub">{t("Nagłówek")}</h4>
      <Field label={t("Nagłówek formularza")}>
        <input className="rd-input" value={f.headline} maxLength={60} placeholder={t("Np. Umów 20-minutowe demo")} onChange={(e) => set({ headline: e.target.value })} aria-label={t("Nagłówek formularza")} />
      </Field>
      <Field label={t("Szczegóły (opcjonalnie)")} hint={t("Co dostanie osoba, która wyśle formularz.")}>
        <textarea className="rd-input rd-textarea" rows={2} value={f.details} maxLength={300} onChange={(e) => set({ details: e.target.value })} aria-label={t("Szczegóły formularza")} />
      </Field>
      <h4 className="li-sub">
        {t("Szczegóły: pola formularza")} <small className="ads-muted">({total}/{LI_MAX_FIELDS})</small>
      </h4>
      <p className="ads-muted">{t("Pola z profilu LinkedIn wypełniają się same. Imię, nazwisko i e-mail są zaznaczone domyślnie.")}</p>
      <div className="li-fields">
        {groups.map((g) => (
          <div key={g} className="li-fields__group">
            <strong>{t(g)}</strong>
            {LI_FORM_FIELDS.filter((x) => x.group === g).map((x) => (
              <Check
                key={x.id}
                label={t(x.label)}
                checked={f.fields.includes(x.id)}
                disabled={!f.fields.includes(x.id) && total >= LI_MAX_FIELDS}
                onChange={(v) => set({ fields: v ? [...f.fields, x.id] : f.fields.filter((y) => y !== x.id) })}
              />
            ))}
          </div>
        ))}
      </div>
      <Field label={t("Pytania niestandardowe (najwyżej {max})", { max: LI_MAX_QUESTIONS })} hint={t("Odbiorca wpisuje odpowiedź sam, więc każde pytanie zmniejsza liczbę wysłanych formularzy.")}>
        <div className="ads-stack">
          {f.questions.map((q, i) => (
            <div key={i} className="ads-row">
              <input className="rd-input" value={q} maxLength={100} onChange={(e) => set({ questions: f.questions.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={t("Pytanie {n}", { n: i + 1 })} />
              <button type="button" className="ads-iconbtn" aria-label={t("Usuń pytanie {n}", { n: i + 1 })} onClick={() => set({ questions: f.questions.filter((_, j) => j !== i) })}>
                <Icon name="trash" size={14} />
              </button>
            </div>
          ))}
          {f.questions.length < LI_MAX_QUESTIONS && total < LI_MAX_FIELDS && (
            <button type="button" className="rd-link" onClick={() => set({ questions: [...f.questions, ""] })}>
              + {t("Dodaj pytanie")}
            </button>
          )}
        </div>
      </Field>
      <h4 className="li-sub">{t("Prywatność danych")}</h4>
      <Field label={t("Adres URL polityki prywatności")} error={errOf(issues, `${base}.leadForm.privacy`)}>
        <input className="rd-input" type="url" value={f.privacyUrl} maxLength={500} placeholder="https://" onChange={(e) => set({ privacyUrl: e.target.value.trim() })} aria-label={t("Adres URL polityki prywatności")} />
      </Field>
      <h4 className="li-sub">{t("Potwierdzenie")}</h4>
      <Field label={t("Wiadomość z podziękowaniem")} warning={warnOf(issues, `${base}.leadForm.thanks`)} error={errOf(issues, `${base}.leadForm.thanks`)}>
        <textarea className="rd-input rd-textarea" rows={2} value={f.thankYou} maxLength={300} placeholder={t("Np. Dziękujemy! Odezwiemy się w ciągu jednego dnia roboczego.")} onChange={(e) => set({ thankYou: e.target.value })} aria-label={t("Wiadomość z podziękowaniem")} />
      </Field>
      <Field label={t("Link w potwierdzeniu (opcjonalnie)")} hint={t("Np. kalendarz do umówienia demo albo strona z materiałem. Dodaj parametry UTM.")}>
        <input className="rd-input" type="url" value={f.thankYouUrl} maxLength={1000} placeholder="https://" onChange={(e) => set({ thankYouUrl: e.target.value.trim() })} aria-label={t("Link w potwierdzeniu")} />
      </Field>
    </Card>
  );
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
  const leadForm = adSet.conversionLocation === "lead_form";
  const available = ad.format === "video" ? scenario.creatives.filter((id) => kindOf(id) === "video") : scenario.creatives.filter((id) => kindOf(id) === "image");
  const setFormat = (format: Ad["format"]) => {
    const media = format === "video" ? ad.media.filter(isVideo).slice(0, 1) : format === "carousel" ? ad.media.filter((m) => !isVideo(m)).slice(0, LI_CAROUSEL_MAX) : ad.media.filter((m) => !isVideo(m)).slice(0, 1);
    set({ format, media });
  };
  const counter = (n: number, rec: number, max: number): ReactNode => (
    <span className={`ads-counter${n > max ? " is-over" : n > rec ? " is-warn" : ""}`}>
      {n}/{rec}
      {n > rec && n <= max ? ` · ${t("limit {max}", { max })}` : ""}
    </span>
  );

  return (
    <>
      <Card title={t("Nazwa reklamy (opcjonalnie)")}>
        <Field label="" error={errOf(issues, `${base}.name`)}>
          <input className="rd-input" value={ad.name} maxLength={255} onChange={(e) => set({ name: e.target.value })} aria-label={t("Nazwa reklamy")} />
        </Field>
      </Card>

      <Card title={t("Reklama")} tip={t("Reklama w kanale LinkedIn wygląda jak post strony firmy z etykietą „Promowane”. Ludzie są tu w roli zawodowej: działa konkret, liczby i wiarygodność.")}>
        <Field label={t("Strona firmy")} error={errOf(issues, `${base}.identity`)} hint={t("Strona firmy na LinkedIn, w imieniu której wyświetla się reklama.")}>
          <select className="rd-select rd-select--wide" aria-label={t("Strona firmy")} value={ad.identity} onChange={(e) => set({ identity: e.target.value })}>
            <option value="">{t("Wybierz stronę")}</option>
            <option value={scenario.client.page}>{scenario.client.page}</option>
          </select>
        </Field>
        <Field label={t("Format reklamy")} error={errOf(issues, `${base}.format`)}>
          <div className="rd-seg" role="radiogroup" aria-label={t("Format reklamy")}>
            {FORMATS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={ad.format === p.id} className={ad.format === p.id ? "is-on" : ""} onClick={() => setFormat(p.id)} title={formatHelp(t, p.id)}>
                {t(p.label)}
              </button>
            ))}
          </div>
          <span className="ads-field__hint">{formatHelp(t, ad.format)}</span>
          <div className="ads-row li-more">
            <Unavailable className="rd-link" why={t("Reklama z dokumentem (PDF do przeczytania w kanale) jest w panelu, ale symulator jej nie odtwarza.")}>
              {t("Dokument")}
            </Unavailable>
            <Unavailable className="rd-link" why={t("Reklamy w wiadomościach i konwersacjach trafiają do skrzynki LinkedIn. Symulator odtwarza tylko reklamy w kanale.")}>
              {t("Konwersacja")}
            </Unavailable>
            <Unavailable className="rd-link" why={t("Thought Leader Ad promuje post pracownika (np. prezesa) zamiast strony firmy. Symulator go nie odtwarza.")}>
              Thought Leader Ad
            </Unavailable>
          </div>
        </Field>
        <Field label={ad.format === "video" ? t("Film") : ad.format === "carousel" ? t("Obrazy") : t("Obraz")} error={errOf(issues, `${base}.media`)} warning={warnOf(issues, `${base}.media`)}>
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
              <Icon name="plus" size={14} /> {ad.media.length ? t("Zmień") : t("Dodaj z biblioteki")}
            </button>
            <span className="ads-muted">{t("Z biblioteki zasobów albo z komputera (zakładka „Prześlij własny plik”).")}</span>
          </div>
        </Field>
        <Field label={t("Tekst wstępu")} tip={t("Tekst nad obrazem. W kanale widać ok. 150 pierwszych znaków, reszta chowa się pod „…więcej”. Limit 3000 znaków.")} error={errOf(issues, `${base}.primaryText`)} warning={warnOf(issues, `${base}.primaryText`)}>
          <textarea className="rd-input rd-textarea" rows={3} value={ad.primaryText} maxLength={3000} placeholder={t("Np. Lista płac na 120 osób w 15 minut. Zobacz, jak to robi dział kadr z Opola.")} onChange={(e) => set({ primaryText: e.target.value })} aria-label={t("Tekst wstępu")} />
          {counter(ad.primaryText.length, LI_INTRO_VISIBLE, platform.limits.primaryText)}
        </Field>
        {ad.format !== "video" && (
          <Field label={t("Nagłówek")} tip={t("Tekst pod obrazem, obok przycisku. Zalecane do 70 znaków, limit 200.")} error={errOf(issues, `${base}.headline`)} warning={warnOf(issues, `${base}.headline`)}>
            <input className="rd-input" value={ad.headline} maxLength={200} placeholder={t("Np. Umów 20-minutowe demo")} onChange={(e) => set({ headline: e.target.value })} aria-label={t("Nagłówek")} />
            {counter(ad.headline.length, LI_HEADLINE_REC, platform.limits.headline)}
          </Field>
        )}
        <Field label={t("Wezwanie do działania (opcjonalnie)")} tip={t("Przycisk obok nagłówka. Ma mówić, co się stanie po kliknięciu.")}>
          <select className="rd-select rd-select--wide" aria-label={t("Wezwanie do działania")} value={ad.cta} onChange={(e) => set({ cta: e.target.value })}>
            {platform.ctas.map((o) => (
              <option key={o.id} value={o.id}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      {website && (
        <Card title={t("Miejsce docelowe")}>
          <Field label={t("Adres URL strony docelowej")} error={errOf(issues, `${base}.url`)}>
            <input className="rd-input" type="url" maxLength={500} aria-label={t("Adres URL strony docelowej")} value={ad.url} placeholder="https://www.example.com" onChange={(e) => set({ url: e.target.value.trim() })} />
          </Field>
          <Field label={t("Parametry URL")} tip={t("Parametry UTM dopisywane do adresu: dzięki nim Google Analytics wie, że wizyta przyszła z tej reklamy na LinkedIn.")} warning={warnOf(issues, `${base}.urlParams`)}>
            <input className="rd-input" maxLength={500} aria-label={t("Parametry URL")} value={ad.urlParams} placeholder="utm_source=linkedin&utm_medium=paid_social" onChange={(e) => set({ urlParams: e.target.value.trim() })} />
            <button type="button" className="rd-link" onClick={() => setParams(true)}>
              {t("Utwórz parametry URL")}
            </button>
          </Field>
        </Card>
      )}

      {leadForm &&
        (ad.leadForm ? (
          <LeadFormEditor value={ad.leadForm} onChange={(leadForm) => set({ leadForm })} issues={issues} base={base} />
        ) : (
          <Card title={t("Formularz generowania potencjalnych klientów")}>
            <Msg issues={issues} path={`${base}.leadForm`} />
            <button type="button" className="rd-btn rd-btn--primary" onClick={() => set({ leadForm: emptyLeadForm(`${campaign.name || scenario.client.name} | ${t("formularz")}`) })}>
              <Icon name="plus" size={14} /> {t("Utwórz formularz")}
            </button>
          </Card>
        ))}

      {picker && (
        <MediaPicker
          title={ad.format === "video" ? t("Wybierz film") : ad.format === "carousel" ? t("Wybierz obrazy") : t("Wybierz obraz")}
          libraryLabel={t("Biblioteka zasobów")}
          available={available}
          selected={ad.media}
          multiple={ad.format === "carousel"}
          onClose={() => setPicker(false)}
          onDone={(media) => {
            set({ media: ad.format === "carousel" ? media.slice(0, LI_CAROUSEL_MAX) : media.slice(0, 1) });
            setPicker(false);
          }}
        />
      )}
      {params && <UrlParamsDialog source={platform.terms.utmSource} value={ad.urlParams} campaignName={campaign.name} onClose={() => setParams(false)} onDone={(v) => (set({ urlParams: v }), setParams(false))} />}
    </>
  );
}
