"use client";

import { useState } from "react";
import { DEFAULT_PIN_KM, GEOS, geoOf } from "@/lib/ads/geo";
import { GOOGLE_CITY_RADII, GOOGLE_PIN_RADII } from "@/lib/ads/ui-options";
import type { Campaign, GoogleSettings, Issue, LocationTarget } from "@/lib/ads/model";
import { AUDIENCES, CONVERSION_GOALS, DAYS, FOCUS, LANGUAGES } from "@/lib/ads/platforms/google";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { Check, Icon, InfoTip, Radio, Toggle } from "../ui";
import { anchor, Card, Money, Msgs } from "./parts";

type StepProps = { draft: Campaign; g: GoogleSettings; setG: (patch: Partial<GoogleSettings>) => void; issues: Issue[]; scenario: PublicScenario; onChange: (c: Campaign) => void; target: string | null };

// ── Stawki ─────────────────────────────────────────────────────────────────────

export function BiddingStep({ draft, g, setG, issues, onChange }: StepProps) {
  const focus = FOCUS.find((f) => f.id === g.focus)!;
  const hasTarget = g.target !== null;
  return (
    <>
      <h1 className="gg-h1">Stawki</h1>
      <Card
        title="Stawki"
        id={anchor("google.focus")}
        aside={
          <>
            <strong style={{ color: "var(--ads-google-ink)" }}>{focus.strategy}</strong>
            <p style={{ marginTop: 6 }}>{focus.help}</p>
          </>
        }
      >
        <label className="gg-q" htmlFor="gg-focus">
          Na czym chcesz się skupić?
          <InfoTip>To wybór strategii ustalania stawek. Google sam licytuje w każdej aukcji: pod konwersje (telefony, formularze, zakupy), pod wartość konwersji, pod kliknięcia albo pod jak największy udział w wyświetleniach.</InfoTip>
        </label>
        <select
          id="gg-focus"
          className="gg-select"
          value={g.focus}
          onChange={(e) => {
            const f = e.target.value as GoogleSettings["focus"];
            onChange({ ...draft, bidStrategy: f, google: { ...g, focus: f, target: null, maxCpc: null } });
          }}
        >
          <optgroup label="Zalecane">
            {FOCUS.filter((f) => f.id !== "impression_share").map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Inne opcje optymalizacji">
            <option value="impression_share">Udział w wyświetleniach</option>
          </optgroup>
        </select>
        {focus.target && g.focus !== "impression_share" && (
          <Check checked={hasTarget} onChange={(v) => setG({ target: v ? (g.focus === "conversion_value" ? 400 : 50) : null })} label={focus.target} />
        )}
        {hasTarget && g.focus === "conversions" && (
          <div className="ads-stack">
            <span className="gg-q">
              Docelowy CPA <InfoTip>Średni koszt jednej konwersji, do którego Google ma dążyć. Za niski = reklama wyświetla się rzadko. Bez celu Google wydaje cały budżet na jak najwięcej konwersji.</InfoTip>
            </span>
            <Money value={g.target} onChange={(v) => setG({ target: v })} label="Docelowy CPA" />
          </div>
        )}
        {hasTarget && g.focus === "conversion_value" && (
          <div className="ads-stack">
            <span className="gg-q">Docelowy ROAS</span>
            <Money value={g.target} onChange={(v) => setG({ target: v })} label="Docelowy ROAS" suffix="%" />
          </div>
        )}
        {g.focus === "impression_share" && (
          <div className="ads-stack">
            <span className="gg-q">Docelowy udział w wyświetleniach</span>
            <Money value={g.target} onChange={(v) => setG({ target: v })} label="Docelowy udział w wyświetleniach" suffix="%" />
          </div>
        )}
        {(g.focus === "clicks" || g.focus === "impression_share") && (
          <>
            <Check checked={g.maxCpc !== null} onChange={(v) => setG({ maxCpc: v ? 5 : null })} label="Ustaw limit maksymalnej stawki CPC" />
            {g.maxCpc !== null && <Money value={g.maxCpc} onChange={(v) => setG({ maxCpc: v })} label="Limit maksymalnej stawki CPC" max={10_000} />}
          </>
        )}
        <Msgs issues={issues} path="google.target" />
        <Msgs issues={issues} path="google.maxCpc" />
        <p className="gg-help">Po utworzeniu kampanii w ustawieniach są dostępne także inne strategie ustalania stawek.</p>
      </Card>

      <Card title="Cele konwersji" id={anchor("google.conversionGoals")} sub="Ta kampania będzie optymalizowana pod wybrane działania" tip="Konwersja to działanie, które ma wartość dla firmy: telefon, wysłany formularz, zakup. Tag Google na stronie klienta mierzy te działania; tu wybierasz, które z nich kampania ma liczyć i pod które ma licytować.">
        {CONVERSION_GOALS.map((c) => (
          <Check
            key={c.id}
            checked={g.conversionGoals.includes(c.id)}
            onChange={(v) => setG({ conversionGoals: v ? [...g.conversionGoals, c.id] : g.conversionGoals.filter((x) => x !== c.id) })}
            label={c.label}
            help={c.help}
          />
        ))}
        <Msgs issues={issues} path="google.conversionGoals" />
      </Card>
    </>
  );
}

// ── Ustawienia kampanii ────────────────────────────────────────────────────────

const CITY_RADII = GOOGLE_CITY_RADII;
const PIN_RADII = GOOGLE_PIN_RADII;

function LocationPicker({ g, setG }: { g: GoogleSettings; setG: (p: Partial<GoogleSettings>) => void }) {
  const mode = g.locations.length === 1 && g.locations[0].id === "WORLD" ? "world" : g.locations.length === 1 && g.locations[0].id === "PL" && !g.locations[0].radiusKm ? "pl" : "custom";
  const [adding, setAdding] = useState("");
  const set = (locations: LocationTarget[]) => setG({ locations });
  return (
    <>
      <Radio name="gg-loc" checked={mode === "world"} onChange={() => set([{ id: "WORLD" }])} label="Wszystkie kraje i terytoria" />
      <Radio name="gg-loc" checked={mode === "pl"} onChange={() => set([{ id: "PL" }])} label="Polska" />
      <Radio name="gg-loc" checked={mode === "custom"} onChange={() => mode !== "custom" && set([])} label="Wpisz inną lokalizację" />
      {mode === "custom" && (
        <div className="ads-stack" style={{ marginLeft: 32 }}>
          {g.locations.map((l, i) => {
            const geo = geoOf(l.id);
            return (
              <div key={`${l.id}-${i}`} className="gg-row">
                <span className="gg-chip">
                  <Icon name="pin" size={14} /> {geo?.label ?? l.id}
                  <small className="ads-muted">{geo?.hint}</small>
                </span>
                {(geo?.kind === "city" || geo?.kind === "address") && (
                  <select className="gg-select gg-input--sm" style={{ minWidth: 0 }} aria-label="Promień" value={l.radiusKm ?? (geo.kind === "address" ? DEFAULT_PIN_KM : 0)} onChange={(e) => set(g.locations.map((x, j) => (j === i ? { id: x.id, ...(Number(e.target.value) ? { radiusKm: Number(e.target.value) } : {}) } : x)))}>
                    {(geo.kind === "address" ? PIN_RADII : CITY_RADII).map((r) => (
                      <option key={r} value={r}>
                        {r ? `+ ${r} km` : "tylko miasto"}
                      </option>
                    ))}
                  </select>
                )}
                <button type="button" className="ads-iconbtn" aria-label={`Usuń ${geo?.label ?? l.id}`} onClick={() => set(g.locations.filter((_, j) => j !== i))}>
                  <Icon name="close" size={14} />
                </button>
              </div>
            );
          })}
          {g.locations.length < 25 ? (
            <select className="gg-select" aria-label="Dodaj lokalizację" value={adding} onChange={(e) => (setAdding(""), e.target.value && set([...g.locations, { id: e.target.value }]))}>
              <option value="">Wpisz lokalizację, na którą chcesz kierować…</option>
              {GEOS.filter((x) => x.id !== "WORLD" && !g.locations.some((l) => l.id === x.id)).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label} · {x.hint}
                </option>
              ))}
            </select>
          ) : (
            <span className="gg-help">W symulatorze kampania może mieć najwyżej 25 lokalizacji. Usuń którąś, żeby dodać nową.</span>
          )}
        </div>
      )}
    </>
  );
}

/** Pola schowane pod „Więcej ustawień”: sekcja otwiera się sama, gdy jest w nich błąd albo prowadzi do nich link. */
const MORE = /^google\.(schedule|start|end|trackingTemplate|urlSuffix|autoTagging)/;

export function SettingsStep({ g, setG, issues, target }: StepProps) {
  const [more, setMore] = useState(!!(g.schedule || g.end || g.urlSuffix || g.trackingTemplate || !g.autoTagging || issues.some((i) => MORE.test(i.path)) || (target && MORE.test(target))));
  const hidden = !more && issues.some((i) => i.level === "error" && MORE.test(i.path));
  return (
    <>
      <h1 className="gg-h1">Ustawienia kampanii</h1>
      <p className="gg-sub">Aby dotrzeć do właściwych osób, zacznij od zdefiniowania najważniejszych ustawień kampanii</p>
      <Card title="Sieci" id={anchor("google.display")}>
        <Check
          checked={g.searchPartners}
          onChange={(v) => setG({ searchPartners: v })}
          label="Sieć partnerów wyszukiwania Google (zalecane)"
          help="Reklamy mogą się wyświetlać obok wyników wyszukiwania Google i w innych witrynach partnerów wyszukiwania, gdy użytkownicy szukają haseł związanych z Twoimi słowami kluczowymi."
        />
        <Check
          checked={g.display}
          onChange={(v) => setG({ display: v })}
          label="Sieć reklamowa Google (zalecane)"
          help="Reklamy mogą się wyświetlać w odpowiednich witrynach, filmach i aplikacjach w Google (np. YouTube) i w internecie, gdy masz niewykorzystany budżet sieci wyszukiwania."
        />
        <Msgs issues={issues} path="google.display" />
      </Card>

      <Card title="Lokalizacje" id={anchor("google.locations")} sub="Wybierz lokalizacje, na które chcesz kierować reklamy">
        <LocationPicker g={g} setG={setG} />
        <Msgs issues={issues} path="google.locations" />
        <div className="ads-stack" style={{ marginTop: 6 }}>
          <span className="gg-q">
            Opcje lokalizacji · Uwzględnij
            <InfoTip>„Obecność” to ludzie, którzy są w lokalizacji albo regularnie w niej bywają. „Obecność lub zainteresowanie” dodaje osoby spoza niej, które tylko szukają informacji o tym miejscu (np. ktoś z Warszawy szuka hotelu w Gdańsku). Dla lokalnej usługi to zwykle przepalony budżet.</InfoTip>
          </span>
          <Radio
            name="gg-locmode"
            checked={g.locationMode === "interest"}
            onChange={() => setG({ locationMode: "interest" })}
            label="Obecność lub zainteresowanie: osoby przebywające w uwzględnionych lokalizacjach, regularnie w nich bywające lub nimi zainteresowane (zalecane)"
          />
          <Radio name="gg-locmode" checked={g.locationMode === "presence"} onChange={() => setG({ locationMode: "presence" })} label="Obecność: osoby przebywające w uwzględnionych lokalizacjach lub regularnie w nich bywające" />
          <Msgs issues={issues} path="google.locationMode" />
        </div>
      </Card>

      <Card title="Języki" id={anchor("google.languages")} sub="Wybierz języki, którymi posługują się Twoi klienci">
        <div className="gg-row">
          {g.languages.map((id) => (
            <span key={id} className="gg-chip">
              {LANGUAGES.find((l) => l.id === id)?.label ?? id}
              <button type="button" className="ads-iconbtn" style={{ width: 22, height: 22 }} aria-label="Usuń język" onClick={() => setG({ languages: g.languages.filter((x) => x !== id) })}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          <select className="gg-select gg-input--sm" aria-label="Dodaj język" value="" onChange={(e) => e.target.value && setG({ languages: [...g.languages, e.target.value] })}>
            <option value="">Zacznij wpisywać lub wybierz język…</option>
            {LANGUAGES.filter((l) => !g.languages.includes(l.id)).map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <Msgs issues={issues} path="google.languages" />
      </Card>

      <Card title="Segmenty odbiorców" id={anchor("google.audiences")} sub="Wybierz segmenty odbiorców, które chcesz dodać do kampanii" open={g.audiences.length > 0 || target === "google.audiences" || issues.some((i) => i.path.startsWith("google.audiences"))}>
        {AUDIENCES.map((a) => (
          <Check key={a.id} checked={g.audiences.includes(a.id)} onChange={(v) => setG({ audiences: v ? [...g.audiences, a.id] : g.audiences.filter((x) => x !== a.id) })} label={a.label} help={a.help} />
        ))}
        <span className="gg-q">
          Ustawienie kierowania
          <InfoTip>„Obserwacja” niczego nie zawęża: reklama wyświetla się wszystkim, a w raportach widzisz, jak działają wybrane segmenty. „Kierowanie” pokazuje reklamę tylko osobom z segmentów, czyli w wyszukiwarce mocno ogranicza zasięg.</InfoTip>
        </span>
        <Radio name="gg-aud" checked={g.audienceMode === "targeting"} onChange={() => setG({ audienceMode: "targeting" })} label="Kierowanie" help="Zawęź zasięg kampanii do wybranych segmentów" />
        <Radio name="gg-aud" checked={g.audienceMode === "observation"} onChange={() => setG({ audienceMode: "observation" })} label="Obserwacja (zalecane)" help="Nie zawężaj zasięgu kampanii" />
        <Msgs issues={issues} path="google.audiences" />
      </Card>

      <button type="button" className="gg-btn" style={{ alignSelf: "flex-start" }} aria-expanded={more} onClick={() => setMore((m) => !m)}>
        <Icon name="gear" size={16} /> {more ? "Mniej ustawień" : "Więcej ustawień"}
        {hidden && <Icon name="error" size={16} className="gg-err-icon" />}
      </button>
      {more && (
        <>
          <Card title="Harmonogram reklam" id={anchor("google.schedule")}>
            <Radio name="gg-sched" checked={!g.schedule} onChange={() => setG({ schedule: null })} label="Wszystkie dni, cała doba" />
            <Radio name="gg-sched" checked={!!g.schedule} onChange={() => setG({ schedule: g.schedule ?? { days: [0, 1, 2, 3, 4], from: 8, to: 20 } })} label="Wybrane dni i godziny" />
            {g.schedule && (
              <div className="gg-row" style={{ marginLeft: 32 }}>
                {DAYS.map((d, i) => (
                  <Check key={d} checked={g.schedule!.days.includes(i)} onChange={(v) => setG({ schedule: { ...g.schedule!, days: v ? [...g.schedule!.days, i].sort() : g.schedule!.days.filter((x) => x !== i) } })} label={d} />
                ))}
                <select className="gg-select gg-input--sm" style={{ minWidth: 0 }} aria-label="Od godziny" value={g.schedule.from} onChange={(e) => setG({ schedule: { ...g.schedule!, from: Number(e.target.value) } })}>
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {h}:00
                    </option>
                  ))}
                </select>
                <span>do</span>
                <select className="gg-select gg-input--sm" style={{ minWidth: 0 }} aria-label="Do godziny" value={g.schedule.to} onChange={(e) => setG({ schedule: { ...g.schedule!, to: Number(e.target.value) } })}>
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h + 1} value={h + 1}>
                      {h + 1 === 24 ? "24:00" : `${h + 1}:00`}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Msgs issues={issues} path="google.schedule" />
          </Card>
          <Card title="Data rozpoczęcia i zakończenia" id={anchor("google.start")}>
            <div className="gg-row">
              <div className="gg-outlined">
                <label htmlFor="gg-start">Data rozpoczęcia</label>
                <input id="gg-start" className="gg-input gg-input--date" type="date" value={g.start} onChange={(e) => e.target.value && setG({ start: e.target.value })} required />
              </div>
              <div className="gg-outlined">
                <label htmlFor="gg-end">Data zakończenia</label>
                <input id="gg-end" className="gg-input gg-input--date" type="date" value={g.end ?? ""} onChange={(e) => setG({ end: e.target.value || null })} />
              </div>
              {g.end && (
                <button type="button" className="gg-btn gg-btn--small" onClick={() => setG({ end: null })}>
                  Brak daty zakończenia
                </button>
              )}
            </div>
            <Msgs issues={issues} path="google.start" />
            <Msgs issues={issues} path="google.end" />
          </Card>
          <Card title="Opcje adresu URL kampanii" id={anchor("google.urlSuffix")} tip="Automatyczne tagowanie dopisuje do adresu parametr gclid, dzięki któremu Google Analytics wie, że wizyta przyszła z reklamy. Bez niego trzeba dodać parametry UTM w sufiksie końcowego URL.">
            <Check checked={g.autoTagging} onChange={(v) => setG({ autoTagging: v })} label="Automatyczne tagowanie (ustawienie konta)" help="Dodaje do końcowego URL parametr gclid. Potrzebne do połączenia z Google Analytics i importu konwersji." />
            <div className="gg-outlined">
              <label htmlFor="gg-tpl">Szablon śledzenia</label>
              <input id="gg-tpl" maxLength={500} className="gg-input" placeholder="{lpurl}?…" value={g.trackingTemplate} onChange={(e) => setG({ trackingTemplate: e.target.value })} />
            </div>
            <Msgs issues={issues} path="google.trackingTemplate" />
            <div className="gg-outlined">
              <label htmlFor="gg-suffix">Sufiks końcowego URL</label>
              <input id="gg-suffix" maxLength={500} className="gg-input" placeholder="utm_source=google&utm_medium=cpc&utm_campaign=…" value={g.urlSuffix} onChange={(e) => setG({ urlSuffix: e.target.value })} />
            </div>
            <Msgs issues={issues} path="google.urlSuffix" />
          </Card>
        </>
      )}
    </>
  );
}

// ── AI Max ─────────────────────────────────────────────────────────────────────

export function AiMaxStep({ g, setG }: StepProps) {
  return (
    <>
      <h1 className="gg-h1">AI Max</h1>
      <Card title="AI Max w kampaniach w sieci wyszukiwania" aside={<p>AI Max to zestaw funkcji, w którym Google sam rozszerza słowa kluczowe, przepisuje nagłówki pod zapytanie i wybiera podstronę. Dobre przy dużych budżetach i dobrze mierzonych konwersjach. Przy małej, lokalnej kampanii łatwo o kliknięcia z niepowiązanych zapytań.</p>}>
        <div className="gg-row" style={{ justifyContent: "space-between" }}>
          <span className="gg-q">Optymalizuj kampanię za pomocą AI Max</span>
          <Toggle on={g.aiMax} onChange={(v) => setG({ aiMax: v })} label="Optymalizuj kampanię za pomocą AI Max" />
        </div>
        <ul className="ads-tips">
          <li>
            <strong>Dopasowanie do wyszukiwanego hasła:</strong> słowa kluczowe działają jak dopasowanie przybliżone, a Google szuka też zapytań „podobnych” do treści strony.
          </li>
          <li>
            <strong>Dostosowywanie tekstu:</strong> Google składa nagłówki z treści strony i Twoich reklam.
          </li>
          <li>
            <strong>Rozszerzanie końcowego URL:</strong> Google może skierować ruch na inną podstronę niż wskazana.
          </li>
        </ul>
        <p className="gg-help">W symulatorze AI Max zamienia wszystkie słowa kluczowe na dopasowanie przybliżone. Wykluczające słowa kluczowe działają nadal.</p>
      </Card>
    </>
  );
}

// ── Budżet ─────────────────────────────────────────────────────────────────────

const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5);

export function BudgetStep({ draft, issues, scenario, onChange }: StepProps) {
  const daily = (scenario.ideas ?? []).reduce((a, x) => a + x.monthly, 0) / 30.4;
  const rec = round5(daily * 0.07 * 6);
  const options = [...new Set([round5(rec * 1.35), rec, round5(rec * 0.7)])];
  const amount = draft.budget?.amount ?? 0;
  // Tryb „niestandardowy” pamiętamy osobno: inaczej pole znika w trakcie pisania, gdy kwota chwilowo równa się którejś propozycji.
  const [customMode, setCustomMode] = useState(!options.includes(amount));
  const custom = customMode || !options.includes(amount);
  const set = (v: number) => onChange({ ...draft, campaignBudget: true, budget: { kind: "daily", amount: v } });
  return (
    <>
      <h1 className="gg-h1">Budżet</h1>
      <p className="gg-sub">Wybierz średnią kwotę, jaką chcesz wydawać każdego dnia</p>
      <section className="gg-card">
        <div className="gg-card__body gg-budget">
          {options.map((v) => (
            <div key={v} className={`gg-budget__opt${!custom && amount === v ? " is-on" : ""}`}>
              <Radio name="gg-budget" checked={!custom && amount === v} onChange={() => (setCustomMode(false), set(v))} label={`${v.toFixed(2).replace(".", ",")} zł`} />
              {v === rec && <span className="gg-budget__rec">Zalecane</span>}
              {!custom && amount === v && (
                <dl className="gg-budget__stats">
                  <div>
                    <dt>Tyg. kliknięcia</dt>
                    <dd>{Math.round((v * 7) / 6)}</dd>
                  </div>
                  <div>
                    <dt>Tyg. koszt</dt>
                    <dd>{(v * 7).toFixed(2).replace(".", ",")} zł</dd>
                  </div>
                </dl>
              )}
            </div>
          ))}
          <div className={`gg-budget__opt${custom ? " is-on" : ""}`}>
            <Radio name="gg-budget" checked={custom} onChange={() => setCustomMode(true)} label="Ustaw budżet niestandardowy" />
            {custom && (
              <div style={{ margin: "10px 0 0 32px" }}>
                <Money value={amount || null} onChange={(v) => set(v ?? 0)} label="Średni budżet dzienny" max={100_000} />
              </div>
            )}
          </div>
          <Msgs issues={issues} path="budget" exact />
          <p className="gg-help">
            W skali miesiąca nie zapłacisz więcej niż średni budżet dzienny pomnożony przez średnią liczbę dni w miesiącu (30,4). W niektóre dni możesz wydać mniej, a w inne nawet dwa razy więcej.
          </p>
        </div>
      </section>
    </>
  );
}
