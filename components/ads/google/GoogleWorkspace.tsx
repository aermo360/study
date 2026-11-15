"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import type { AdsBackend } from "../backend";
import { newId } from "@/lib/ads/draft";
import { day as dayLabel, zl } from "@/lib/ads/format";
import { parseKeyword } from "@/lib/ads/keywords";
import type { Campaign } from "@/lib/ads/model";
import { createGoogleCampaign, googlePlatform } from "@/lib/ads/platforms/google";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { Icon } from "../ui";
import { useWorkspace } from "../useWorkspace";
import { NewCampaign } from "./NewCampaign";
import { reveal, STEPS, type StepId } from "./parts";
import { AdGroupsTable, AdsTable, CampaignsTable, KeywordsTable, NegativesTable, ShareCards, TermsTable, type DayRange, type Switch, type View } from "./Tables";
import { Wizard } from "./Wizard";

const MENU: { id: View; label: string; sub?: boolean }[] = [
  { id: "overview", label: "Przegląd" },
  { id: "campaigns", label: "Kampanie" },
  { id: "adgroups", label: "Grupy reklam" },
  { id: "ads", label: "Reklamy" },
  { id: "keywords", label: "Słowa kluczowe do wyszukiwania", sub: true },
  { id: "terms", label: "Wyszukiwane hasła", sub: true },
  { id: "negatives", label: "Wykluczające słowa kluczowe", sub: true },
];

/** Lewa szyna. Płatności i administracja konta są poza symulatorem: wyszarzone, a kliknięcie mówi dlaczego. */
const RAIL = [
  { id: "campaigns", icon: "megaphone", label: "Kampanie" },
  { id: "goals", icon: "goal", label: "Cele" },
  { id: "tools", icon: "tools", label: "Narzędzia" },
  { id: "billing", icon: "billing", label: "Płatności", off: true },
  { id: "admin", icon: "gear", label: "Administracja", off: true },
] as const;

/** Widoki z metrykami, w których działa wybór zakresu dat (słowa i hasła pokazują wtedy uwagę o całym okresie). */
const RANGED: View[] = ["campaigns", "adgroups", "ads", "keywords", "terms"];

type Hit = { label: string; hint: string; go: () => void };

/** „Szukaj stron lub kampanii”: podpowiada strony panelu, kampanię, grupy reklam i kroki kreatora; strzałki, Enter, Escape. */
function PageSearch({ hits }: { hits: Hit[] }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const needle = q.trim().toLowerCase();
  const list = needle ? hits.filter((h) => `${h.label} ${h.hint}`.toLowerCase().includes(needle)) : hits;
  const cur = Math.min(at, Math.max(0, list.length - 1));
  const pick = (h: Hit | undefined) => {
    if (!h) return;
    setQ("");
    setOpen(false);
    input.current?.blur();
    h.go();
  };
  return (
    <div className="gg-top__search">
      <Icon name="search" size={18} />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Szukaj stron lub kampanii"
        aria-expanded={open && list.length > 0}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={open && list.length > 0 ? `${id}-${cur}` : undefined}
        placeholder="Szukaj stron lub kampanii"
        value={q}
        onChange={(e) => (setQ(e.target.value), setOpen(true), setAt(0))}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setAt((cur + (e.key === "ArrowDown" ? 1 : list.length - 1)) % Math.max(1, list.length));
          } else if (e.key === "Enter") {
            e.preventDefault();
            pick(list[cur]);
          } else if (e.key === "Escape") {
            setQ("");
            setOpen(false);
          }
        }}
      />
      {open && (list.length > 0 || needle) && (
        <ul id={id} role="listbox" className="gg-search__list" aria-label="Wyniki wyszukiwania">
          {list.map((h, i) => (
            <li key={i} id={`${id}-${i}`} role="option" aria-selected={i === cur} className={i === cur ? "is-on" : ""} onMouseDown={(e) => (e.preventDefault(), pick(h))} onMouseEnter={() => setAt(i)}>
              <span>{h.label}</span>
              <small>{h.hint}</small>
            </li>
          ))}
          {list.length === 0 && <li className="gg-search__empty">Nic nie pasuje do „{q}”.</li>}
        </ul>
      )}
    </div>
  );
}

/** Panel Google Ads dla jednego scenariusza: szyna z „Utwórz”, menu strony, tabele, kreator i wyniki. */
export function GoogleWorkspace({ backend, opened, rev, onBack, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const w = useWorkspace({ backend, opened, rev, onChanged });
  const { scenario: s, rounds, draft, setDraft, saveState, flush, busy, published, publishes, grade, results, message, setMessage, serverIssues, setServerIssues } = w;
  const [mode, setMode] = useState<"table" | "new" | "wizard">(!opened.published && opened.draft.google && s.kind === "brief" ? "wizard" : "table");
  const [view, setView] = useState<View>(opened.published ? "overview" : "campaigns");
  const [step, setStep] = useState<StepId>("bidding");
  const [target, setTarget] = useState<string | null>(null);
  const [brief, setBrief] = useState(!opened.published);
  const [range, setRange] = useState<DayRange>(null);

  const localIssues = useMemo(() => googlePlatform.validate(draft, s.today, () => undefined), [draft, s.today]);
  const issues = serverIssues ?? localIssues;

  // Tabela pokazuje kampanię opublikowaną (z wynikami), a przed publikacją wersję roboczą.
  const shown: Campaign | null = results && published ? results.current : draft.google ? draft : null;
  const draftOnly = !results;
  const sim = results?.sim ?? null;
  const changed = !!(results && published && !rounds && JSON.stringify(draft) !== JSON.stringify(results.current));
  const period = sim ? `${dayLabel(sim.campaign.days[0]?.date ?? s.brief.start)} – ${dayLabel(sim.campaign.days.at(-1)?.date ?? s.brief.start)}` : "Brak danych";
  const nextDay = results ? results.day + 1 : 1;
  const ended = rounds && !!results && results.day >= results.lastDay;

  const publish = async () => {
    await flush();
    if (await w.publish()) {
      setMode("table");
      setView("overview");
      setBrief(false);
      setServerIssues(null);
    }
  };

  const reset = async () => {
    const d = await w.reset();
    if (!d) return;
    setMode(d.google && s.kind === "brief" ? "wizard" : "table");
    setStep("bidding");
    setTarget(null);
    setView("campaigns");
  };

  const republish = published ? " Opublikuj kampanię ponownie, żeby zmiana zadziałała." : "";

  // Akcje z raportu wyszukiwanych haseł i listy wykluczeń: w briefie i „napraw konto” zmieniają wersję roboczą,
  // w rundach są decyzjami od jutra. Kilka haseł naraz to jedna zmiana szkicu albo decyzje po kolei (żadna nie ginie).
  const addNegatives = async (texts: string[]) => {
    if (rounds) {
      if (shown) for (const text of texts) await w.decide({ day: nextDay, kind: "negative", target: shown.id, text });
      return;
    }
    if (!draft.google) return;
    const fresh = texts.filter((t) => !draft.google!.negatives.includes(t));
    if (fresh.length === 0) return setMessage({ kind: "info", text: "Te wykluczające słowa kluczowe już są w wersji roboczej." });
    setDraft({ ...draft, google: { ...draft.google, negatives: [...draft.google.negatives, ...fresh].slice(0, 300) } });
    setMessage({ kind: "info", text: `Dodano wykluczające słowa kluczowe do wersji roboczej: ${fresh.join(", ")}.${republish}` });
  };
  const addKeywords = async (texts: string[], adSetId: string) => {
    if (rounds) {
      for (const text of texts) await w.decide({ day: nextDay, kind: "keyword", target: adSetId, text });
      return;
    }
    const set = draft.adSets.find((x) => x.id === adSetId);
    if (!set) return setMessage({ kind: "error", text: "Tej grupy reklam nie ma już w wersji roboczej. Wybierz inną grupę." });
    const fresh = texts.filter((t) => !(set.keywords ?? []).includes(t));
    if (fresh.length === 0) return setMessage({ kind: "info", text: `Te słowa kluczowe już są w grupie „${set.name}”.` });
    setDraft({ ...draft, adSets: draft.adSets.map((x) => (x.id === adSetId ? { ...x, keywords: [...(x.keywords ?? []), ...fresh].slice(0, 200) } : x)) });
    setMessage({ kind: "info", text: `Dodano do grupy „${set.name}” w wersji roboczej: ${fresh.join(", ")}.${republish}` });
  };
  const removeNegative = (raw: string) => draft.google && setDraft({ ...draft, google: { ...draft.google, negatives: draft.google.negatives.filter((x) => x !== raw) } });

  const canEdit = !rounds && !!draft.google;
  const openWizard = (st: StepId = "bidding", t: string | null = null) => {
    setServerIssues(null);
    setStep(st);
    setTarget(t);
    setMode("wizard");
    reveal(t);
  };
  const toTable = (v: View) => {
    if (mode === "wizard") void flush();
    setMode("table");
    setView(v);
  };

  // Włącz/wstrzymaj w tabelach: zmienia wersję roboczą (w rundach nie ma takiej decyzji, więc nie ma też przełącznika).
  const sw: Switch | undefined = canEdit
    ? {
        on: (id) => (id === draft.id ? draft.on : (draft.adSets.find((x) => x.id === id)?.on ?? draft.adSets.flatMap((x) => x.ads).find((a) => a.id === id)?.on)),
        set: (id, on) => {
          setDraft(id === draft.id ? { ...draft, on } : { ...draft, adSets: draft.adSets.map((x) => (x.id === id ? { ...x, on } : { ...x, ads: x.ads.map((a) => (a.id === id ? { ...a, on } : a)) })) });
          if (published) setMessage({ kind: "info", text: `Zmiana stanu jest w wersji roboczej.${republish}` });
        },
      }
    : undefined;

  const info = (text: string) => setMessage({ kind: "info", text });
  const rail = (id: (typeof RAIL)[number]["id"]) => {
    if (id === "campaigns") return toTable("campaigns");
    if (id === "goals") {
      info("Cele konwersji (połączenia, formularze, zakupy) mierzy tag Google na stronie klienta. W symulatorze są już skonfigurowane, a kampania wybiera, pod które z nich licytuje: w kreatorze, w kroku „Stawki”.");
      if (canEdit) openWizard("bidding", "google.conversionGoals");
      return;
    }
    if (id === "tools") {
      if (canEdit) {
        info("Planer słów kluczowych: w symulatorze pomysły na słowa ze strony klienta (z liczbą wyszukiwań miesięcznie) są w kreatorze, w kroku „Słowa kluczowe i reklamy”.");
        return openWizard("ads", draft.adSets[0]?.id ?? null);
      }
      info(rounds ? "W rundach nowe słowa kluczowe i wykluczenia dodajesz z raportu „Wyszukiwane hasła”." : "Najpierw utwórz kampanię: pomysły na słowa kluczowe pojawią się w kreatorze.");
      if (rounds) toTable("terms");
      return;
    }
    if (id === "billing") return info("Płatności nie są częścią symulatora: to konto ćwiczebne i nic nie jest naprawdę płatne. Budżet dzienny ustawiasz w kampanii.");
    info("Administracja kontem (dostęp użytkowników, powiązane konta, ustawienia konta) nie jest częścią symulatora.");
  };
  const create = () => {
    if (rounds) return info("W rundach optymalizacji nie tworzysz nowej kampanii: zmieniasz działającą kampanię decyzjami od następnego dnia.");
    if (draft.google) return info("W tym zadaniu jest jedna kampania. Zmień ją przyciskiem „Edytuj kampanię” albo kliknij „Zacznij od nowa”.");
    setMode("new");
  };

  const hits: Hit[] = [
    ...MENU.map((m) => ({ label: m.label, hint: "Strona", go: () => toTable(m.id) })),
    ...(shown ? [{ label: shown.name || "Kampania bez nazwy", hint: "Kampania", go: () => toTable("campaigns") }] : []),
    ...(shown?.adSets ?? []).map((x) => ({ label: x.name, hint: "Grupa reklam", go: () => (canEdit && draft.adSets.some((d) => d.id === x.id) ? openWizard("ads", x.id) : toTable("adgroups")) })),
    ...(canEdit ? STEPS.map((st) => ({ label: st.label, hint: "Edycja kampanii", go: () => openWizard(st.id) })) : []),
    { label: "Brief klienta", hint: "Panel boczny", go: () => setBrief(true) },
  ];
  const days = sim?.campaign.days ?? [];
  const rangeValue = range ? `${range[0]}-${range[1]}` : "all";

  return (
    <div className={`ads-gg${brief ? " has-brief" : ""}`}>
      <header className="gg-top">
        <button type="button" className="gg-top__back" title="Wróć do listy zadań" aria-label="Wróć do listy zadań" onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={20} />
        </button>
        <span className="gg-top__brand">
          <strong>Reklamy w wyszukiwarce</strong>
          <small>panel symulacyjny</small>
        </span>
        <PageSearch hits={hits} />
        <span className="ads-toolbar__spacer" />
        {!rounds && (opened.published || published || draft.google) && (
          <button type="button" className="gg-btn" onClick={reset}>
            Zacznij od nowa
          </button>
        )}
        <button type="button" className={`gg-btn gg-btn--outline${brief ? " gg-chip--blue" : ""}`} aria-pressed={brief} onClick={() => setBrief((b) => !b)}>
          <Icon name="brief" size={16} /> Brief klienta
        </button>
        <span className="gg-top__account">
          <span>{s.client.name} (konto symulacyjne)</span>
          <span className="gg-top__avatar">{s.client.name.slice(0, 1)}</span>
        </span>
      </header>

      {message && (
        <div className={`ads-banner ads-banner--${message.kind}`} role="status" style={{ margin: 0, borderRadius: 0 }}>
          {message.text}
          <button type="button" className="ads-iconbtn" aria-label="Zamknij" onClick={() => setMessage(null)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      <div className={`gg-shell${mode !== "table" ? " gg-shell--wizard" : ""}`}>
        <nav className="gg-rail" aria-label="Główne menu">
          <button type="button" className="gg-rail__create" aria-disabled={!!draft.google || rounds} onClick={create} title={rounds ? "W rundach nie tworzysz kampanii" : draft.google ? "W tym zadaniu jest jedna kampania" : "Utwórz kampanię"}>
            <span>
              <Icon name="plus" size={26} />
            </span>
            Utwórz
          </button>
          {RAIL.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`gg-rail__item${r.id === "campaigns" ? " is-active" : ""}`}
              aria-disabled={"off" in r ? true : undefined}
              aria-current={r.id === "campaigns" ? "page" : undefined}
              onClick={() => rail(r.id)}
            >
              <i>
                <Icon name={r.icon} size={20} />
              </i>
              {r.label}
            </button>
          ))}
        </nav>

        {mode === "table" && (
          <nav className="gg-menu" aria-label="Menu kampanii">
            {MENU.slice(0, 4).map((m) => (
              <button key={m.id} type="button" className={view === m.id ? "is-active" : ""} onClick={() => setView(m.id)}>
                {m.label}
              </button>
            ))}
            <div className="gg-menu__title">Słowa kluczowe</div>
            {MENU.slice(4).map((m) => (
              <button key={m.id} type="button" className={`is-sub${view === m.id ? " is-active" : ""}`} onClick={() => setView(m.id)}>
                {m.label}
              </button>
            ))}
          </nav>
        )}

        {mode === "new" ? (
          <NewCampaign
            onCancel={() => setMode("table")}
            onCreate={(objective, name) => {
              const start = s.brief.start > s.today ? s.brief.start : s.today;
              const c = createGoogleCampaign(objective, start, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
              setDraft({ ...c, name: name.trim() || c.name });
              openWizard("bidding");
            }}
          />
        ) : mode === "wizard" && draft.google ? (
          <Wizard
            draft={draft}
            onChange={(c) => (setServerIssues(null), setDraft(c))}
            issues={issues}
            scenario={s}
            step={step}
            target={target}
            onStep={(st, t) => (setStep(st), setTarget(t))}
            saveState={saveState}
            onExit={() => void flush().then(() => setMode("table"))}
            onPublish={publish}
            busy={busy}
            publishes={publishes}
          />
        ) : (
          <main className="gg-main">
            <div className="gg-pagehead">
              <div>
                <h1 className="gg-h1">{MENU.find((m) => m.id === view)?.label}</h1>
                <p className="gg-sub">
                  {s.title} · {s.lead}
                </p>
              </div>
              <span className="gg-row">
                {RANGED.includes(view) && days.length > 1 ? (
                  <label className="gg-chip gg-chip--select">
                    <Icon name="calendar" size={16} />
                    <select aria-label="Zakres dat w tabelach" value={rangeValue} onChange={(e) => setRange(e.target.value === "all" ? null : (e.target.value.split("-").map(Number) as [number, number]))}>
                      <option value="all">Cały okres: {period}</option>
                      {days.length > 3 && <option value={`${days.length - 2}-${days.length}`}>Ostatnie 3 dni</option>}
                      {days.map((d) => (
                        <option key={d.day} value={`${d.day}-${d.day}`}>
                          Dzień {d.day}: {dayLabel(d.date)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className="gg-chip gg-chip--static">
                    <Icon name="calendar" size={16} /> {period}
                  </span>
                )}
                {canEdit && (
                  <button type="button" className="gg-btn gg-btn--primary" onClick={() => openWizard(changed ? "review" : "bidding")}>
                    <Icon name="pencil" size={16} /> {changed ? "Opublikuj zmiany" : "Edytuj kampanię"}
                  </button>
                )}
              </span>
            </div>

            {changed && (
              <div className="gg-note">
                <Icon name="info" size={18} />
                <span>
                  Wersja robocza różni się od opublikowanej kampanii. Tabele pokazują wyniki opublikowanej wersji. Publikacja nr {publishes + 1} = maks. {Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100)}% punktów.
                </span>
              </div>
            )}

            {rounds && results && (
              <div className="gg-note">
                <Icon name="calendar" size={18} />
                <span>
                  Dzień {results.day} z {results.lastDay}. {ended ? "Kampania zakończona: ocena poniżej." : `Zmiany (wykluczenia, słowa kluczowe, budżet, stawka) działają od dnia ${nextDay}.`}
                </span>
                {!ended && opened.pacing === "self" && (
                  <button type="button" className="gg-btn gg-btn--primary gg-btn--small" style={{ marginLeft: "auto" }} onClick={() => void w.next()}>
                    Przewiń do kolejnej rundy
                  </button>
                )}
              </div>
            )}

            {view === "overview" &&
              (results ? (
                <>
                  <ShareCards sim={results.sim} />
                  {rounds && !ended && shown && <RoundsControls c={shown} onBudget={(amount) => void w.decide({ day: nextDay, kind: "budget", target: shown.id, amount })} onTarget={(amount) => void w.decide({ day: nextDay, kind: "bid", target: shown.id, amount })} />}
                  <div className="ads-grid">
                    {grade && <GradeView grade={grade} publishes={publishes} maxPoints={s.maxPoints} title={s.kind === "fix" ? "Ocena: co udało się naprawić" : rounds ? "Ocena rund optymalizacji" : "Ocena kampanii"} />}
                    <div className="ads-stack">
                      <StoreReport sim={results.sim} scenario={s} />
                      <PolicyReport policy={results.policy} names={Object.fromEntries((shown?.adSets ?? []).flatMap((x) => x.ads.map((a) => [a.id, `${x.name}: reklama`])))} />
                      {results.lessons.length > 0 && (
                        <section className="ads-card">
                          <h3>Co warto było zrobić</h3>
                          <ul className="ads-tips">
                            {results.lessons.map((l) => (
                              <li key={l}>{l}</li>
                            ))}
                          </ul>
                        </section>
                      )}
                    </div>
                  </div>
                  <DailyBreakdown sim={results.sim} />
                </>
              ) : (
                <section className="gg-card">
                  <div className="gg-card__body">
                    <p>Tu zobaczysz wyniki kampanii po publikacji: udział w wyświetleniach, koszty, konwersje i ocenę.</p>
                    <p className="gg-help">{s.kind === "fix" ? "Otwórz kampanię, przejdź przez wszystkie kroki kreatora i popraw błędy. Brief klienta jest po prawej." : "Zacznij od „Nowa kampania”. Brief klienta jest po prawej."}</p>
                  </div>
                </section>
              ))}
            {view === "campaigns" && <CampaignsTable c={shown} sim={sim} draftOnly={draftOnly} range={range} sw={sw} onEdit={canEdit ? () => openWizard() : undefined} onCreate={!draft.google && !rounds ? () => setMode("new") : undefined} />}
            {view === "adgroups" && shown && <AdGroupsTable c={shown} sim={sim} draftOnly={draftOnly} range={range} sw={sw} onEdit={canEdit ? (id) => openWizard("ads", draft.adSets.some((x) => x.id === id) ? id : null) : undefined} />}
            {view === "ads" && shown && <AdsTable c={shown} sim={sim} draftOnly={draftOnly} range={range} sw={sw} business={s.client.name} onEdit={canEdit ? (setId, adId) => openWizard("ads", draft.adSets.some((x) => x.ads.some((a) => a.id === adId)) ? adId : draft.adSets.some((x) => x.id === setId) ? setId : null) : undefined} />}
            {view === "keywords" && shown && <KeywordsTable c={shown} sim={sim} draftOnly={draftOnly} range={range} onEdit={canEdit ? (id) => openWizard("ads", draft.adSets.some((x) => x.id === id) ? id : null) : undefined} />}
            {view === "terms" && shown && (
              <TermsTable
                c={shown}
                sim={sim}
                range={range}
                pending={rounds ? { campaign: shown, label: "od następnego dnia" } : { campaign: draft, label: "wersja robocza" }}
                onAddKeywords={!ended ? (texts, id) => void addKeywords(texts, id) : undefined}
                onAddNegatives={!ended ? (texts) => void addNegatives(texts) : undefined}
                note={
                  <span>
                    Zapytania, które ludzie naprawdę wpisali, gdy wyświetliła się reklama. Zaznacz hasło i dodaj je jako wykluczające (gdy przepala budżet) albo jako słowo kluczowe (gdy przynosi konwersje).
                    {!rounds && " Zmiana trafia do wersji roboczej."}
                  </span>
                }
              />
            )}
            {view === "negatives" && shown && <NegativesTable c={rounds ? shown : draft} onRemove={canEdit ? removeNegative : undefined} onAdd={canEdit || (rounds && !ended) ? (texts) => void addNegatives(texts) : undefined} />}
            {!shown && view !== "campaigns" && view !== "overview" && <p className="gg-sub">Najpierw utwórz kampanię.</p>}
            <p className="gg-help">
              Strefa czasowa konta: (GMT+01:00) Warszawa. Waluta: PLN. Budżet: {shown?.budget?.amount ? `${zl(shown.budget.amount)}/dzień` : "—"}.
            </p>
          </main>
        )}
      </div>
      {brief && <BriefPanel scenario={s} onClose={() => setBrief(false)} />}
    </div>
  );
}

/** Rundy: zmiana budżetu i docelowego CPA od następnego dnia. */
function RoundsControls({ c, onBudget, onTarget }: { c: Campaign; onBudget: (v: number) => void; onTarget: (v: number) => void }) {
  const [budget, setBudget] = useState(c.budget?.amount ?? 0);
  const [target, setTarget] = useState(c.google?.target ?? 0);
  return (
    <section className="gg-card">
      <div className="gg-card__head">Zmiany od jutra</div>
      <div className="gg-card__body" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="ads-stack">
          <span className="gg-q">Budżet dzienny</span>
          <input className="gg-input gg-input--money" type="number" min={5} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
        </label>
        <button type="button" className="gg-btn gg-btn--outline" onClick={() => onBudget(budget)} disabled={budget === c.budget?.amount}>
          Zmień budżet
        </button>
        <label className="ads-stack">
          <span className="gg-q">Docelowy CPA</span>
          <input className="gg-input gg-input--money" type="number" min={1} value={target || ""} onChange={(e) => setTarget(Number(e.target.value))} />
        </label>
        <button type="button" className="gg-btn gg-btn--outline" onClick={() => onTarget(target)} disabled={!target || target === c.google?.target}>
          Ustaw docelowy CPA
        </button>
        <span className="gg-help">Słowa kluczowe i wykluczenia dodajesz w raporcie „Wyszukiwane hasła”. Wykluczenia: {(c.google?.negatives ?? []).map((n) => parseKeyword(n)?.text ?? n).join(", ") || "brak"}.</span>
      </div>
    </section>
  );
}
