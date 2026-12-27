"use client";

import { useMemo, useState } from "react";
import { coverage, stats } from "@/lib/content/analyze";
import { ARTICLE_TOPICS, auditArticle, auditPage, auditScore, type AuditItem } from "@/lib/content/audit";
import { PAGES } from "@/lib/content/model";
import { INTENT_LABELS, type ArticleDoc, type Intent, type KeywordDoc, type KeywordRow, type PageDoc } from "@/lib/content/model";
import { AuditPanel, MarkdownEditor, PhonePage, SerpSnippet } from "./preview";

type Show = (where: string, title: string, text: string) => void;

/* ------------------------------------------------------------------ podglądy wspólne */

function Previews({ title, meta, slug, body, startBody, onShow }: { title: string; meta: string; slug: string; body: string; startBody: string; onShow: Show }) {
  const [tab, setTab] = useState<"serp" | "phone" | "compare">("compare");
  const [scan, setScan] = useState(false);
  const [heat, setHeat] = useState(false);
  const [mobile, setMobile] = useState(false);
  return (
    <section className="ct-card" data-coach="preview">
      <div className="ct-tabs" role="tablist">
        {(
          [
            ["serp", "Wynik w Google"],
            ["phone", "Strona w telefonie"],
            ["compare", "Przed / Po"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        {tab !== "serp" ? (
          <>
            <button type="button" className={`ct-toggle${scan ? " is-on" : ""}`} onClick={() => setScan((x) => !x)} title="Rozmywa zwykły tekst: zostaje to, co oko łapie w 5 sekund" data-coach="scan">
              👁 Test 5 sekund
            </button>
            <button type="button" className={`ct-toggle${heat ? " is-on" : ""}`} onClick={() => setHeat((x) => !x)} title="Gdzie patrzy czytelnik: wzorzec F">
              🔥 Wzorzec F
            </button>
          </>
        ) : (
          <button type="button" className={`ct-toggle${mobile ? " is-on" : ""}`} onClick={() => setMobile((x) => !x)}>
            📱 Telefon
          </button>
        )}
      </div>
      {tab === "serp" && (
        <div className="ct-serp-wrap">
          <p className="ct-muted">Tak może wyglądać wynik w Google. Kliknij pole „Title” albo „Opis”, żeby go zmienić.</p>
          <SerpSnippet title={title} meta={meta} url={slug} mobile={mobile} />
          <div className="ct-row">
            <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onShow("field-title", "Title", "Tu zmieniasz tytuł wyniku w Google.")}>
              👉 Gdzie zmienić title?
            </button>
            <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onShow("field-meta", "Opis", "Tu zmieniasz opis pod tytułem.")}>
              👉 Gdzie zmienić opis?
            </button>
          </div>
        </div>
      )}
      {tab === "phone" && <PhonePage md={body} title={title} scan={scan} heat={heat} />}
      {tab === "compare" && (
        <div className="ct-compare">
          <PhonePage md={startBody} scan={scan} heat={heat} label="Przed: tak było" />
          <PhonePage md={body} scan={scan} heat={heat} label="Po: Twoja wersja" />
        </div>
      )}
      {scan && tab !== "serp" && <p className="ct-scan-note">👁 Test 5 sekund: rozmyty jest zwykły tekst. Zostaje to, co oko łapie przy skanowaniu: nagłówki, pogrubienia, listy, linki i przyciski. Czy z tego wiadomo, co, za ile i jak się umówić?</p>}
    </section>
  );
}

/* ------------------------------------------------------------------ B: podstrona */

export function PageView({ doc, start, onChange, onShow }: { doc: PageDoc; start: PageDoc; onChange: (p: PageDoc) => void; onShow: Show }) {
  const items = useMemo(() => auditPage(doc), [doc]);
  const set = (patch: Partial<PageDoc>) => onChange({ ...doc, ...patch });
  const sch = doc.schema;
  return (
    <div className="ct-grid">
      <div className="ct-col">
        <section className="ct-card">
          <h3>Ustawienia SEO podstrony</h3>
          <label className="ct-field" data-coach="field-title">
            <span>Title (tytuł w Google)</span>
            <input className="gtm-input" value={doc.title} onChange={(e) => set({ title: e.target.value })} maxLength={300} />
          </label>
          <label className="ct-field" data-coach="field-meta">
            <span>Opis (meta description)</span>
            <textarea className="gtm-textarea" rows={3} value={doc.meta} onChange={(e) => set({ meta: e.target.value })} maxLength={600} />
          </label>
          <label className="ct-field" data-coach="field-slug">
            <span>Adres (URL)</span>
            <input className="gtm-input" value={doc.slug} onChange={(e) => set({ slug: e.target.value })} maxLength={200} />
          </label>
        </section>
        <section className="ct-card">
          <h3>Treść strony</h3>
          <MarkdownEditor value={doc.body} onChange={(body) => set({ body })} max={20_000} />
        </section>
        <section className="ct-card" data-coach="schema">
          <h3>Dane strukturalne: LocalBusiness</h3>
          <label className="ct-check">
            <input type="checkbox" checked={sch.enabled} onChange={(e) => set({ schema: { ...sch, enabled: e.target.checked } })} /> Dodaj dane firmy w JSON-LD
          </label>
          {sch.enabled && (
            <div className="ct-schema">
              {(
                [
                  ["name", "Nazwa firmy", 200],
                  ["street", "Ulica i numer", 200],
                  ["postal", "Kod pocztowy", 20],
                  ["city", "Miasto", 100],
                  ["phone", "Telefon", 40],
                ] as const
              ).map(([k, l, max]) => (
                <label key={k} className="ct-field">
                  <span>{l}</span>
                  <input className="gtm-input" value={sch[k]} onChange={(e) => set({ schema: { ...sch, [k]: e.target.value } })} maxLength={max} />
                </label>
              ))}
              <pre className="ct-code">
                {JSON.stringify({ "@context": "https://schema.org", "@type": "BicycleStore", name: sch.name, address: { "@type": "PostalAddress", streetAddress: sch.street, postalCode: sch.postal, addressLocality: sch.city }, telephone: sch.phone }, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
      <div className="ct-col">
        <Previews title={doc.title} meta={doc.meta} slug={doc.slug} body={doc.body} startBody={start.body} onShow={onShow} />
        <AuditPanel items={items} score={auditScore(items)} onShow={(i: AuditItem) => onShow(i.where, i.label, i.fix)} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ C: brief i artykuł */

export function ArticleView({ doc, start, paa, onChange, onShow }: { doc: ArticleDoc; start: ArticleDoc; paa: string[]; onChange: (a: ArticleDoc) => void; onShow: Show }) {
  const items = useMemo(() => auditArticle(doc), [doc]);
  const cov = useMemo(() => coverage(doc.body, ARTICLE_TOPICS), [doc.body]);
  const st = useMemo(() => stats(doc.body), [doc.body]);
  const b = doc.brief;
  const setB = (patch: Partial<ArticleDoc["brief"]>) => onChange({ ...doc, brief: { ...b, ...patch } });
  return (
    <div className="ct-grid">
      <div className="ct-col">
        <section className="ct-card" data-coach="brief">
          <h3>Brief</h3>
          <div className="ct-brief">
            <label className="ct-field">
              <span>Fraza główna</span>
              <input className="gtm-input" value={b.keyword} onChange={(e) => setB({ keyword: e.target.value })} placeholder="np. jak przygotować rower na zimę" maxLength={200} />
            </label>
            <label className="ct-field">
              <span>Intencja</span>
              <select className="gtm-select" value={b.intent} onChange={(e) => setB({ intent: e.target.value as Intent | "" })}>
                <option value="">(wybierz)</option>
                {(Object.keys(INTENT_LABELS) as Intent[]).map((i) => (
                  <option key={i} value={i}>
                    {INTENT_LABELS[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="ct-field ct-field--wide">
              <span>Kąt (czym ten tekst różni się od innych)</span>
              <input className="gtm-input" value={b.angle} onChange={(e) => setB({ angle: e.target.value })} maxLength={1000} />
            </label>
            <label className="ct-field ct-field--wide">
              <span>Konspekt (jeden punkt w linii)</span>
              <textarea className="gtm-textarea" rows={5} value={b.outline} onChange={(e) => setB({ outline: e.target.value })} maxLength={3000} />
            </label>
            <label className="ct-field ct-field--wide">
              <span>E-E-A-T (autor, doświadczenie, źródła)</span>
              <input className="gtm-input" value={b.eeat} onChange={(e) => setB({ eeat: e.target.value })} maxLength={1000} />
            </label>
            <label className="ct-field ct-field--wide">
              <span>Wezwanie do działania (CTA)</span>
              <input className="gtm-input" value={b.cta} onChange={(e) => setB({ cta: e.target.value })} maxLength={300} />
            </label>
          </div>
          <div className="ct-paa">
            <strong>Ludzie pytają też (Google)</strong>
            <ul>
              {paa.map((q) => (
                <li key={q}>
                  {q}{" "}
                  <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => setB({ outline: (b.outline ? b.outline + "\n" : "") + q })}>
                    + do konspektu
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="ct-card">
          <h3>Artykuł</h3>
          <label className="ct-field" data-coach="field-title">
            <span>Title</span>
            <input className="gtm-input" value={doc.title} onChange={(e) => onChange({ ...doc, title: e.target.value })} maxLength={300} />
          </label>
          <label className="ct-field" data-coach="field-meta">
            <span>Opis (meta description)</span>
            <textarea className="gtm-textarea" rows={2} value={doc.meta} onChange={(e) => onChange({ ...doc, meta: e.target.value })} maxLength={600} />
          </label>
          <MarkdownEditor value={doc.body} onChange={(body) => onChange({ ...doc, body })} rows={22} max={30_000} />
          <p className="ct-muted">Możesz pisać z pomocą AI (np. Gemini z briefem), ale doświadczenie i fakty mają być Szprychy.</p>
        </section>
      </div>
      <div className="ct-col">
        <section className="ct-card" data-coach="coverage">
          <h3>
            Pokrycie tematu · {cov.filter((c) => c.ok).length}/{cov.length}
          </h3>
          <div className="ct-chips">
            {cov.map((c) => (
              <span key={c.id} className={`ct-chip${c.ok ? " is-on" : ""}`}>
                {c.ok ? "✓" : "○"} {c.label}
              </span>
            ))}
          </div>
          <div className="ct-stats" data-coach="readability">
            <span>
              Słowa: <strong>{st.words}</strong>
            </span>
            <span>
              Śr. zdanie: <strong className={st.avgSentence > 18 ? "ct-bad" : "ct-good"}>{st.avgSentence}</strong> słów
            </span>
            <span>
              FOG-PL: <strong className={st.fog > 12 ? "ct-bad" : "ct-good"}>{st.fog}</strong>
            </span>
            <span>
              H2: <strong>{st.h2.length}</strong>
            </span>
          </div>
        </section>
        <Previews title={doc.title} meta={doc.meta} slug="/blog/rower-na-zime" body={doc.body} startBody={start.body} onShow={onShow} />
        <AuditPanel items={items} score={auditScore(items)} onShow={(i: AuditItem) => onShow(i.where, i.label, i.fix)} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ A: frazy i intencje */

const INTENT_SHORT: Record<Intent, string> = { info: "Informacyjna", commercial: "Komercyjna", transactional: "Transakcyjna", local: "Lokalna", navigational: "Nawigacyjna" };

export function KeywordsView({ doc, rows, onChange }: { doc: KeywordDoc; rows: KeywordRow[]; onChange: (k: KeywordDoc) => void }) {
  const [sel, setSel] = useState(rows[0]?.keyword ?? "");
  const [sort, setSort] = useState<"volume" | "kd" | "keyword">("volume");
  const row = rows.find((r) => r.keyword === sel);
  const sorted = [...rows].sort((a, b) => (sort === "keyword" ? a.keyword.localeCompare(b.keyword, "pl") : sort === "kd" ? a.kd - b.kd : b.volume - a.volume));
  const set = (patch: Partial<KeywordDoc>) => onChange({ ...doc, ...patch });
  const addCluster = () => {
    const id = `c${Date.now().toString(36)}`;
    set({ clusters: [...doc.clusters, { id, name: `Klaster ${doc.clusters.length + 1}`, page: "" }] });
  };
  const star = (k: string) => {
    const has = doc.priorities.some((p) => p.keyword === k);
    if (has) set({ priorities: doc.priorities.filter((p) => p.keyword !== k) });
    else if (doc.priorities.length < 3) set({ priorities: [...doc.priorities, { keyword: k, why: "" }] });
  };
  const used = new Map<string, number>();
  for (const c of doc.clusters) if (c.page && c.page !== "new") used.set(c.page, (used.get(c.page) ?? 0) + 1);
  const done = rows.filter((r) => doc.intents[r.keyword]).length;
  return (
    <div className="ct-grid ct-grid--kw">
      <section className="ct-card" data-coach="table">
        <div className="ct-row">
          <h3 style={{ margin: 0 }}>
            Frazy ({done}/{rows.length} z intencją)
          </h3>
          <span style={{ flex: 1 }} />
          <label className="ct-muted">
            Sortuj:{" "}
            <select className="gtm-select ct-inline-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="volume">wolumen</option>
              <option value="kd">trudność</option>
              <option value="keyword">fraza</option>
            </select>
          </label>
        </div>
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>★</th>
                <th>Fraza</th>
                <th>Wyszukiwania</th>
                <th>Trudność</th>
                <th>CPC</th>
                <th data-coach="intents">Intencja</th>
                <th>Klaster</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const pri = doc.priorities.some((p) => p.keyword === r.keyword);
                return (
                  <tr key={r.keyword} className={sel === r.keyword ? "is-sel" : ""} onClick={() => setSel(r.keyword)}>
                    <td>
                      <button type="button" className={`ct-star${pri ? " is-on" : ""}`} title="Priorytet (maks. 3)" onClick={(e) => (e.stopPropagation(), star(r.keyword))} aria-pressed={pri}>
                        ★
                      </button>
                    </td>
                    <td className="ct-kw">{r.keyword}</td>
                    <td>{r.volume.toLocaleString("pl-PL")}</td>
                    <td>
                      <span className="ct-kd" style={{ ["--kd" as string]: `${r.kd}%` }} title={`${r.kd}/100`}>
                        {r.kd}
                      </span>
                    </td>
                    <td>{r.cpc.toFixed(2).replace(".", ",")} zł</td>
                    <td>
                      <select className="gtm-select ct-inline-select" value={doc.intents[r.keyword] ?? ""} onClick={(e) => e.stopPropagation()} onChange={(e) => set({ intents: { ...doc.intents, [r.keyword]: e.target.value as Intent } })} aria-label={`Intencja: ${r.keyword}`}>
                        <option value="">—</option>
                        {(Object.keys(INTENT_SHORT) as Intent[]).map((i) => (
                          <option key={i} value={i}>
                            {INTENT_SHORT[i]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select className="gtm-select ct-inline-select" value={doc.assign[r.keyword] ?? ""} onClick={(e) => e.stopPropagation()} onChange={(e) => set({ assign: { ...doc.assign, [r.keyword]: e.target.value } })} aria-label={`Klaster: ${r.keyword}`}>
                        <option value="">—</option>
                        {doc.clusters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="ct-col">
        {row && (
          <section className="ct-card">
            <h3>Wyniki Google: „{row.keyword}”</h3>
            <div className="ct-mini-serp">
              <div className="ct-mini-serp__q">🔍 {row.keyword}</div>
              {row.serp.map((x, i) => (
                <div key={i} className={`ct-mini-serp__r${x.startsWith("📍") ? " is-map" : x.startsWith("🛒") ? " is-shop" : x.startsWith("▶") ? " is-video" : ""}`}>
                  {x}
                </div>
              ))}
            </div>
            <p className="ct-muted">Co pokazuje Google, mówi, czego ludzie chcą: mapa = lokalnie, sklepy = kupić, poradniki i wideo = dowiedzieć się, rankingi = porównać.</p>
          </section>
        )}
        <section className="ct-card" data-coach="clusters">
          <div className="ct-row">
            <h3 style={{ margin: 0 }}>Klastry i podstrony</h3>
            <span style={{ flex: 1 }} />
            <button type="button" className="gtm-btn gtm-btn--small" onClick={addCluster}>
              + Nowy klaster
            </button>
          </div>
          {doc.clusters.length === 0 && <p className="ct-muted">Klaster = frazy, na które odpowiada jedna podstrona. Zacznij od „+ Nowy klaster”.</p>}
          {doc.clusters.map((c) => {
            const kws = rows.filter((r) => doc.assign[r.keyword] === c.id);
            const dup = c.page && c.page !== "new" && (used.get(c.page) ?? 0) > 1;
            return (
              <div key={c.id} className={`ct-cluster${dup ? " is-bad" : ""}`}>
                <div className="ct-row">
                  <input className="gtm-input" value={c.name} onChange={(e) => set({ clusters: doc.clusters.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) })} aria-label="Nazwa klastra" maxLength={120} />
                  <select className="gtm-select" value={c.page} onChange={(e) => set({ clusters: doc.clusters.map((x) => (x.id === c.id ? { ...x, page: e.target.value } : x)) })} aria-label="Podstrona">
                    <option value="">(podstrona)</option>
                    {PAGES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="gtm-icon-btn"
                    aria-label="Usuń klaster"
                    onClick={() => set({ clusters: doc.clusters.filter((x) => x.id !== c.id), assign: Object.fromEntries(Object.entries(doc.assign).filter(([, v]) => v !== c.id)) })}
                  >
                    🗑
                  </button>
                </div>
                <div className="ct-chips">
                  {kws.map((k) => (
                    <span key={k.keyword} className="ct-chip is-on">
                      {k.keyword}
                    </span>
                  ))}
                  {kws.length > 0 && <span className="ct-muted">Σ {kws.reduce((a, k) => a + k.volume, 0).toLocaleString("pl-PL")} wyszukiwań</span>}
                </div>
                {dup && <p className="ct-bad">Kanibalizacja: dwa klastry na tej samej podstronie.</p>}
              </div>
            );
          })}
        </section>
        <section className="ct-card" data-coach="priorities">
          <h3>Priorytety ({doc.priorities.length}/3)</h3>
          {doc.priorities.length === 0 && <p className="ct-muted">Kliknij ★ przy frazie w tabeli (maks. 3).</p>}
          {doc.priorities.map((p) => (
            <label key={p.keyword} className="ct-field">
              <span>★ {p.keyword}: dlaczego?</span>
              <textarea className="gtm-textarea" rows={2} value={p.why} onChange={(e) => set({ priorities: doc.priorities.map((x) => (x.keyword === p.keyword ? { ...x, why: e.target.value } : x)) })} placeholder="Kto szuka, dlaczego zarobimy, jak trudno?" maxLength={1000} />
            </label>
          ))}
        </section>
      </div>
    </div>
  );
}

