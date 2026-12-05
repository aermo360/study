"use client";

import { useRef, useState } from "react";
import type { ContentBackend } from "@/lib/content/api-types";
import type { UploadDoc, UploadFile, UploadKind } from "@/lib/content/model";
import { UPLOAD_SLOTS, URL_RE } from "@/lib/content/pomelli";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "@/lib/content/schema";

const PER_SLOT = 3;

/** Zmniejsza obrazek w przeglądarce do JPEG (najdłuższy bok do 1800 px), żeby zmieścił się w limicie serwera. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let side = 1800;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.86, 0.72, 0.6]) {
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", q));
      if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
    }
    side = Math.round(side * 0.75);
  }
  throw new Error("too big");
}

const jpgName = (name: string) => name.replace(/\.[a-z0-9]+$/i, "") + ".jpg";

function Slot({
  kind,
  label,
  hint,
  files,
  full,
  backend,
  scenarioId,
  onAdd,
  onRemove,
}: {
  kind: UploadKind;
  label: string;
  hint: string;
  files: UploadFile[];
  full: boolean;
  backend: ContentBackend;
  scenarioId: string;
  onAdd: (f: UploadFile[]) => void;
  onRemove: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);

  const add = async (list: FileList | null) => {
    const picked = [...(list ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, PER_SLOT - files.length);
    if (!picked.length) {
      if (list?.length) setError("To nie jest obrazek. Wgraj PNG albo JPG (zrzut ekranu albo plik pobrany z Pomelli).");
      return;
    }
    if (!backend.upload) return;
    setBusy(true);
    setError("");
    const added: UploadFile[] = [];
    for (const f of picked) {
      try {
        const blob = await shrink(f);
        const r = await backend.upload(scenarioId, blob, jpgName(f.name));
        if (r.ok) added.push({ id: r.id, name: jpgName(f.name), kind });
        else setError(r.error);
      } catch {
        setError("Nie udało się odczytać obrazka. Spróbuj zrzutu ekranu w PNG albo JPG.");
      }
    }
    if (added.length) onAdd(added);
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  const canAdd = files.length < PER_SLOT && !full && !busy && !!backend.upload;
  return (
    <div
      className={`up-slot${over ? " is-over" : ""}${files.length ? " is-done" : ""}`}
      onDragOver={(e) => {
        if (!canAdd) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (canAdd) void add(e.dataTransfer.files);
      }}
    >
      <div className="up-slot__head">
        <span className="up-slot__mark" aria-hidden>
          {files.length ? "✓" : "○"}
        </span>
        <div>
          <strong>{label}</strong>
          <p className="ct-muted">{hint}</p>
        </div>
      </div>
      <div className="up-thumbs">
        {files.map((f) => {
          const url = backend.fileUrl?.(f.id) ?? null;
          return (
            <figure key={f.id} className="up-thumb">
              {url ? (
                <a href={url} target="_blank" rel="noreferrer" title="Otwórz w nowej karcie">
                  {/* Obrazek z naszego serwera albo blob z piaskownicy: next/image nic tu nie da. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={f.name} />
                </a>
              ) : (
                <div className="up-thumb__none">🖼️</div>
              )}
              <figcaption>
                <span title={f.name}>{f.name}</span>
                <button type="button" className="up-thumb__x" onClick={() => onRemove(f.id)} aria-label={`Usuń ${f.name}`}>
                  ×
                </button>
              </figcaption>
            </figure>
          );
        })}
        {canAdd && (
          <button type="button" className="up-add" onClick={() => input.current?.click()}>
            <span aria-hidden>＋</span>
            Wybierz plik
            <small>albo przeciągnij tutaj</small>
          </button>
        )}
        {busy && <div className="up-add up-add--busy">Wgrywam…</div>}
      </div>
      {error && <div className="gtm-field__err">{error}</div>}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => void add(e.target.files)} />
    </div>
  );
}

/** Zadanie z Pomelli: adres strony, polecenie, pliki i komentarz. */
export function UploadView({ doc, update, backend, scenarioId }: { doc: UploadDoc; update: (fn: (d: UploadDoc) => UploadDoc) => void; backend: ContentBackend; scenarioId: string }) {
  const set = (p: Partial<UploadDoc>) => update((d) => ({ ...d, ...p }));
  const urlOk = !doc.url.trim() || URL_RE.test(doc.url.trim());
  const full = doc.files.length >= MAX_UPLOAD_FILES;
  return (
    <div className="up-grid">
      <div className="ct-col">
        <section className="ct-card" data-coach="url">
          <h3>1. Strona marki</h3>
          <label className="ct-field">
            <span>Adres strony, którą wpisałeś/-aś w Pomelli</span>
            <input className="gtm-input" value={doc.url} onChange={(e) => set({ url: e.target.value })} placeholder="np. szprycha.pl albo strona Twojej firmy" maxLength={300} />
          </label>
          {!urlOk && <div className="gtm-field__err">To nie wygląda na adres strony (np. firma.pl).</div>}
          <p className="ct-muted" style={{ margin: 0 }}>
            Pomelli: <strong>labs.google/pomelli</strong>, logowanie kontem Google. Analiza strony trwa do kilku minut.
          </p>
        </section>
        <section className="ct-card" data-coach="prompt">
          <h3>2. Twoje polecenie dla Pomelli</h3>
          <label className="ct-field">
            <span>Usługa albo produkt + odbiorca + okazja</span>
            <textarea className="gtm-textarea" rows={3} value={doc.prompt} onChange={(e) => set({ prompt: e.target.value })} placeholder="np. Przegląd roweru po zimie dla osób dojeżdżających do pracy, kampania na marzec" maxLength={1500} />
          </label>
        </section>
        <section className="ct-card" data-coach="fix">
          <h3>4. Co AI zrobiło źle i co poprawiłeś/-aś</h3>
          <label className="ct-field">
            <span>Jedno, dwa zdania</span>
            <textarea className="gtm-textarea" rows={3} value={doc.fix} onChange={(e) => set({ fix: e.target.value })} placeholder="np. Pomelli wziął kolor z banera promocji i pisał po angielsku: zmieniłem kolor na ten z logo i nagłówek na polski." maxLength={1500} />
          </label>
        </section>
      </div>
      <section className="ct-card" data-coach="files">
        <h3>3. Pliki z Pomelli</h3>
        {!backend.upload && <p className="ct-muted">Tu nie można wgrywać plików.</p>}
        {backend.local && <p className="ct-muted">Piaskownica: pliki zostają tylko w tej karcie przeglądarki, nic nie trafia na serwer.</p>}
        <div className="up-slots">
          {UPLOAD_SLOTS.map((sl) => (
            <Slot
              key={sl.kind}
              kind={sl.kind}
              label={sl.label}
              hint={sl.hint}
              files={doc.files.filter((f) => f.kind === sl.kind)}
              full={full}
              backend={backend}
              scenarioId={scenarioId}
              onAdd={(fs) => update((d) => ({ ...d, files: [...d.files, ...fs].slice(0, MAX_UPLOAD_FILES) }))}
              onRemove={(id) => update((d) => ({ ...d, files: d.files.filter((f) => f.id !== id) }))}
            />
          ))}
        </div>
        <p className="ct-muted" style={{ margin: "10px 0 0" }}>
          Obrazki zmniejszamy w przeglądarce do JPG. Prowadzący widzi je w panelu gry.
        </p>
      </section>
    </div>
  );
}
