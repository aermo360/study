"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { DemoFrame } from "@/components/slides/DemoFrame";
import { browserStore, clearDraft, loadDraft, saveDraft } from "@/lib/playground-store";
import { buildSrcDoc, hashSource } from "@/lib/srcdoc";

type Code = { html: string; css: string };
type Props = {
  /** Klucz szkicu w pamięci przeglądarki, np. "html-cw-1/szkielet". */
  storageKey: string;
  starter: Code;
  title: string;
  /** Powrót do prezentacji, z której otwarto piaskownicę. */
  backHref?: string;
};

const STATUS = {
  start: "Kod startowy. Twoje zmiany zapiszą się w tej przeglądarce.",
  restored: "Wczytano Twoją wersję zapisaną w tej przeglądarce.",
  saved: "Zapisano w tej przeglądarce.",
  failed: "Nie udało się zapisać w tej przeglądarce. Pobierz plik, zanim zamkniesz kartę.",
} as const;

const noSubscribe = () => () => {};

/**
 * Piaskownica: kod HTML i CSS po lewej, podgląd na żywo po prawej. Bez instalacji i bez konta;
 * szkic zostaje w localStorage tej przeglądarki, podgląd działa w odizolowanej ramce bez skryptów.
 */
export function Playground(props: Props) {
  // Szkic czytamy z pamięci przeglądarki dopiero po stronie klienta — serwer go nie zna.
  const isClient = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink">
      {isClient ? <Editor {...props} /> : <p className="m-auto text-sm text-muted">Wczytuję piaskownicę…</p>}
    </div>
  );
}

function Editor({ storageKey, starter, title, backHref }: Props) {
  const starterHash = hashSource(`${starter.html}\u0000${starter.css}`);
  const [initial] = useState(() => {
    const draft = loadDraft(browserStore(), storageKey);
    return {
      code: draft ? { html: draft.html, css: draft.css } : starter,
      restored: draft !== null,
      stale: draft !== null && draft.starter !== starterHash,
    };
  });
  const [code, setCode] = useState<Code>(initial.code);
  const [preview, setPreview] = useState<Code>(initial.code);
  const [status, setStatus] = useState<keyof typeof STATUS>(initial.restored ? "restored" : "start");
  const [stale, setStale] = useState(initial.stale);
  const [showCss, setShowCss] = useState(initial.code.css.trim() !== "");
  const [frame, setFrame] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const escaped = useRef(false);

  const change = (patch: Partial<Code>) => {
    const next = { ...code, ...patch };
    setCode(next);
    if (timer.current) clearTimeout(timer.current);
    // Podgląd i zapis chwilę po ostatnim znaku, żeby ramka nie przeładowywała się przy każdej literze.
    timer.current = setTimeout(() => {
      setPreview(next);
      setStatus(saveDraft(browserStore(), storageKey, { ...next, starter: starterHash, t: Date.now() }) ? "saved" : "failed");
    }, 250);
  };

  const reset = () => {
    if (!window.confirm("Wrócić do kodu startowego? Twoje zmiany w tej piaskownicy zostaną usunięte.")) return;
    if (timer.current) clearTimeout(timer.current);
    clearDraft(browserStore(), storageKey);
    setCode(starter);
    setPreview(starter);
    setShowCss(starter.css.trim() !== "");
    setStale(false);
    setStatus("start");
    setFrame((f) => f + 1);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([buildSrcDoc({ ...code, base: null })], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onKeyDown = (field: keyof Code) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      escaped.current = true; // Esc, potem Tab: wyjście z pola klawiaturą
      return;
    }
    const plain = !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey;
    const wasEscaped = escaped.current;
    escaped.current = false;
    if (!plain || (e.key !== "Tab" && e.key !== "Enter") || (e.key === "Tab" && wasEscaped)) return;

    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end, value } = el;
    // Tab = dwie spacje; Enter zachowuje wcięcie bieżącej linii.
    const insert = e.key === "Tab" ? "  " : `\n${/^[ \t]*/.exec(value.slice(value.lastIndexOf("\n", start - 1) + 1, start))![0]}`;
    e.preventDefault();
    // insertText zachowuje historię cofania (Ctrl+Z); gdy przeglądarka go nie obsługuje, podmieniamy tekst sami.
    if (!document.execCommand("insertText", false, insert)) {
      change({ [field]: value.slice(0, start) + insert + value.slice(end) });
      requestAnimationFrame(() => el.setSelectionRange(start + insert.length, start + insert.length));
    }
  };

  const pane = (field: keyof Code, file: string, grow: string) => (
    <label className={`flex min-h-0 flex-col ${grow}`}>
      <span className="flex items-center justify-between border-b border-line px-4 py-2 text-xs font-semibold text-muted">
        <span className="pg-code">{file}</span>
        {field === "css" && (
          <button type="button" className="link" onClick={() => setShowCss(false)}>
            Zwiń
          </button>
        )}
      </span>
      <textarea
        className="pg-code min-h-0 flex-1 resize-none bg-paper px-4 py-3 text-sm leading-relaxed text-ink outline-none"
        value={code[field]}
        onChange={(e) => change({ [field]: e.target.value })}
        onKeyDown={onKeyDown(field)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        aria-label={`Kod ${file}`}
      />
    </label>
  );

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line bg-paper px-5 py-3">
        <div className="mr-auto min-w-0">
          <p className="eyebrow">Piaskownica</p>
          <h1 className="font-display truncate text-lg">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {backHref && (
            <Link href={backHref} className="btn btn-ghost btn-sm">
              ← Slajdy
            </Link>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFrame((f) => f + 1)}>
            Odśwież podgląd
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={download}>
            Pobierz index.html
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={reset}>
            Zacznij od nowa
          </button>
        </div>
      </header>

      {stale && (
        <p className="border-b border-line bg-amber-soft px-5 py-2 text-sm text-ink">
          Kod na slajdzie zmienił się od Twojego ostatniego zapisu. „Zacznij od nowa” wczyta aktualną wersję.
        </p>
      )}

      <main className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-3 p-3 md:grid-cols-2 md:grid-rows-1">
        <section className="card flex min-h-0 flex-col overflow-hidden" aria-label="Kod">
          {pane("html", "index.html", showCss ? "flex-[3]" : "flex-1")}
          {showCss ? (
            <div className="flex min-h-0 flex-[2] flex-col border-t border-line">{pane("css", "style.css", "flex-1")}</div>
          ) : (
            <button
              type="button"
              className="pg-code border-t border-line px-4 py-2 text-left text-xs font-semibold text-muted hover:text-ink"
              onClick={() => setShowCss(true)}
            >
              + style.css
            </button>
          )}
        </section>
        <section className="card flex min-h-0 flex-col overflow-hidden" aria-label="Podgląd">
          <span className="border-b border-line px-4 py-2 text-xs font-semibold text-muted">Podgląd w przeglądarce</span>
          <div className="pg-preview min-h-0 flex-1">
            <DemoFrame key={frame} srcDoc={buildSrcDoc(preview)} title="Podgląd strony" interactive />
          </div>
        </section>
      </main>

      <footer className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line bg-paper px-5 py-2 text-xs text-muted">
        <span role="status" className={status === "failed" ? "font-semibold text-accent" : undefined}>
          {STATUS[status]}
        </span>
        <span className="ml-auto">Wspólny komputer? Przed wyjściem pobierz plik i kliknij „Zacznij od nowa”.</span>
      </footer>
    </>
  );
}
