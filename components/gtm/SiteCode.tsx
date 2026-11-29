"use client";

import { installStatus } from "@/lib/gtm/engine";
import type { GtmDoc } from "@/lib/gtm/model";
import { useGt } from "./i18n";

/**
 * „Kod strony”: edytor szablonu sklepu (jak edytor motywu w CMS-ie), do którego uczeń wkleja kod kontenera
 * z Administracja → Zainstaluj Menedżera tagów. Bez kodu w sekcji head kontener nie działa w podglądzie ani w ocenie.
 */
export function SiteCodeView({ doc, onChange, onAdmin, onPreview }: { doc: GtmDoc; onChange: (html: string) => void; onAdmin: () => void; onPreview: () => void }) {
  const t = useGt();
  const html = doc.site?.html ?? "";
  const st = installStatus(html, doc.container.publicId);
  return (
    <>
      <h1>{t("Kod strony")}</h1>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h3>{t("Edytor motywu sklepu · szablon.html")}</h3>
          <button type="button" className="gtm-btn" onClick={onAdmin}>
            {t("Kod instalacyjny kontenera")}
          </button>
        </div>
        <div className="gtm-card__body">
          <ol className="gtm-step__detail" style={{ marginTop: 0 }}>
            <li>{t("Otwórz Administracja → Zainstaluj Menedżera tagów i skopiuj pierwszy kod (script).")}</li>
            <li>{t("Wklej go jak najwyżej w sekcji head, w miejsce komentarza.")}</li>
            <li>{t("Drugi kod (noscript) wklej zaraz po otwarciu body.")}</li>
            <li>{t("Kliknij Podgląd: Tag Assistant powinien połączyć się z kontenerem.")}</li>
          </ol>
          <textarea
            className="gtm-textarea gtm-sitecode"
            value={html}
            spellCheck={false}
            aria-label={t("Szablon strony")}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="gtm-sitecode__status">
            <span className={st.head ? "gtm-ok" : "gtm-no"}>
              {st.head ? "✓" : "✗"} {t("Kod kontenera w sekcji head")}
            </span>
            <span className={st.body ? "gtm-ok" : "gtm-muted"}>
              {st.body ? "✓" : "○"} {t("Kod noscript po otwarciu body")}
            </span>
            <button type="button" className="gtm-btn gtm-btn--small" onClick={onPreview}>
              {t("Sprawdź w podglądzie")}
            </button>
          </div>
          <p className="gtm-small gtm-muted">
            {t("W prawdziwym sklepie kod wkleja programista albo wtyczka (WooCommerce, Shoper, Shopify). Kod musi być na każdej stronie, dlatego trafia do wspólnego szablonu.")}
          </p>
        </div>
      </section>
    </>
  );
}
