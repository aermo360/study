"use client";

import { plural } from "@/lib/ads/format";
import type { Issue } from "@/lib/ads/model";
import { Icon, Modal } from "../ui";
import { useDialogKeys } from "./helpers";

/** „Przejrzyj i opublikuj”: błędy blokują publikację, ostrzeżenia nie. */
export function ReviewDialog({ issues, busy, publishes, onClose, onGo, onPublish }: { issues: Issue[]; busy: boolean; publishes: number; onClose: () => void; onGo: (path: string, issue: Issue) => void; onPublish: () => void }) {
  useDialogKeys(onClose);
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  return (
    <Modal
      title="Przejrzyj i opublikuj"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ads-btn" onClick={onClose}>
            Wróć do edycji
          </button>
          <button type="button" className="ads-btn ads-btn--publish" disabled={errors.length > 0 || busy} onClick={onPublish} data-autofocus={errors.length === 0 || undefined}>
            {busy ? "Publikowanie…" : "Opublikuj"}
          </button>
        </>
      }
    >
      {errors.length > 0 ? (
        <p className="ads-review__lead ads-review__lead--error">
          <Icon name="error" /> {errors.length === 1 ? "1 błąd blokuje publikację." : `${errors.length} ${plural(errors.length, "błąd blokuje", "błędy blokują", "błędów blokuje")} publikację.`} Kliknij „Przejdź”, żeby otworzyć pole z błędem.
        </p>
      ) : (
        <p className="ads-review__lead">
          <Icon name="check" /> Kampania jest gotowa do publikacji.
        </p>
      )}
      <ul className="ads-review">
        {[...errors, ...warnings].map((i, n) => (
          <li key={n} className={`ads-review__item ads-review__item--${i.level}`}>
            <Icon name={i.level === "error" ? "error" : "warn"} size={15} />
            <span>{i.message}</span>
            <button type="button" className="ads-link" onClick={() => onGo(i.path, i)}>
              Przejdź
            </button>
          </li>
        ))}
      </ul>
      {publishes > 0 && <p className="ads-muted">To będzie publikacja nr {publishes + 1}. Każda kolejna obniża maksymalne punkty o 10% (najwyżej do 70%).</p>}
      <p className="ads-muted">Po publikacji reklamy przejdą weryfikację, a symulator pokaże wyniki z 7 dni.</p>
    </Modal>
  );
}
