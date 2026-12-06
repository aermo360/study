"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { newId } from "@/lib/ads/draft";
import { coverage, formatKeyword, MATCH_LABEL, parseKeyword, parseKeywordList, type Keyword } from "@/lib/ads/keywords";
import type { Ad, AdSet, Campaign, GoogleSettings, Issue, Rsa, RsaText, Sitelink } from "@/lib/ads/model";
import { adStrength, emptyAdGroup, emptySearchAd, LIMITS, SNIPPET_HEADERS, STRENGTH_LABEL, type AdStrength } from "@/lib/ads/platforms/google";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { useAdsLang, useFmt, useTx } from "../i18n";
import { Icon, InfoTip, Toggle } from "../ui";
import { SerpPreview } from "./AdPreview";
import { anchor, Card, Counted, Money, Msgs } from "./parts";

/** Miasta z wariantów scenariuszy: w podpowiadanych nagłówkach piszemy je wielką literą. */
const CITY_WORDS = new Set(["wrocław", "wroclaw", "kraków", "krakow", "poznań", "poznan", "łódź", "lodz", "katowice", "gdańsk", "gdansk", "warszawa", "gdynia", "sopot", "szczecin", "lublin", "bydgoszcz", "toruń", "białystok", "rzeszów", "opole"]);

type Props = { draft: Campaign; g: GoogleSettings; setG: (patch: Partial<GoogleSettings>) => void; issues: Issue[]; scenario: PublicScenario; onChange: (c: Campaign) => void; target: string | null };

/** Górne granice zapisu szkicu (lib/ads/schema.ts): słowa w grupie, wykluczenia, długość jednego słowa. */
const MAX_KEYWORDS = 200;
const MAX_NEGATIVES = 300;
const MAX_KEYWORD_LEN = 120;

/**
 * Pole tekstowe listy słów: piszesz swobodnie (tekst w polu zostaje taki, jak go wpisujesz), a lista trafia do wersji
 * roboczej na bieżąco, więc działa autozapis. Po wyjściu z pola tekst porządkuje się do jednego słowa w wierszu.
 */
function KeywordBox({ value, onCommit, label, placeholder, max }: { value: string[]; onCommit: (v: string[]) => void; label: string; placeholder: string; max: number }) {
  const [text, setText] = useState<string | null>(null);
  const commit = (t: string) => {
    const list = parseKeywordList(t)
      .filter((k) => k.length <= MAX_KEYWORD_LEN)
      .slice(0, max);
    if (list.join("\n") !== value.join("\n")) onCommit(list);
  };
  return (
    <textarea
      className="gg-textarea"
      aria-label={label}
      placeholder={placeholder}
      value={text ?? value.join("\n")}
      onChange={(e) => (setText(e.target.value), commit(e.target.value))}
      onBlur={() => setText(null)}
    />
  );
}

/** Lista słów grupy z wyborem typu dopasowania (zmienia zapis: słowo, "słowo", [słowo]) i usuwaniem. */
function KeywordList({ keywords, onChange }: { keywords: string[]; onChange: (v: string[]) => void }) {
  const t = useTx();
  if (keywords.length === 0) return null;
  const short: Record<Keyword["match"], string> = { broad: t("przybliżone"), phrase: t("do wyrażenia"), exact: t("ścisłe") };
  return (
    <ul className="gg-kwlist" aria-label={t("Słowa kluczowe i typy dopasowania")}>
      {keywords.map((raw, i) => {
        const k = parseKeyword(raw);
        if (!k) return null;
        // Klucz po pozycji: zmiana typu dopasowania zmienia zapis słowa, a pole wyboru ma zachować fokus.
        return (
          <li key={i}>
            <span>{k.text}</span>
            <select
              aria-label={t("Typ dopasowania: {keyword}", { keyword: k.text })}
              value={k.match}
              onChange={(e) => onChange([...new Set(keywords.map((x, j) => (j === i ? formatKeyword({ text: k.text, match: e.target.value as Keyword["match"] }) : x)))])}
            >
              {(["broad", "phrase", "exact"] as const).map((m) => (
                <option key={m} value={m}>
                  {short[m]}
                </option>
              ))}
            </select>
            <button type="button" className="ads-iconbtn" aria-label={t("Usuń słowo kluczowe {keyword}", { keyword: raw })} onClick={() => onChange(keywords.filter((_, j) => j !== i))}>
              <Icon name="close" size={12} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function MatchSummary({ keywords }: { keywords: string[] }) {
  const t = useTx();
  const fmt = useFmt();
  const parsed = keywords.map(parseKeyword).filter((k): k is NonNullable<typeof k> => !!k);
  const n = (m: string) => parsed.filter((k) => k.match === m).length;
  return (
    <div className="gg-kwsummary">
      <span>
        <b>{parsed.length}</b> {fmt.plural(parsed.length, "słowo kluczowe:", "słowa kluczowe:", "słów kluczowych:")}
      </span>
      <span>
        {t(MATCH_LABEL.broad)}: <b>{n("broad")}</b>
      </span>
      <span>
        {t(MATCH_LABEL.phrase)}: <b>{n("phrase")}</b>
      </span>
      <span>
        {t(MATCH_LABEL.exact)}: <b>{n("exact")}</b>
      </span>
    </div>
  );
}

/** Pierścień „Siła reklamy” z podpowiedziami. */
export function StrengthBox({ strength }: { strength: AdStrength }) {
  const t = useTx();
  const pct = strength.level === "incomplete" ? 0 : Math.max(0.12, strength.score);
  const color = strength.level === "excellent" || strength.level === "good" ? "var(--ads-google-green)" : strength.level === "average" ? "var(--ads-google-blue)" : "var(--ads-google-red)";
  const r = 18;
  const len = 2 * Math.PI * r;
  return (
    <div className="gg-strength">
      <div className="gg-strength__ring">
        <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden>
          <circle cx="24" cy="24" r={r} fill="none" stroke="var(--ads-google-blue-soft)" strokeWidth="6" />
          <circle cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="6" strokeDasharray={`${len * pct} ${len}`} transform="rotate(-90 24 24)" strokeLinecap="round" />
        </svg>
        <div>
          <strong>
            {t("Siła reklamy")}{" "}
            <InfoTip>{t("Ocena Google, czy reklama ma wystarczająco dużo różnych nagłówków i tekstów, czy zawiera słowa kluczowe i czy nie jest za mocno przypięta. Nie wpływa wprost na aukcję, ale słaba reklama ma mniej kombinacji i zwykle niższy CTR.")}</InfoTip>
          </strong>
          <span>{t(STRENGTH_LABEL[strength.level])}</span>
        </div>
      </div>
      <ul>
        {strength.tips.length === 0 ? (
          <li>
            <Icon name="done" size={16} /> {t("Reklama ma wszystko, czego potrzebuje.")}
          </li>
        ) : (
          strength.tips.slice(0, 4).map((tip) => (
            <li key={tip}>
              <Icon name="info" size={16} /> {tip}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

/** Pinezka z menu pozycji: zamyka się kliknięciem obok, klawiszem Escape albo po przejściu fokusu poza menu. */
function PinButton({ pin, max, onChange }: { pin: number | null; max: number; onChange: (p: number | null) => void }) {
  const t = useTx();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const choose = (p: number | null) => {
    onChange(p);
    setOpen(false);
    btn.current?.focus();
  };
  const arrows = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...e.currentTarget.querySelectorAll("button")];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  };
  const label = pin ? t("Przypięty na pozycji {n}", { n: pin }) : t("Przypnij");
  return (
    <span className="gg-pinwrap" ref={wrap}>
      <button ref={btn} type="button" className={`gg-pin${pin ? " is-on" : ""}`} title={label} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="pin" size={18} />
      </button>
      {open && (
        <span className="gg-pinmenu" role="menu" onKeyDown={arrows}>
          <button type="button" role="menuitem" autoFocus={pin === null} className={pin === null ? "is-on" : ""} onClick={() => choose(null)}>
            {t("Nie przypinaj")}
          </button>
          {Array.from({ length: max }, (_, i) => i + 1).map((p) => (
            <button key={p} type="button" role="menuitem" autoFocus={pin === p} className={pin === p ? "is-on" : ""} onClick={() => choose(p)}>
              {t("Wyświetlaj tylko na pozycji {n}", { n: p })}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

function TextList({ kind, list, onChange, issues, base, limit, maxItems, pins }: { kind: "headlines" | "descriptions"; list: RsaText[]; onChange: (l: RsaText[]) => void; issues: Issue[]; base: string; limit: number; maxItems: number; pins: number }) {
  const t = useTx();
  const label = kind === "headlines" ? t("Nagłówek") : t("Tekst reklamy");
  const min = kind === "headlines" ? 3 : 2;
  const [added, setAdded] = useState(-1);
  return (
    <div className="gg-rsa__list">
      {list.map((item, i) => (
        <div key={i} className="gg-rsa__line">
          <div>
            <Counted autoFocus={i === added} value={item.text} limit={limit} label={`${label} ${i + 1}`} placeholder={label} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, text: v } : x)))} error={issues.some((x) => x.path === `${base}.${kind}.${i}` && x.level === "error")} />
            {i < min && <span className="gg-help">{t("Wymagany")}</span>}
          </div>
          <PinButton pin={item.pin} max={pins} onChange={(p) => onChange(list.map((x, j) => (j === i ? { ...x, pin: p } : x)))} />
          <button type="button" className="gg-pin" aria-label={t("Usuń: {item}", { item: `${label} ${i + 1}` })} disabled={list.length <= min} onClick={() => onChange(list.filter((_, j) => j !== i))}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
      {list.length < maxItems && (
        <button type="button" className="gg-btn" style={{ alignSelf: "flex-start" }} onClick={() => (setAdded(list.length), onChange([...list, { text: "", pin: null }]))}>
          <Icon name="plus" size={16} /> {label}
        </button>
      )}
    </div>
  );
}

function RsaEditor({ ad, set, base, issues, scenario, g, onChange }: { ad: Ad; set: AdSet; base: string; issues: Issue[]; scenario: PublicScenario; g: GoogleSettings; onChange: (a: Ad) => void }) {
  const t = useTx();
  const lang = useAdsLang();
  const rsa = ad.rsa!;
  const setRsa = (patch: Partial<Rsa>) => onChange({ ...ad, rsa: { ...rsa, ...patch } });
  const kws = (set.keywords ?? []).map(parseKeyword).filter((k): k is NonNullable<typeof k> => !!k).slice(0, 6);
  const heads = rsa.headlines.map((h) => h.text);
  const domain = scenario.brief.domain;
  const query = kws[0]?.text ?? set.name.toLowerCase();
  // Podpowiedź słowa kluczowego wpisuje je w pierwszy pusty nagłówek (albo dodaje nowy), jak w panelu Google.
  const free = rsa.headlines.findIndex((h) => !h.text.trim());
  const canAdd = free >= 0 || rsa.headlines.length < LIMITS.headlines;
  const addHeadline = (text: string) => {
    // Pierwsza litera i nazwy miast wielką literą („hydraulik gdańsk” → „Hydraulik Gdańsk”).
    const head = text.replace(/(^|\s)(\p{L})/gu, (m, sp: string, ch: string, at: number) => (at === 0 || CITY_WORDS.has(text.slice(at + sp.length).split(/\s/)[0]) ? sp + ch.toUpperCase() : m));
    setRsa({ headlines: free >= 0 ? rsa.headlines.map((h, i) => (i === free ? { ...h, text: head } : h)) : [...rsa.headlines, { text: head, pin: null }] });
  };
  return (
    <div className="gg-rsa">
      <div className="ads-stack" style={{ gap: 16 }}>
        <StrengthBox strength={adStrength(rsa, set.keywords ?? [], lang)} />
        <div className="ads-stack">
          <div className="gg-outlined">
            <label htmlFor={`${base}-url`}>{t("Końcowy URL")}</label>
            <input id={`${base}-url`} maxLength={500} className="gg-input" list={`${base}-pages`} placeholder={`https://${domain}/…`} value={ad.url} onChange={(e) => onChange({ ...ad, url: e.target.value })} />
            <datalist id={`${base}-pages`}>
              {(scenario.pages ?? ["/"]).map((p) => (
                <option key={p} value={`https://${domain}${p}`} />
              ))}
            </datalist>
          </div>
          <Msgs issues={issues} path={`${base}.url`} />
          <span className="gg-q">
            {t("Ścieżka wyświetlana")} <InfoTip>{t("Dwie krótkie części adresu widoczne w reklamie (np. szybkikran.pl › pogotowie › wroclaw). Nie muszą istnieć na stronie, mają tylko podpowiedzieć, dokąd prowadzi reklama.")}</InfoTip>
          </span>
          <div className="gg-row">
            <span className="gg-help">{domain} /</span>
            <span style={{ width: 150 }}>
              <Counted value={rsa.path1} limit={LIMITS.path} label={t("Ścieżka 1")} placeholder={t("Ścieżka 1")} onChange={(v) => setRsa({ path1: v })} />
            </span>
            <span className="gg-help">/</span>
            <span style={{ width: 150 }}>
              <Counted value={rsa.path2} limit={LIMITS.path} label={t("Ścieżka 2")} placeholder={t("Ścieżka 2")} onChange={(v) => setRsa({ path2: v })} />
            </span>
          </div>
          <Msgs issues={issues} path={`${base}.path`} />
        </div>

        <div className="ads-stack">
          <div className="gg-rsa__head">
            <span>
              {t("Nagłówki")} {rsa.headlines.filter((h) => h.text.trim()).length}/{LIMITS.headlines}{" "}
              <InfoTip>{t("Do 15 nagłówków po 30 znaków. Google wyświetla 2–3 naraz i sam wybiera kombinację pod zapytanie. Pinezka przypina nagłówek do pozycji 1, 2 albo 3: przypinaj tylko to, co naprawdę musi być stałe.")}</InfoTip>
            </span>
          </div>
          {kws.length > 0 && (
            <>
              <span className="gg-help">{canAdd ? t("Aby reklama była skuteczniejsza, umieść te słowa kluczowe w nagłówkach (kliknij słowo, żeby wpisać je jako nagłówek)") : t("Aby reklama była skuteczniejsza, umieść te słowa kluczowe w nagłówkach")}</span>
              <div className="gg-kwhints">
                {[...new Set(kws.map((k) => k.text))].map((text) => {
                  const on = heads.some((h) => coverage(text, h) >= 0.99);
                  return on || !canAdd ? (
                    <span key={text} className={on ? "is-on" : ""}>
                      {on && <Icon name="done" size={14} />}
                      {text}
                    </span>
                  ) : (
                    <button key={text} type="button" onClick={() => addHeadline(text)} title={t("Wpisz jako nagłówek")}>
                      <Icon name="plus" size={13} />
                      {text}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <TextList kind="headlines" list={rsa.headlines} onChange={(l) => setRsa({ headlines: l })} issues={issues} base={base} limit={LIMITS.headline} maxItems={LIMITS.headlines} pins={3} />
          <Msgs issues={issues} path={`${base}.headlines`} exact />
        </div>

        <div className="ads-stack">
          <div className="gg-rsa__head">
            <span>
              {t("Teksty reklamy")} {rsa.descriptions.filter((d) => d.text.trim()).length}/{LIMITS.descriptions}{" "}
              <InfoTip>{t("Do 4 tekstów po 90 znaków. Google pokazuje 1–2 pod nagłówkami. Napisz, co klient dostaje i co ma zrobić (np. zadzwonić).")}</InfoTip>
            </span>
          </div>
          <TextList kind="descriptions" list={rsa.descriptions} onChange={(l) => setRsa({ descriptions: l })} issues={issues} base={base} limit={LIMITS.description} maxItems={LIMITS.descriptions} pins={2} />
          <Msgs issues={issues} path={`${base}.descriptions`} exact />
        </div>
      </div>
      <SerpPreview ad={ad} settings={g} business={scenario.client.name} query={query} />
    </div>
  );
}

/** Czy w reklamie są wpisane jakieś treści (wtedy usuwanie pyta o potwierdzenie). */
const hasText = (a: Ad) => !!a.url.trim() || !!a.rsa?.headlines.some((h) => h.text.trim()) || !!a.rsa?.descriptions.some((d) => d.text.trim());

function AdGroupCard({ set, index, g, issues, scenario, onSet, onRemove, canRemove, target }: { set: AdSet; index: number; g: GoogleSettings; issues: Issue[]; scenario: PublicScenario; onSet: (s: AdSet) => void; onRemove: () => void; canRemove: boolean; target: string | null }) {
  const t = useTx();
  const fmt = useFmt();
  // Link z tabeli „Reklamy” albo z podsumowania otwiera od razu właściwą reklamę.
  const [adIdx, setAdIdx] = useState(() => Math.max(0, set.ads.findIndex((a) => a.id === target)));
  const base = `adSets.${index}`;
  const kws = set.keywords ?? [];
  const cur = Math.min(adIdx, set.ads.length - 1);
  const ad = set.ads[cur];
  const adError = (j: number) => issues.some((i) => i.level === "error" && (i.path === `${base}.ads.${j}` || i.path.startsWith(`${base}.ads.${j}.`)));
  const remove = () => {
    if ((kws.length > 0 || set.ads.some(hasText)) && !window.confirm(t("Usunąć grupę reklam „{group}” razem z jej słowami kluczowymi i reklamami?", { group: set.name }))) return;
    onRemove();
  };
  const removeAd = (a: Ad) => {
    if (hasText(a) && !window.confirm(t("Usunąć reklamę {n} z grupy „{group}”?", { n: cur + 1, group: set.name }))) return;
    onSet({ ...set, ads: set.ads.filter((x) => x.id !== a.id) });
    setAdIdx(0);
  };
  const manual = g.focus === "clicks" || g.focus === "impression_share";
  const has = new Set(kws.map((k) => parseKeyword(k)?.text));
  const toggleIdea = (text: string) =>
    onSet({ ...set, keywords: has.has(text) ? kws.filter((k) => parseKeyword(k)?.text !== text) : kws.length < MAX_KEYWORDS ? [...kws, text] : kws });
  return (
    <section className="gg-adgroup" id={anchor(set.id)}>
      <header className="gg-adgroup__head">
        <Icon name="adset" size={18} />
        <input className="gg-input" maxLength={200} aria-label={t("Nazwa grupy reklam")} value={set.name} onChange={(e) => onSet({ ...set, name: e.target.value })} />
        <span className="ads-toolbar__spacer" />
        <span className="gg-help">{set.on ? t("Włączona") : t("Wstrzymana")}</span>
        <Toggle on={set.on} onChange={(v) => onSet({ ...set, on: v })} label={t("Włącz/wstrzymaj grupę {group}", { group: set.name })} />
        {canRemove && (
          <button type="button" className="ads-iconbtn" aria-label={t("Usuń grupę reklam {group}", { group: set.name })} title={t("Usuń grupę reklam")} onClick={remove}>
            <Icon name="trash" size={16} />
          </button>
        )}
      </header>
      <div className="gg-adgroup__body">
        <Msgs issues={issues} path={`${base}.name`} exact />
        <div className="ads-stack">
          <span className="gg-q">
            {t("Słowa kluczowe")}{" "}
            <InfoTip>
              {t("Słowa kluczowe decydują, przy jakich zapytaniach reklama może się wyświetlić. Typ dopasowania zapisujesz znakami:")} <code>{t("słowo")}</code> = {t("przybliżone (także zapytania powiązane znaczeniowo)")}, <code>&quot;{t("słowo")}&quot;</code> = {t("do wyrażenia (zapytanie zawiera to znaczenie)")}, <code>[{t("słowo")}]</code> = {t("ścisłe (to samo znaczenie).")}
            </InfoTip>
          </span>
          <span className="gg-help">{t("Słowa kluczowe to słowa lub wyrażenia, które pozwalają dopasować reklamy do haseł wyszukiwanych przez użytkowników. Jedno w wierszu.")}</span>
          {(scenario.ideas ?? []).length > 0 && (
            <>
              <span className="gg-help">{t("Pomysły na słowa kluczowe ze strony {domain} (kliknij, żeby dodać; drugie kliknięcie usuwa):", { domain: scenario.brief.domain })}</span>
              <div className="gg-ideas">
                {(scenario.ideas ?? []).map((i) => (
                  <button key={i.text} type="button" className={`gg-idea${has.has(i.text) ? " is-on" : ""}`} aria-pressed={has.has(i.text)} onClick={() => toggleIdea(i.text)}>
                    {has.has(i.text) ? <Icon name="check" size={13} /> : <Icon name="plus" size={13} />} {i.text} <small>{t("{n}/mies.", { n: fmt.num(i.monthly) })}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          <KeywordBox value={kws} max={MAX_KEYWORDS} onCommit={(v) => onSet({ ...set, keywords: v })} label={t("Słowa kluczowe: {group}", { group: set.name })} placeholder={`${t("Wpisz lub wklej słowa kluczowe, po jednym w wierszu")}\nhydraulik\n"hydraulik 24h"\n[pogotowie hydrauliczne]`} />
          <MatchSummary keywords={kws} />
          <KeywordList keywords={kws} onChange={(v) => onSet({ ...set, keywords: v })} />
          <Msgs issues={issues} path={`${base}.keywords`} />
        </div>
        {manual && (
          <div className="ads-stack">
            <span className="gg-q">
              {t("Domyślna maks. stawka CPC (opcjonalnie)")} <InfoTip>{t("Najwyższa kwota, jaką chcesz zapłacić za kliknięcie w tej grupie reklam. Działa przy strategii „Kliknięcia” i „Udział w wyświetleniach”.")}</InfoTip>
            </span>
            <Money value={set.bidAmount} onChange={(v) => onSet({ ...set, bidAmount: v })} label={t("Domyślna maks. stawka CPC")} />
            <Msgs issues={issues} path={`${base}.bidAmount`} />
          </div>
        )}
        <div className="gg-tabs" role="tablist" aria-label={t("Reklamy w grupie")}>
          {set.ads.map((a, j) => (
            <button key={a.id} type="button" role="tab" aria-selected={j === cur} className={`${j === cur ? "is-active" : ""}${adError(j) ? " is-error" : ""}`} onClick={() => setAdIdx(j)}>
              {adError(j) && <Icon name="error" size={14} />}
              {t("Reklama {n}", { n: j + 1 })}
              {!a.on ? ` ${t("(wstrzymana)")}` : ""}
            </button>
          ))}
          {set.ads.length < 3 && (
            <button type="button" onClick={() => (onSet({ ...set, ads: [...set.ads, emptySearchAd(newId("a"), t("Elastyczna reklama w wyszukiwarce"))] }), setAdIdx(set.ads.length))}>
              + {t("Reklama")}
            </button>
          )}
        </div>
        {ad && (
          <>
            <div className="gg-row" id={anchor(ad.id)} style={{ justifyContent: "space-between" }}>
              <span className="gg-q">{t("Elastyczna reklama w wyszukiwarce")}</span>
              <span className="gg-row">
                <Toggle on={ad.on} onChange={(v) => onSet({ ...set, ads: set.ads.map((x) => (x.id === ad.id ? { ...x, on: v } : x)) })} label={t("Włącz/wstrzymaj reklamę")} />
                <span className="gg-help">{ad.on ? t("Włączona") : t("Wstrzymana")}</span>
                {set.ads.length > 1 && (
                  <button type="button" className="gg-btn gg-btn--small" onClick={() => removeAd(ad)}>
                    {t("Usuń reklamę")}
                  </button>
                )}
              </span>
            </div>
            <RsaEditor key={ad.id} ad={ad} set={set} base={`${base}.ads.${cur}`} issues={issues} scenario={scenario} g={g} onChange={(a) => onSet({ ...set, ads: set.ads.map((x) => (x.id === a.id ? a : x)) })} />
          </>
        )}
        <Msgs issues={issues} path={`${base}.ads`} exact />
      </div>
    </section>
  );
}

function Sitelinks({ list, onChange, domain }: { list: Sitelink[]; onChange: (l: Sitelink[]) => void; domain: string }) {
  const t = useTx();
  return (
    <div className="gg-assets">
      {list.map((s, i) => (
        <div key={i} className="gg-asset">
          <div className="gg-asset__head">
            {t("Link do podstrony {n}", { n: i + 1 })}
            <button type="button" className="ads-iconbtn" aria-label={t("Usuń link do podstrony {n}", { n: i + 1 })} onClick={() => onChange(list.filter((_, j) => j !== i))}>
              <Icon name="close" size={14} />
            </button>
          </div>
          <Counted value={s.text} limit={LIMITS.sitelink} label={t("Tekst linku")} placeholder={t("Tekst linku")} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, text: v } : x)))} />
          <Counted value={s.line1} limit={LIMITS.sitelinkLine} label={t("Wiersz opisu 1")} placeholder={t("Wiersz opisu 1 (zalecany)")} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, line1: v } : x)))} />
          <Counted value={s.line2} limit={LIMITS.sitelinkLine} label={t("Wiersz opisu 2")} placeholder={t("Wiersz opisu 2 (zalecany)")} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, line2: v } : x)))} />
          <input className="gg-input gg-input--sm" maxLength={500} aria-label={t("Końcowy URL linku")} placeholder={`https://${domain}/…`} value={s.url} onChange={(e) => onChange(list.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
        </div>
      ))}
      {list.length < 8 && (
        <button type="button" className="gg-asset gg-btn" style={{ height: "auto", minHeight: 120 }} onClick={() => onChange([...list, { text: "", line1: "", line2: "", url: `https://${domain}/` }])}>
          <Icon name="plus" size={18} /> {t("Link do podstrony")}
        </button>
      )}
    </div>
  );
}

export function AdsStep({ draft, g, setG, issues, scenario, onChange, target }: Props) {
  const t = useTx();
  const updateSet = (i: number, s: AdSet) => onChange({ ...draft, adSets: draft.adSets.map((x, j) => (j === i ? s : x)) });
  return (
    <>
      <h1 className="gg-h1">{t("Słowa kluczowe i reklamy")}</h1>
      <p className="gg-sub">{t("Grupa reklam to jeden temat (jedna usługa): jej słowa kluczowe, reklama i strona docelowa.")}</p>
      {draft.adSets.map((s, i) => (
        <AdGroupCard key={s.id} set={s} index={i} g={g} issues={issues} scenario={scenario} onSet={(v) => updateSet(i, v)} onRemove={() => onChange({ ...draft, adSets: draft.adSets.filter((_, j) => j !== i) })} canRemove={draft.adSets.length > 1} target={target} />
      ))}
      <Msgs issues={issues} path="adSets" exact />
      {draft.adSets.length < 10 && (
        <button
          type="button"
          className="gg-btn gg-btn--outline"
          style={{ alignSelf: "flex-start" }}
          onClick={() => onChange({ ...draft, adSets: [...draft.adSets, emptyAdGroup(newId("s"), g.start, emptySearchAd(newId("a"), t("Elastyczna reklama w wyszukiwarce")), t("Grupa reklam {n}", { n: draft.adSets.length + 1 }))] })}
        >
          <Icon name="plus" size={16} /> {t("Nowa grupa reklam")}
        </button>
      )}

      <Card
        title={t("Wykluczające słowa kluczowe")}
        id={anchor("google.negatives")}
        sub={t("Na poziomie kampanii: reklamy nie wyświetlą się przy zapytaniach zawierających te słowa")}
        tip={t("Wykluczenia nie mają dopasowania znaczeniowego ani odmiany jak zwykłe słowa: praca (przybliżone) blokuje zapytania ze słowem praca, „jak samemu” w cudzysłowie blokuje to wyrażenie, [kurs hydraulika] blokuje tylko dokładnie to zapytanie.")}
      >
        <KeywordBox value={g.negatives} max={MAX_NEGATIVES} onCommit={(v) => setG({ negatives: v })} label={t("Wykluczające słowa kluczowe")} placeholder={`${t("Po jednym w wierszu, np.")}\npraca\n"za darmo"\n[kurs hydraulika]`} />
        <Msgs issues={issues} path="google.negatives" />
      </Card>

      <Card
        title={t("Zasoby")}
        id={anchor("google.sitelinks")}
        sub={t("Dodatkowe informacje pod reklamą: więcej miejsca, wyższy ranking, przycisk połączenia")}
        tip={t("Zasoby (dawniej rozszerzenia) to linki do podstron, objaśnienia, rozszerzenia informacji i numer telefonu. Google wyświetla je, gdy przewiduje, że poprawią wyniki. Podnoszą ranking reklamy bez podnoszenia stawki.")}
      >
        <span className="gg-q">
          <Icon name="link" size={16} /> {t("Linki do podstron")}
        </span>
        <Sitelinks list={g.sitelinks} onChange={(l) => setG({ sitelinks: l })} domain={scenario.brief.domain} />
        <Msgs issues={issues} path="google.sitelinks" />
        <span className="gg-q">
          <Icon name="tag" size={16} /> {t("Objaśnienia")}
        </span>
        <div className="gg-row">
          {g.callouts.map((c, i) => (
            <span key={i} className="gg-row" style={{ gap: 2 }}>
              <span style={{ width: 230 }}>
                <Counted value={c} limit={LIMITS.callout} label={t("Objaśnienie {n}", { n: i + 1 })} placeholder={t("np. Dojazd w 60 minut")} onChange={(v) => setG({ callouts: g.callouts.map((x, j) => (j === i ? v : x)) })} />
              </span>
              <button type="button" className="ads-iconbtn" aria-label={t("Usuń objaśnienie {n}", { n: i + 1 })} onClick={() => setG({ callouts: g.callouts.filter((_, j) => j !== i) })}>
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
          {g.callouts.length < 10 && (
            <button type="button" className="gg-btn" onClick={() => setG({ callouts: [...g.callouts, ""] })}>
              <Icon name="plus" size={16} /> {t("Objaśnienie")}
            </button>
          )}
        </div>
        <Msgs issues={issues} path="google.callouts" />
        <span className="gg-q">{t("Rozszerzenie informacji")}</span>
        {g.snippet ? (
          <div className="ads-stack">
            <div className="gg-row">
              <select className="gg-select gg-input--sm" aria-label={t("Nagłówek rozszerzenia informacji")} value={g.snippet.header} onChange={(e) => setG({ snippet: { ...g.snippet!, header: e.target.value } })}>
                {SNIPPET_HEADERS.map((h) => (
                  <option key={h} value={h}>
                    {t(h)}
                  </option>
                ))}
              </select>
              <button type="button" className="gg-btn gg-btn--small" onClick={() => setG({ snippet: null })}>
                {t("Usuń")}
              </button>
            </div>
            <input
              className="gg-input gg-input--sm"
              aria-label={t("Wartości rozszerzenia informacji")}
              placeholder={t("Wartości oddzielone przecinkami (od 3 do 10)")}
              maxLength={300}
              value={g.snippet.values.join(", ")}
              onChange={(e) => setG({ snippet: { ...g.snippet!, values: e.target.value.split(",").slice(0, 10).map((v) => v.trimStart().slice(0, 80)) } })}
            />
          </div>
        ) : (
          <button type="button" className="gg-btn" style={{ alignSelf: "flex-start" }} onClick={() => setG({ snippet: { header: "Usługi", values: [] } })}>
            <Icon name="plus" size={16} /> {t("Rozszerzenie informacji")}
          </button>
        )}
        <Msgs issues={issues} path="google.snippet" />
        <span className="gg-q">
          <Icon name="phone" size={16} /> {t("Połączenie")}
        </span>
        <div className="gg-row">
          <span className="gg-chip">{t("Polska (+48)")}</span>
          <input className="gg-input gg-input--sm" style={{ maxWidth: 240 }} type="tel" maxLength={30} aria-label={t("Numer telefonu")} placeholder={t("Numer telefonu")} value={g.phone} onChange={(e) => setG({ phone: e.target.value })} />
        </div>
        <Msgs issues={issues} path="google.phone" />
      </Card>
    </>
  );
}
