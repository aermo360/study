import type { ReactNode } from "react";
import { PhonePage, SerpSnippet } from "@/components/content/preview";
import { GradeView } from "@/components/gtm/GtmWorkspace";
import type { Grade } from "@/lib/ads/model";
import { KEYWORD_ROWS, PAGES } from "@/lib/content/keywords";
import { INTENT_LABELS, answerKey, itemFields, optionLabel, type ArticleDoc, type ContentDoc, type DecideSection, type Intent, type KeywordDoc, type PageDoc, type SnippetPage, type UploadDoc } from "@/lib/content/model";
import type { ContentScenario } from "@/lib/content/scenarios";

const GRADE_NOTE = "Ocena sprawdza te same punkty co audyt na żywo.";
const ARTICLE_URL = "/blog/rower-na-zime";

const intentLabel = (i: Intent | "" | undefined) => (i ? INTENT_LABELS[i] : "—");
const pageLabel = (v: string) => (v ? (PAGES.find((p) => p.value === v)?.label ?? v) : "—");

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="gtm-card">
      <div className="gtm-card__head">
        <h2>{title}</h2>
      </div>
      <div className="gtm-card__body">{children}</div>
    </section>
  );
}

function KeywordsReadonly({ doc }: { doc: KeywordDoc }) {
  const cluster = (k: string) => doc.clusters.find((c) => c.id === doc.assign[k]);
  return (
    <>
      <Section title="Frazy: intencje, klastry i priorytety">
        <table className="gtm-table">
          <thead>
            <tr>
              <th>Fraza</th>
              <th>Wolumen</th>
              <th>Trudność</th>
              <th>Intencja</th>
              <th>Klaster</th>
              <th>Podstrona</th>
            </tr>
          </thead>
          <tbody>
            {KEYWORD_ROWS.map((r) => {
              const c = cluster(r.keyword);
              const pri = doc.priorities.some((p) => p.keyword === r.keyword);
              return (
                <tr key={r.keyword}>
                  <td>
                    {pri ? "★ " : ""}
                    {r.keyword}
                  </td>
                  <td className="gtm-small">{r.volume}</td>
                  <td className="gtm-small">{r.kd}</td>
                  <td className="gtm-small">{intentLabel(doc.intents[r.keyword])}</td>
                  <td className="gtm-small">{c?.name || "—"}</td>
                  <td className="gtm-small">{c ? pageLabel(c.page) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
      <Section title={`Klastry (${doc.clusters.length})`}>
        {doc.clusters.length === 0 ? (
          <p className="gtm-small">Brak klastrów.</p>
        ) : (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Klaster</th>
                <th>Podstrona</th>
                <th>Frazy</th>
              </tr>
            </thead>
            <tbody>
              {doc.clusters.map((c) => (
                <tr key={c.id}>
                  <td>{c.name || "(bez nazwy)"}</td>
                  <td className="gtm-small">{pageLabel(c.page)}</td>
                  <td className="gtm-small">
                    {Object.entries(doc.assign)
                      .filter(([, id]) => id === c.id)
                      .map(([k]) => k)
                      .join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
      <Section title={`Priorytety (${doc.priorities.length}/3)`}>
        {doc.priorities.length === 0 ? (
          <p className="gtm-small">Brak priorytetów.</p>
        ) : (
          <table className="gtm-table">
            <tbody>
              {doc.priorities.map((p) => (
                <tr key={p.keyword}>
                  <td>★ {p.keyword}</td>
                  <td className="gtm-small" style={{ whiteSpace: "pre-wrap" }}>
                    {p.why || "(bez uzasadnienia)"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </>
  );
}

function Previews({ title, meta, url, body }: { title: string; meta: string; url: string; body: string }) {
  return (
    <div className="ct-grid">
      <div className="ct-col">
        <Section title="Wynik w Google">
          <SerpSnippet title={title} meta={meta} url={url} />
          <p className="gtm-small" style={{ marginTop: 10 }}>
            Adres: <code>{url || "—"}</code>
          </p>
        </Section>
      </div>
      <div className="ct-col">
        <Section title="Strona w telefonie">
          <PhonePage md={body} title={title} />
        </Section>
      </div>
    </div>
  );
}

function PageReadonly({ doc }: { doc: PageDoc }) {
  const s = doc.schema;
  return (
    <>
      <Previews title={doc.title} meta={doc.meta} url={doc.slug} body={doc.body} />
      <Section title="Dane strukturalne: LocalBusiness">
        {s.enabled ? (
          <table className="gtm-table">
            <tbody>
              {(
                [
                  ["Nazwa firmy", s.name],
                  ["Ulica i numer", s.street],
                  ["Kod pocztowy", s.postal],
                  ["Miasto", s.city],
                  ["Telefon", s.phone],
                ] as const
              ).map(([label, value]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td className="gtm-small">{value || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="gtm-small">Wyłączone.</p>
        )}
      </Section>
    </>
  );
}

function ArticleReadonly({ doc }: { doc: ArticleDoc }) {
  const b = doc.brief;
  return (
    <>
      <Section title="Brief">
        <table className="gtm-table">
          <tbody>
            {(
              [
                ["Fraza główna", b.keyword],
                ["Intencja", intentLabel(b.intent)],
                ["Kąt", b.angle],
                ["Konspekt", b.outline],
                ["E-E-A-T", b.eeat],
                ["Wezwanie do działania", b.cta],
              ] as const
            ).map(([label, value]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className="gtm-small" style={{ whiteSpace: "pre-wrap" }}>
                  {value || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Previews title={doc.title} meta={doc.meta} url={ARTICLE_URL} body={doc.body} />
    </>
  );
}

function DecideReadonly({ sections, doc, reference, accepted }: { sections: DecideSection[]; doc: ContentDoc; reference: ContentDoc; accepted?: Record<string, string[]> }) {
  const a = doc.decide?.answers ?? {};
  const ref = reference.decide?.answers ?? {};
  return (
    <>
      {sections.map((sec) => (
        <Section key={sec.id} title={sec.title}>
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Karta</th>
                <th>Odpowiedź</th>
                <th>Poprawne</th>
              </tr>
            </thead>
            <tbody>
              {sec.items.flatMap((item) =>
                itemFields(sec, item).map((f) => {
                  const k = answerKey(item.id, f.id);
                  const ok = accepted?.[k] ?? (ref[k] ? [ref[k]] : []);
                  const same = !!a[k] && ok.includes(a[k]);
                  return (
                    <tr key={k}>
                      <td className="gtm-small">
                        {item.title}
                        {itemFields(sec, item).length > 1 ? ` · ${f.label}` : ""}
                      </td>
                      <td className={`gtm-small ${same ? "ct-good" : a[k] ? "ct-bad" : ""}`}>{optionLabel(sec, item, f.id, a[k])}</td>
                      <td className="gtm-small ct-muted">{ok.map((v) => optionLabel(sec, item, f.id, v)).join(" albo ")}</td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </Section>
      ))}
      <p className="gtm-small gtm-muted">Zielone = odpowiedź poprawna, czerwone = błędna. Przy niektórych kartach poprawne są dwie odpowiedzi (np. dwa miesiące publikacji).</p>
    </>
  );
}

function SnippetsReadonly({ pages, doc }: { pages: SnippetPage[]; doc: ContentDoc }) {
  return (
    <Section title="Wyniki w Google dla podstron">
      <div style={{ display: "grid", gap: 16 }}>
        {pages.map((p) => {
          const s = doc.snippets?.items?.[p.id] ?? { title: "", meta: "" };
          return (
            <div key={p.id}>
              <div className="gtm-small gtm-muted">
                {p.topic} · fraza: {p.keyword}
              </div>
              <SerpSnippet title={s.title} meta={s.meta} url={p.url} />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

/** Praca studenta tylko do odczytu (panel prowadzącego): ocena i to, co oddał (frazy, podstrona albo brief z artykułem). */
function UploadReadonly({ doc, fileBase }: { doc: UploadDoc; fileBase?: string }) {
  return (
    <Section title="Kampania w Pomelli">
      <dl className="gtm-small" style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", margin: "0 0 14px" }}>
        <dt className="gtm-muted">Strona</dt>
        <dd style={{ margin: 0 }}>{doc.url || "—"}</dd>
        <dt className="gtm-muted">Polecenie</dt>
        <dd style={{ margin: 0 }}>{doc.prompt || "—"}</dd>
        <dt className="gtm-muted">Co poprawił(a)</dt>
        <dd style={{ margin: 0 }}>{doc.fix || "—"}</dd>
      </dl>
      <div className="up-thumbs">
        {doc.files.length === 0 && <p className="gtm-small gtm-muted">Bez plików.</p>}
        {doc.files.map((f) => (
          <figure key={f.id} className="up-thumb up-thumb--big">
            {fileBase && !f.id.startsWith("wzor-") ? (
              <a href={`${fileBase}/${f.id}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${fileBase}/${f.id}`} alt={f.name} />
              </a>
            ) : (
              <div className="up-thumb__none">🖼️</div>
            )}
            <figcaption>
              <span>{f.kind === "dna" ? "Business DNA" : "Kreacja"} · {f.name}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

export function ContentReadonly({ kind, sections, pages, reference, accepted, doc, grade, maxPoints, draftOnly, fileBase }: { kind: ContentScenario["kind"]; sections?: DecideSection[]; pages?: SnippetPage[]; reference?: ContentDoc; accepted?: Record<string, string[]>; doc: ContentDoc; grade: Grade | null; maxPoints: number; draftOnly: boolean; /** Adres plików studenta, np. /panel/gra/12/plik. */ fileBase?: string }) {
  return (
    <div className="gtm-root ct-root" style={{ minHeight: 0, background: "transparent" }}>
      {draftOnly && <div className="gtm-msg">Student jeszcze nie oddał pracy: poniżej szkic z obszaru roboczego.</div>}
      {grade && (
        <Section title="Ocena">
          <GradeView grade={grade} maxPoints={maxPoints} note={GRADE_NOTE} />
        </Section>
      )}
      {kind === "keywords" && doc.keywords && <KeywordsReadonly doc={doc.keywords} />}
      {kind === "page" && doc.page && <PageReadonly doc={doc.page} />}
      {kind === "article" && doc.article && <ArticleReadonly doc={doc.article} />}
      {kind === "decide" && sections && <DecideReadonly sections={sections} doc={doc} reference={reference ?? {}} accepted={accepted} />}
      {kind === "snippets" && pages && <SnippetsReadonly pages={pages} doc={doc} />}
      {kind === "upload" && doc.upload && <UploadReadonly doc={doc.upload} fileBase={fileBase} />}
    </div>
  );
}
