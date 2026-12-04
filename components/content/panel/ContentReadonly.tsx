import type { ReactNode } from "react";
import { PhonePage, SerpSnippet } from "@/components/content/preview";
import { GradeView } from "@/components/gtm/GtmWorkspace";
import type { Grade } from "@/lib/ads/model";
import { KEYWORD_ROWS, PAGES } from "@/lib/content/keywords";
import { INTENT_LABELS, type ArticleDoc, type ContentDoc, type Intent, type KeywordDoc, type PageDoc } from "@/lib/content/model";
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

/** Praca studenta tylko do odczytu (panel prowadzącego): ocena i to, co oddał (frazy, podstrona albo brief z artykułem). */
export function ContentReadonly({ kind, doc, grade, maxPoints, draftOnly }: { kind: ContentScenario["kind"]; doc: ContentDoc; grade: Grade | null; maxPoints: number; draftOnly: boolean }) {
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
    </div>
  );
}
