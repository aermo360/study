"use client";

import { answerKey, itemFields, type DecideDoc, type DecideField, type DecideItem, type DecideSection, type DecideVisual, type SnippetPage, type SnippetsDoc } from "@/lib/content/model";
import { SNIPPET_RULES } from "@/lib/content/snippet-rules";
import { SerpSnippet } from "./preview";

const MONTH_SHORT = ["Sty", "Lut", "Mar", "Kwi", "Maj", "Cze", "Lip", "Sie", "Wrz", "Paź", "Lis", "Gru"];

/* ------------------------------------------------------------------ obrazki na kartach */

function Trend({ values, picked }: { values: number[]; picked?: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="dc-trend" aria-label="Popularność w ciągu roku">
      {values.map((v, i) => (
        <span key={i} className={`dc-trend__col${picked === String(i + 1) ? " is-picked" : ""}`}>
          <span className="dc-trend__bar" style={{ height: `${Math.max(4, (v / max) * 100)}%` }} />
        </span>
      ))}
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="dc-stars" aria-label={`${n} na 5`}>
      {"★★★★★".slice(0, n)}
      <span className="dc-stars__off">{"★★★★★".slice(n)}</span>
    </span>
  );
}

export function Visual({ v, picked }: { v: DecideVisual; picked?: string }) {
  switch (v.type) {
    case "text":
      return <p className="dc-quote">{v.text}</p>;
    case "post":
      return (
        <div className="dc-post">
          <span className="dc-badge">{v.channel}</span>
          <span>{v.text}</span>
        </div>
      );
    case "trend":
      return <Trend values={v.values} picked={picked} />;
    case "listing":
      return (
        <div className="dc-listing">
          <span className="dc-badge">{v.source}</span>
          <strong>{v.name}</strong>
          <span>📍 {v.address}</span>
          <span>📞 {v.phone}</span>
        </div>
      );
    case "review":
      return (
        <div className="dc-review">
          <span>
            <Stars n={v.stars} /> <strong>{v.author}</strong>
          </span>
          <span>{v.text}</span>
        </div>
      );
    case "gsc": {
      const ctr = v.clicks != null && v.impr ? ((v.clicks / v.impr) * 100).toFixed(1).replace(".", ",") : null;
      return (
        <div className="dc-gsc">
          <div className="dc-gsc__page">{v.page}</div>
          {v.query && <div className="dc-gsc__query">🔎 {v.query}</div>}
          {v.status ? (
            <div className="dc-gsc__status">⚠ {v.status}</div>
          ) : (
            <div className="dc-gsc__nums">
              <span>
                <b>{v.clicks}</b> kliknięć
              </span>
              <span>
                <b>{v.impr?.toLocaleString("pl-PL")}</b> wyświetleń
              </span>
              <span>
                CTR <b>{ctr}%</b>
              </span>
              <span>
                pozycja <b>{v.pos?.toFixed(1).replace(".", ",")}</b>
              </span>
            </div>
          )}
          {v.note && <div className="dc-gsc__note">{v.note}</div>}
        </div>
      );
    }
  }
}

/* ------------------------------------------------------------------ zadania na kartach */

function FieldPicker({ field, value, onPick }: { field: DecideField; value: string; onPick: (v: string) => void }) {
  if (field.id === "month") {
    return (
      <div className="dc-months" role="radiogroup" aria-label={field.label}>
        {field.options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} title={o.label} className={`dc-month${value === o.value ? " is-on" : ""}${o.value === "any" ? " dc-month--any" : ""}`} onClick={() => onPick(o.value)}>
            {o.value === "any" ? "Cały rok" : MONTH_SHORT[Number(o.value) - 1]}
          </button>
        ))}
      </div>
    );
  }
  // Krótkie etykiety jako przyciski w rzędzie, dłuższe jako lista z kółkiem wyboru (czytelniej niż poszarpane „pigułki”).
  const list = field.options.some((o) => o.label.length > 24);
  return (
    <div className={`dc-opts${list ? " dc-opts--list" : ""}`} role="radiogroup" aria-label={field.label}>
      {field.options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={`dc-opt${value === o.value ? " is-on" : ""}`} onClick={() => onPick(o.value)}>
          {list && <span className="dc-opt__dot" aria-hidden />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Dopisek z tytułu karty opinii („1★ Konto bez historii”), jeśli mówi coś więcej niż imię autora. */
function reviewNote(title: string, author: string): string {
  const t = title.replace(/^\d★\s*/, "").trim();
  return t && t !== author ? t : "";
}

function Card({ sec, item, n, answers, onPick }: { sec: DecideSection; item: DecideItem; n: number; answers: Record<string, string>; onPick: (k: string, v: string) => void }) {
  const fields = itemFields(sec, item);
  const done = fields.every((f) => answers[answerKey(item.id, f.id)]);
  return (
    <article className={`dc-card${done ? " is-done" : ""}`}>
      <header className="dc-card__head">
        <span className="dc-card__n" title={done ? "Odpowiedziano" : "Bez odpowiedzi"}>{n}</span>
        {item.visual?.type === "review" ? (
          // Opinia: gwiazdki i autor w nagłówku, treść niżej (bez powtarzania tytułu karty).
          <h4>
            <Stars n={item.visual.stars} /> {item.visual.author}
            {reviewNote(item.title, item.visual.author) && <span className="dc-card__note"> · {reviewNote(item.title, item.visual.author)}</span>}
          </h4>
        ) : (
          <h4>{item.title}</h4>
        )}
      </header>
      {item.visual?.type === "review" ? <p className="dc-quote">{item.visual.text}</p> : item.visual && <Visual v={item.visual} picked={answers[answerKey(item.id, "month")]} />}
      {fields.map((f) => (
        <div key={f.id} className="dc-field">
          {fields.length > 1 && <span className="dc-field__label">{f.label}</span>}
          <FieldPicker field={f} value={answers[answerKey(item.id, f.id)] ?? ""} onPick={(v) => onPick(answerKey(item.id, f.id), v)} />
        </div>
      ))}
    </article>
  );
}

export function DecideView({ sections, doc, onChange }: { sections: DecideSection[]; doc: DecideDoc; onChange: (d: DecideDoc) => void }) {
  const answers = doc.answers ?? {};
  const pick = (k: string, v: string) => onChange({ answers: { ...answers, [k]: v } });
  return (
    <div className="dc-root">
      {sections.map((sec) => {
        const total = sec.items.reduce((a, i) => a + itemFields(sec, i).length, 0);
        const given = sec.items.reduce((a, i) => a + itemFields(sec, i).filter((f) => answers[answerKey(i.id, f.id)]).length, 0);
        const single = sec.items.every((i) => itemFields(sec, i).length === 1) ? itemFields(sec, sec.items[0])[0] : null;
        return (
          <section key={sec.id} className="ct-card dc-sec">
            <div className="dc-sec__head" data-coach={`sec-${sec.id}`}>
              <h3>{sec.title}</h3>
              <span className={`dc-count${given === total ? " is-done" : ""}`}>
                {given} / {total}
              </span>
            </div>
            <p className="ct-muted dc-sec__intro">{sec.intro}</p>
            {single && single.options.length > 0 && single.id !== "month" && <p className="dc-sec__q">{single.label}</p>}
            <div className={`dc-grid${sec.items.some((i) => i.visual?.type === "gsc" || i.options) ? " dc-grid--wide" : ""}`}>
              {sec.items.map((item, i) => (
                <Card key={item.id} sec={sec} item={item} n={i + 1} answers={answers} onPick={pick} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ wyniki w Google dla kilku podstron */

export function SnippetsView({ pages, doc, onChange }: { pages: SnippetPage[]; doc: SnippetsDoc; onChange: (d: SnippetsDoc) => void }) {
  const items = doc.items ?? {};
  const all = pages.map((p) => items[p.id] ?? { title: "", meta: "" });
  const set = (id: string, patch: Partial<{ title: string; meta: string }>) => onChange({ items: { ...items, [id]: { ...(items[id] ?? { title: "", meta: "" }), ...patch } } });
  const okCount = pages.reduce((a, p, i) => a + SNIPPET_RULES.filter((r) => r.test(all[i], p, all)).length, 0);
  return (
    <div className="dc-root">
      <div className="ct-card dc-sec" data-coach="snip-list">
        <div className="dc-sec__head">
          <h3>Sześć podstron, sześć wyników w Google</h3>
          <span className={`dc-count${okCount === pages.length * SNIPPET_RULES.length ? " is-done" : ""}`}>
            {okCount} / {pages.length * SNIPPET_RULES.length} ✓
          </span>
        </div>
        <p className="ct-muted dc-sec__intro">Przy każdej podstronie: fraza, fakty z firmy i podgląd wyniku na żywo. Lista pod podglądem pokazuje, czego jeszcze brakuje.</p>
      </div>
      {pages.map((p, i) => {
        const s = all[i];
        return (
          <section key={p.id} className="ct-card sn-page">
            <div className="sn-page__form">
              <div className="sn-page__head">
                <strong>{p.topic}</strong>
                <code>{p.url}</code>
              </div>
              <div className="ct-chips">
                <span className="ct-chip is-on">Fraza: {p.keyword}</span>
              </div>
              <div className="ct-chips">
                {p.facts.map((f) => (
                  <span key={f} className="ct-chip">
                    {f}
                  </span>
                ))}
              </div>
              <label className="ct-field" style={{ marginTop: 10 }}>
                <span>Title</span>
                <input className="gtm-input" value={s.title} maxLength={200} onChange={(e) => set(p.id, { title: e.target.value })} />
              </label>
              <label className="ct-field">
                <span>Opis (meta description)</span>
                <textarea className="gtm-textarea" rows={3} value={s.meta} maxLength={400} onChange={(e) => set(p.id, { meta: e.target.value })} />
              </label>
            </div>
            <div className="sn-page__preview">
              <SerpSnippet title={s.title} meta={s.meta} url={p.url} />
              <ul className="sn-rules">
                {SNIPPET_RULES.map((r) => {
                  const ok = r.test(s, p, all);
                  return (
                    <li key={r.id} className={ok ? "ct-good" : "ct-bad"}>
                      {ok ? "✓" : "✗"} {r.label}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}
