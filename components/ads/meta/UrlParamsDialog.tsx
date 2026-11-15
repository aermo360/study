"use client";

import { useState } from "react";
import { Field, Modal } from "../ui";
import { useDialogKeys } from "./helpers";

/** Kreator parametrów UTM (jak „Utwórz parametr adresu URL” w menedżerze reklam). */
export function UrlParamsDialog({ value, campaignName, onClose, onDone, source = "facebook" }: { value: string; campaignName: string; onClose: () => void; onDone: (v: string) => void; source?: string }) {
  useDialogKeys(onClose);
  const current = new URLSearchParams(value);
  /** Pozostałe parametry (np. ref=…, utm_term) zostają w adresie. */
  const other = [...current].filter(([k]) => !["utm_source", "utm_medium", "utm_campaign", "utm_content"].includes(k));
  const slug = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/ł/g, "l")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  const [p, setP] = useState({
    utm_source: current.get("utm_source") ?? source,
    utm_medium: current.get("utm_medium") ?? "paid_social",
    utm_campaign: current.get("utm_campaign") ?? slug(campaignName),
    utm_content: current.get("utm_content") ?? "",
  });
  const out = [...Object.entries(p).filter(([, v]) => v.trim()), ...other]
    .map(([k, v]) => `${k}=${encodeURIComponent(v.trim())}`)
    .join("&");
  const row = (key: keyof typeof p, label: string, hint: string) => (
    <Field label={label} hint={hint}>
      <input className="ads-input" value={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && onDone(out)} aria-label={label} />
    </Field>
  );
  return (
    <Modal
      title="Utwórz parametry adresu URL"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ads-btn" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="ads-btn ads-btn--primary" onClick={() => onDone(out)}>
            Zastosuj
          </button>
        </>
      }
    >
      {row("utm_source", "Źródło kampanii (utm_source)", `Skąd przychodzi ruch, np. ${source}.`)}
      {row("utm_medium", "Medium kampanii (utm_medium)", "Rodzaj ruchu, np. paid_social, cpc.")}
      {row("utm_campaign", "Nazwa kampanii (utm_campaign)", "Krótko, bez spacji i polskich znaków.")}
      {row("utm_content", "Treść kampanii (utm_content)", "Opcjonalnie: wariant reklamy, np. film_mechanik.")}
      <p className="ads-muted">Podgląd: <code>{out || "—"}</code></p>
    </Modal>
  );
}
