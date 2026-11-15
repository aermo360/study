"use client";

import { useEffect, useRef, useState } from "react";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { Modal, Radio } from "../ui";
import { useDialogKeys } from "./helpers";

/** Okno „Wybierz cel kampanii”: lista celów po lewej, opis i „Dobre do” po prawej. */
export function ObjectiveDialog({ platform, current, onClose, onPick, change }: { platform: PlatformDef; current: string | null; onClose: () => void; onPick: (id: string) => void; change?: boolean }) {
  const t = useTx();
  useDialogKeys(onClose);
  const [sel, setSel] = useState(current ?? platform.objectives[0].id);
  const list = useRef<HTMLDivElement>(null);
  // Fokus na zaznaczonym celu: strzałki zmieniają cel, Enter zatwierdza.
  useEffect(() => list.current?.querySelector<HTMLElement>("input:checked")?.focus({ preventScroll: true }), []);
  const o = platform.objectives.find((x) => x.id === sel)!;
  return (
    <Modal
      wide
      title={change ? t("Zmień cel kampanii") : t("Utwórz nową kampanię")}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ads-btn" onClick={onClose}>
            {t("Anuluj")}
          </button>
          <button type="button" className="ads-btn ads-btn--primary" onClick={() => onPick(sel)}>
            {change ? t("Zmień cel") : t("Dalej")}
          </button>
        </>
      }
    >
      <h3 className="ads-modal__sub">{t("Wybierz cel kampanii")}</h3>
      <div className="ads-objectives">
        <div className="ads-stack" ref={list} onKeyDown={(e) => e.key === "Enter" && onPick(sel)} onDoubleClick={() => onPick(sel)}>
          {platform.objectives.map((x) => (
            <Radio key={x.id} name="objective" label={t(x.label)} checked={sel === x.id} onChange={() => setSel(x.id)} />
          ))}
        </div>
        <div className="ads-objectives__info">
          <h4>{t(o.label)}</h4>
          <p>{t(o.help)}</p>
          <p className="ads-muted">{t("Dobre do:")}</p>
          <ul>
            {o.goodFor.map((g) => (
              <li key={g}>{t(g)}</li>
            ))}
          </ul>
          {change && <p className="ads-field__msg ads-field__msg--warn">{t("Zmiana celu przestawi lokalizacje konwersji i cele skuteczności w zestawach reklam.")}</p>}
        </div>
      </div>
    </Modal>
  );
}
