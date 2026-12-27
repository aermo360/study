"use client";

import type { Issue } from "@/lib/ads/model";
import { useFmt, useTx } from "../i18n";
import { Icon, Modal } from "../ui";
import { useDialogKeys } from "./helpers";

/** „Przejrzyj i opublikuj”: błędy blokują publikację, ostrzeżenia nie. */
export function ReviewDialog({ issues, busy, publishes, best, onClose, onGo, onPublish }: { issues: Issue[]; busy: boolean; publishes: number; best?: boolean; onClose: () => void; onGo: (path: string, issue: Issue) => void; onPublish: () => void }) {
  const t = useTx();
  const fmt = useFmt();
  useDialogKeys(onClose);
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  return (
    <Modal
      title={t("Przejrzyj i opublikuj")}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ads-btn" onClick={onClose}>
            {t("Wróć do edycji")}
          </button>
          <button type="button" className="ads-btn ads-btn--publish" disabled={errors.length > 0 || busy} onClick={onPublish} data-autofocus={errors.length === 0 || undefined}>
            {busy ? t("Publikowanie…") : t("Opublikuj")}
          </button>
        </>
      }
    >
      {errors.length > 0 ? (
        <p className="ads-review__lead ads-review__lead--error">
          <Icon name="error" /> {fmt.plural(errors.length, "{n} błąd blokuje publikację.", "{n} błędy blokują publikację.", "{n} błędów blokuje publikację.")} {t("Kliknij „Przejdź”, żeby otworzyć pole z błędem.")}
        </p>
      ) : (
        <p className="ads-review__lead">
          <Icon name="check" /> {t("Kampania jest gotowa do publikacji.")}
        </p>
      )}
      <ul className="ads-review">
        {[...errors, ...warnings].map((i, n) => (
          <li key={n} className={`ads-review__item ads-review__item--${i.level}`}>
            <Icon name={i.level === "error" ? "error" : "warn"} size={15} />
            <span>{i.message}</span>
            <button type="button" className="ads-link" onClick={() => onGo(i.path, i)}>
              {t("Przejdź")}
            </button>
          </li>
        ))}
      </ul>
      {publishes > 0 && <p className="ads-muted">{t("To będzie publikacja nr {n}. Każda kolejna obniża maksymalne punkty o 10% (najwyżej do 70%).", { n: publishes + 1 })} {best && t("Liczy się Twój najlepszy wynik: słabsza publikacja nie odbiera punktów.")}</p>}
      <p className="ads-muted">{t("Po publikacji reklamy przejdą weryfikację, a symulator pokaże wyniki z 7 dni.")}</p>
    </Modal>
  );
}
