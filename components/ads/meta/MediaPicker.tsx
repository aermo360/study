"use client";

import { useState } from "react";
import { creativeOf } from "@/lib/ads/creatives/library";
import type { Aspect, CreativeStyle, MediaRef } from "@/lib/ads/model";
import { CreativeArt } from "../creative/CreativeArt";
import type { Vars } from "@/lib/ads/i18n";
import { useTx } from "../i18n";
import { Check, Field, Icon, Modal } from "../ui";
import { useDialogKeys } from "./helpers";

const ASPECTS: [Aspect, number][] = [
  ["1:1", 1],
  ["4:5", 0.8],
  ["9:16", 9 / 16],
  ["1.91:1", 1.91],
  ["16:9", 16 / 9],
];

function nearestAspect(w: number, h: number): Aspect {
  const r = w / h;
  return ASPECTS.reduce((best, cur) => (Math.abs(cur[1] - r) < Math.abs(best[1] - r) ? cur : best))[0];
}

/** Miniatura pliku w przeglądarce: oryginał nigdy nie trafia na serwer. */
async function thumbnail(file: File, t: (pl: string, vars?: Vars) => string): Promise<{ thumb: string; aspect: Aspect; video: boolean }> {
  const video = file.type.startsWith("video/");
  const url = URL.createObjectURL(file);
  try {
    const source: { el: CanvasImageSource; w: number; h: number } = video
      ? await new Promise((resolve, reject) => {
          const v = document.createElement("video");
          v.muted = true;
          v.preload = "auto";
          v.onloadeddata = () => {
            v.currentTime = Math.min(0.5, v.duration / 2 || 0);
          };
          v.onseeked = () => resolve({ el: v, w: v.videoWidth, h: v.videoHeight });
          v.onerror = () => reject(new Error(t("Nie udało się odczytać filmu.")));
          v.src = url;
        })
      : await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve({ el: img, w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => reject(new Error(t("Nie udało się odczytać obrazu.")));
          img.src = url;
        });
    const scale = Math.min(1, 360 / Math.max(source.w, source.h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(source.w * scale));
    canvas.height = Math.max(1, Math.round(source.h * scale));
    canvas.getContext("2d")!.drawImage(source.el, 0, 0, canvas.width, canvas.height);
    let thumb = canvas.toDataURL("image/webp", 0.72);
    if (!thumb.startsWith("data:image/webp")) thumb = canvas.toDataURL("image/jpeg", 0.72);
    return { thumb, aspect: nearestAspect(source.w, source.h), video };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const styles = (t: (pl: string) => string): [CreativeStyle, string][] => [
  ["product", t("Zdjęcie produktu")],
  ["ugc", t("Nagranie/zdjęcie telefonem (UGC)")],
  ["lifestyle", "Lifestyle"],
  ["text", t("Grafika z tekstem")],
  ["spot", t("Spot studyjny")],
  ["beforeAfter", t("Przed i po")],
];

export function MediaPicker({
  available,
  selected,
  multiple,
  onClose,
  onDone,
  title,
  libraryLabel: libraryProp,
  allowUpload = true,
}: {
  available: string[];
  selected: MediaRef[];
  multiple: boolean;
  onClose: () => void;
  onDone: (m: MediaRef[]) => void;
  title?: string;
  libraryLabel?: string;
  /** Spark Ads: tylko istniejące posty z konta, bez przesyłania plików. */
  allowUpload?: boolean;
}) {
  const t = useTx();
  const libraryLabel = libraryProp ?? t("Konto (biblioteka)");
  const [tab, setTab] = useState<"library" | "upload">("library");
  useDialogKeys(onClose);
  const [picked, setPicked] = useState<MediaRef[]>(selected);
  /** Własne pliki z tego okna i z reklamy: widać je w siatce, więc da się je odznaczyć i zaznaczyć ponownie. */
  const [uploads, setUploads] = useState<Extract<MediaRef, { kind: "upload" }>[]>(selected.filter((m) => m.kind === "upload"));
  const [upload, setUpload] = useState<{ thumb: string; aspect: Aspect; video: boolean; name: string } | null>(null);
  const [style, setStyle] = useState<CreativeStyle>("product");
  const [hook, setHook] = useState(false);
  const [error, setError] = useState("");

  const toggle = (m: MediaRef) => {
    const has = picked.some((p) => p.id === m.id);
    if (has) setPicked(picked.filter((p) => p.id !== m.id));
    else setPicked(multiple ? [...picked, m].slice(0, 10) : [m]);
  };

  return (
    <Modal
      wide
      title={title ?? t("Wybierz multimedia")}
      onClose={onClose}
      footer={
        <>
          <span className="ads-muted">{picked.length ? t("Wybrano: {n}", { n: picked.length }) : t("Nic nie wybrano")}</span>
          <button type="button" className="ads-btn" onClick={onClose}>
            {t("Anuluj")}
          </button>
          <button type="button" className="ads-btn ads-btn--primary" disabled={!picked.length} onClick={() => onDone(picked)}>
            {t("Gotowe")}
          </button>
        </>
      }
    >
      <div className="ads-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "library"} className={tab === "library" ? "is-active" : ""} onClick={() => setTab("library")}>
          {libraryLabel}
        </button>
        {allowUpload && (
          <button type="button" role="tab" aria-selected={tab === "upload"} className={tab === "upload" ? "is-active" : ""} onClick={() => setTab("upload")}>
            {t("Prześlij własny plik")}
          </button>
        )}
      </div>
      {tab === "library" ? (
        <div className="ads-library">
          {available.length === 0 && uploads.length === 0 && (
            <p className="ads-muted ads-library__empty">
              {allowUpload ? t("W bibliotece tego konta nie ma pasujących plików. Prześlij własny plik w drugiej zakładce.") : t("Na tym koncie nie ma pasujących plików.")}
            </p>
          )}
          {uploads.map((m) => {
            const on = picked.some((p) => p.id === m.id);
            return (
              <button key={m.id} type="button" className={`ads-library__item${on ? " is-on" : ""}`} onClick={() => toggle(m)} aria-pressed={on}>
                <span className="ads-library__img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumb} alt="" />
                </span>
                <span className="ads-library__name">{m.name}</span>
                <span className="ads-library__meta">
                  {t("Twój plik")} · {m.declared.video ? t("Film") : t("Obraz")} · {m.aspect}
                </span>
                {on && (
                  <span className="ads-library__check">
                    <Icon name="check" size={14} />
                  </span>
                )}
              </button>
            );
          })}
          {available.map((id) => {
            const c = creativeOf(id);
            if (!c) return null;
            const on = picked.some((p) => p.id === id);
            return (
              <button key={id} type="button" className={`ads-library__item${on ? " is-on" : ""}`} onClick={() => toggle({ kind: "library", id })} aria-pressed={on}>
                <span className="ads-library__img">
                  <CreativeArt creative={c} />
                </span>
                <span className="ads-library__name">{c.file}</span>
                <span className="ads-library__meta">
                  {c.kind === "video" ? `${t("Film")} · ${c.seconds} s` : t("Obraz")} · {c.aspect}
                </span>
                {on && (
                  <span className="ads-library__check">
                    <Icon name="check" size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="ads-upload">
          <p className="ads-muted">{t("Plik zostaje na Twoim komputerze: do symulatora trafia tylko mała miniatura. Symulator nie widzi treści pliku, więc opisz go poniżej.")}</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setError("");
              try {
                const th = await thumbnail(f, t);
                setUpload({ ...th, name: f.name.slice(0, 100) });
              } catch (err) {
                setError(err instanceof Error ? err.message : t("Nie udało się odczytać pliku."));
              }
            }}
          />
          {error && <p className="ads-field__msg ads-field__msg--error">{error}</p>}
          {upload && (
            <div className="ads-upload__card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={upload.thumb} alt={upload.name} />
              <div>
                <p>
                  <strong>{upload.name}</strong>
                  <br />
                  {upload.video ? t("Film") : t("Obraz")} · {t("proporcje {aspect}", { aspect: upload.aspect })}
                </p>
                <Field label={t("Co jest na kreacji?")}>
                  <select className="ads-select" value={style} onChange={(e) => setStyle(e.target.value as CreativeStyle)}>
                    {styles(t).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </Field>
                <Check label={upload.video ? t("Mocny początek: coś się dzieje w 1. sekundzie") : t("Przyciąga wzrok od razu (hook)")} checked={hook} onChange={setHook} />
                <button
                  type="button"
                  className="ads-btn ads-btn--primary"
                  onClick={() => {
                    const m: MediaRef = { kind: "upload", id: `u${Date.now().toString(36)}`, aspect: upload.aspect, thumb: upload.thumb, name: upload.name, declared: { style, video: upload.video, hook } };
                    setPicked(multiple ? [...picked, m].slice(0, 10) : [m]);
                    setUploads([m, ...uploads]);
                    setUpload(null);
                    setTab("library");
                  }}
                >
                  {t("Dodaj do reklamy")}
                </button>
              </div>
            </div>
          )}
          {uploads.length > 0 && <p className="ads-muted">{t("Przesłane pliki ({n}) są w zakładce „{tab}”: tam je zaznaczysz albo odznaczysz.", { n: uploads.length, tab: libraryLabel })}</p>}
        </div>
      )}
    </Modal>
  );
}
