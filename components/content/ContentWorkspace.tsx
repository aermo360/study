"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Coach, type CoachTarget } from "@/components/auto/Coach";
import { ReportModal } from "@/components/gtm/GtmWorkspace";
import { NextStepCard, StepsPanel } from "@/components/gtm/steps";
import { Field, Modal } from "@/components/gtm/ui";
import { useSimWorkspace } from "@/components/sim/useSimWorkspace";
import type { ContentBackend, OpenedContent } from "@/lib/content/api-types";
import type { StepProgress } from "@/lib/content/grade";
import type { ContentDoc } from "@/lib/content/model";
import { DecideView, SnippetsView } from "./decide-views";
import { UploadView } from "./upload-view";
import { ArticleView, KeywordsView, PageView } from "./views";

const EMPTY_UPLOAD = { url: "", prompt: "", fix: "", files: [] };

const GRADE_NOTE = "Ocena sprawdza te same punkty co audyt na żywo (w zadaniu z frazami: intencje, klastry, podstrony i priorytety; w zadaniach na kartach: odpowiedzi na kartach; w zadaniu z Pomelli: komplet pól i plików, a pliki ogląda prowadzący).";

export function ContentWorkspace({ backend, opened, onBack, extra, onChanged }: { backend: ContentBackend; opened: OpenedContent; onBack?: () => void; extra?: ReactNode; onChanged?: () => void }) {
  const ws = useSimWorkspace<ContentDoc, never>({ backend, opened, onChanged, prefix: "study-content-draft" });
  const s = opened.scenario;
  const [brief, setBrief] = useState(opened.versions.length === 0 && opened.publishes === 0);
  const [report, setReport] = useState(false);
  const [submit, setSubmit] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [progress, setProgress] = useState<StepProgress[] | null>(null);
  const [progressBusy, setProgressBusy] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [coach, setCoach] = useState<CoachTarget | null>(null);
  const [nextHidden, setNextHidden] = useState(false);
  const docRef = useRef(ws.doc);
  useEffect(() => {
    docRef.current = ws.doc;
  }, [ws.doc]);

  const show = useCallback((where: string, title: string, text: string) => setCoach({ key: where, title, text }), []);
  const closeCoach = useCallback(() => setCoach(null), []);

  const checkProgress = async () => {
    setProgressBusy(true);
    setProgressError(null);
    try {
      await ws.flush();
      const r = await backend.progress(s.id, docRef.current);
      if (r.ok) setProgress(r.steps);
      else setProgressError(r.error);
    } catch {
      setProgressError("Brak połączenia z serwerem: spróbuj za chwilę.");
    } finally {
      setProgressBusy(false);
    }
  };

  const saveLabel = ws.saveState === "saved" ? "Zapisano" : ws.saveState === "saving" ? "Zapisywanie…" : ws.saveState === "dirty" ? "Niezapisane zmiany" : "Błąd zapisu";
  const d = ws.doc;

  return (
    <div className="gtm-root ct-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">{s.title}</span>
        <span className={`gtm-learn__save${ws.saveState === "error" ? " gtm-learn__save--error" : ""}`}>{saveLabel}</span>
        <button type="button" onClick={() => setBrief(true)}>
          Brief
        </button>
        <button type="button" data-coach="steps" onClick={() => setStepsOpen(true)}>
          Kroki i podpowiedzi
        </button>
        {ws.grade && (
          <button type="button" onClick={() => setReport(true)}>
            Ocena: {ws.grade.pct}%
          </button>
        )}
        {extra}
        {onBack && (
          <button type="button" onClick={onBack}>
            ← Lista zadań
          </button>
        )}
      </div>

      <header className="ct-head">
        <span className="ct-head__logo" aria-hidden>
          S
        </span>
        <div className="ct-head__who" title={s.lead}>
          <strong>{s.client.name}</strong>
          <span className="ct-muted"> · {s.lead}</span>
        </div>
        <button
          type="button"
          className="gtm-btn"
          onClick={() => {
            setStepsOpen(true);
            void checkProgress();
          }}
          disabled={progressBusy}
        >
          {progressBusy ? "Sprawdzam…" : "Sprawdź postęp"}
        </button>
        <button type="button" data-coach="publish" className="gtm-btn gtm-btn--primary" onClick={() => setSubmit(true)}>
          Oddaj do oceny{ws.versions.length ? ` (${ws.versions.length})` : ""}
        </button>
      </header>

      {ws.message && (
        <div className={`gtm-msg${ws.message.kind === "error" ? " gtm-msg--error" : ""}`}>
          {ws.message.text}
          {ws.message.restore && (
            <button type="button" className="gtm-btn gtm-btn--small" onClick={ws.message.restore}>
              Przywróć moją wersję
            </button>
          )}
          <button type="button" onClick={() => ws.setMessage(null)}>
            OK
          </button>
        </div>
      )}

      <main className="ct-main">
        {!nextHidden ? (
          <div className="ct-next">
            <NextStepCard steps={s.steps} progress={progress} onOpen={() => setStepsOpen(true)} />
            <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => setNextHidden(true)}>
              Zwiń
            </button>
          </div>
        ) : (
          <button type="button" className="gtm-btn gtm-btn--small" onClick={() => setNextHidden(false)} style={{ marginBottom: 12 }}>
            Następny krok
          </button>
        )}
        {s.kind === "keywords" && d.keywords && <KeywordsView doc={d.keywords} rows={s.keywords ?? []} onChange={(k) => ws.setDoc((x) => ({ ...x, keywords: k }))} />}
        {s.kind === "page" && d.page && <PageView doc={d.page} start={s.start.page!} onChange={(p) => ws.setDoc((x) => ({ ...x, page: p }))} onShow={show} />}
        {s.kind === "article" && d.article && <ArticleView doc={d.article} start={s.start.article!} paa={s.paa ?? []} onChange={(a) => ws.setDoc((x) => ({ ...x, article: a }))} onShow={show} />}
        {s.kind === "decide" && <DecideView sections={s.decide ?? []} doc={d.decide ?? { answers: {} }} onChange={(v) => ws.setDoc((x) => ({ ...x, decide: v }))} />}
        {s.kind === "upload" && (
          <UploadView doc={d.upload ?? EMPTY_UPLOAD} backend={backend} scenarioId={s.id} update={(fn) => ws.setDoc((x) => ({ ...x, upload: fn(x.upload ?? EMPTY_UPLOAD) }))} />
        )}
        {s.kind === "snippets" && <SnippetsView pages={s.snippetPages ?? []} doc={d.snippets ?? { items: {} }} onChange={(v) => ws.setDoc((x) => ({ ...x, snippets: v }))} />}
      </main>

      {submit && (
        <PublishDialog
          busy={ws.busy}
          nextN={(ws.versions.at(-1)?.n ?? 0) + 1}
          onClose={() => setSubmit(false)}
          onPublish={async (meta) => {
            if (await ws.publish(meta)) {
              setSubmit(false);
              setReport(true);
            }
          }}
        />
      )}
      {brief && <BriefModal opened={opened} onClose={() => setBrief(false)} />}
      {report && ws.grade && <ReportModal grade={ws.grade} maxPoints={s.maxPoints} publishes={ws.publishes} steps={s.steps} note={GRADE_NOTE} onClose={() => setReport(false)} />}
      {stepsOpen && (
        <StepsPanel
          steps={s.steps}
          note="„Sprawdź postęp” ocenia Twoją bieżącą wersję (bez oddawania i bez punktów), zaznacza zrobione kroki i podpowiada, co poprawić."
          progress={progress}
          busy={progressBusy}
          error={progressError}
          onCheck={() => void checkProgress()}
          onClose={() => setStepsOpen(false)}
          onShow={(i) => {
            const st = s.steps[i];
            setStepsOpen(false);
            show(st.where ?? "steps", `Krok ${i + 1}: ${st.title}`, st.detail[0] ?? st.hint);
          }}
        />
      )}
      {coach && <Coach target={coach} onClose={closeCoach} />}
    </div>
  );
}

function PublishDialog({ busy, nextN, onClose, onPublish }: { busy: boolean; nextN: number; onClose: () => void; onPublish: (m: { name: string; description: string }) => void }) {
  const [name, setName] = useState(`Wersja ${nextN}`);
  const [description, setDescription] = useState("");
  return (
    <Modal
      title="Oddaj do oceny"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="gtm-btn" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" disabled={busy} onClick={() => onPublish({ name: name.trim() || `Wersja ${nextN}`, description: description.trim() })}>
            {busy ? "Oddawanie…" : "Oddaj"}
          </button>
        </>
      }
    >
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        Ocena sprawdza oddaną wersję. Każde kolejne oddanie obniża punkty o 10% (najwyżej o 30%), więc najpierw „Sprawdź postęp”.
      </p>
      <Field label="Nazwa wersji" htmlFor="ct-pub-name">
        <input id="ct-pub-name" className="gtm-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Co zmieniłeś/-aś" htmlFor="ct-pub-desc">
        <textarea id="ct-pub-desc" className="gtm-textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </Field>
    </Modal>
  );
}

function BriefModal({ opened, onClose }: { opened: OpenedContent; onClose: () => void }) {
  const s = opened.scenario;
  // Krótko: cel w jednym zdaniu, kroki jako numerowane kafelki; wymagania i wskazówki zwinięte.
  return (
    <Modal
      title={s.title}
      onClose={onClose}
      wide
      footer={
        <button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>
          Do pracy
        </button>
      }
    >
      <p className="ct-brief__lead">{s.lead}</p>
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        ok. {s.minutes} min · {s.client.name} · {s.brief.paragraphs[0]}
      </p>
      <ol className="ct-brief__steps">
        {s.steps.map((st, i) => (
          <li key={i}>
            <span className="ct-brief__n">{i + 1}</span>
            <span>
              <strong>{st.title}</strong>
              <span className="gtm-small gtm-muted"> {st.detail[0]}</span>
            </span>
          </li>
        ))}
      </ol>
      {(s.brief.paragraphs.length > 1 || s.brief.requirements.length > 0) && (
        <details className="ct-brief__more">
          <summary>Więcej o zadaniu i wymagania</summary>
          {s.brief.paragraphs.slice(1).map((p, i) => (
            <p key={i} className="gtm-small">
              {p}
            </p>
          ))}
          <ul className="gtm-brief-steps gtm-small" style={{ listStyle: "disc" }}>
            {s.brief.requirements.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          {s.brief.tips.length > 0 && (
            <ul className="gtm-brief-steps gtm-small" style={{ listStyle: "disc" }}>
              {s.brief.tips.map((t, i) => (
                <li key={i}>💡 {t}</li>
              ))}
            </ul>
          )}
        </details>
      )}
    </Modal>
  );
}
