"use client";

import { useState } from "react";
import { libraryAspect } from "@/lib/ads/creatives/library";
import { liField } from "@/lib/ads/linkedin-audience";
import type { Ad, AdSet, Aspect } from "@/lib/ads/model";
import { LI_INTRO_VISIBLE, LI_NETWORK } from "@/lib/ads/platforms/linkedin";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";
import { domainOf } from "../reddit/labels";

type Tab = "feed" | "form" | "thanks";

/** Przykładowe dane z profilu, którymi formularz LinkedIn wypełnia się sam (ilustracja). */
const SAMPLE: Record<string, string> = {
  first_name: "Anna",
  last_name: "Kowalska",
  email: "anna.kowalska@firma.pl",
  phone: "",
  city: "Wrocław",
  country: "Polska",
  title: "Kierowniczka ds. kadr",
  seniority: "Kierownik",
  function: "Zasoby ludzkie",
  company: "Opolskie Zakłady Mleczarskie",
  company_size: "201–500",
  industry: "Produkcja",
  work_email: "a.kowalska@ozm.pl",
  work_phone: "",
};

/**
 * Podgląd reklamy LinkedIn: post w kanale z etykietą „Promowane” (tekst wstępu ucięty po ok. 150 znakach, obraz,
 * nagłówek i przycisk) oraz, w grupie z formularzem, podgląd formularza i ekranu potwierdzenia.
 */
export function LinkedInPreview({ ad, adSet, platform }: { ad: Ad; adSet: AdSet; platform: PlatformDef }) {
  const t = useTx();
  const [tab, setTab] = useState<Tab>("feed");
  const [more, setMore] = useState(false);
  const [tapped, setTapped] = useState(false);
  const media = ad.media[0];
  const aspect: Aspect | undefined = media ? (media.kind === "upload" ? media.aspect : libraryAspect(media.id)) : undefined;
  const cta = t(labelOf(platform.ctas, ad.cta));
  const page = ad.identity || t("Strona firmy");
  const form = adSet.conversionLocation === "lead_form" ? ad.leadForm : undefined;
  const intro = ad.primaryText.trim() || t("Tekst wstępu reklamy");
  const cut = !more && intro.length > LI_INTRO_VISIBLE;
  const target = ad.url ? `${ad.url}${ad.urlParams ? (ad.url.includes("?") ? "&" : "?") + ad.urlParams : ""}` : "";
  const tabs: [Tab, string][] = [["feed", t("Kanał")], ...(form ? ([["form", t("Formularz")], ["thanks", t("Potwierdzenie")]] as [Tab, string][]) : [])];
  const current = form ? tab : "feed";

  return (
    <aside className="ads-side">
      <div className="rd-card rd-side">
        <div className="rd-tabs rd-tabs--small" role="tablist" aria-label={t("Podgląd reklamy")}>
          {tabs.map(([w, label]) => (
            <button key={w} type="button" role="tab" aria-selected={current === w} className={current === w ? "is-active" : ""} onClick={() => (setTab(w), setTapped(false))}>
              {label}
            </button>
          ))}
        </div>

        {current === "feed" && (
          <article className="li-post">
            <header className="li-post__head">
              <span className="li-post__logo">{page.slice(0, 1).toUpperCase()}</span>
              <span>
                <strong>{page}</strong>
                <small>{t("{n} obserwujących", { n: "4 218" })}</small>
                <small>{t("Promowane")}</small>
              </span>
            </header>
            <p className="li-post__text">
              {cut ? intro.slice(0, LI_INTRO_VISIBLE).trimEnd() : intro}
              {cut && (
                <button type="button" className="li-post__more" onClick={() => setMore(true)}>
                  …{t("więcej")}
                </button>
              )}
            </p>
            {media ? (
              <div className={`li-post__media${aspect === "9:16" ? " is-cropped" : ""}`}>
                <MediaThumb media={media} play className="li-post__img" />
                {ad.format === "carousel" && ad.media.length > 1 && <span className="rd-post__cards">1 / {ad.media.length}</span>}
              </div>
            ) : (
              <div className="rd-post__empty">{ad.format === "video" ? t("Dodaj film") : t("Dodaj obraz")}</div>
            )}
            <div className="li-post__bar">
              <span>
                {ad.format !== "video" && <strong>{ad.headline || t("Nagłówek reklamy")}</strong>}
                <small>{form ? t("Formularz w LinkedIn") : domainOf(ad.url) || t("adres strony")}</small>
              </span>
              <button type="button" className="li-btn li-btn--outline" onClick={() => (form ? setTab("form") : setTapped((x) => !x))}>
                {cta}
              </button>
            </div>
            <div className="li-post__actions" aria-hidden>
              <span>{t("Lubię to")}</span>
              <span>{t("Komentarz")}</span>
              <span>{t("Udostępnij")}</span>
            </div>
          </article>
        )}

        {current === "form" && form && (
          <div className="li-form" aria-label={t("Podgląd formularza")}>
            <header className="li-form__head">
              <span className="li-post__logo">{page.slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{form.headline || t("Nagłówek formularza")}</strong>
                <small>{page}</small>
              </div>
            </header>
            {form.details && <p className="li-form__details">{form.details}</p>}
            <p className="ads-muted">{t("Informacje kontaktowe z profilu LinkedIn. Sprawdź je przed wysłaniem.")}</p>
            {form.fields.map((id) => (
              <label key={id} className="li-form__field">
                <span>{t(liField(id)?.label ?? id)}</span>
                <input readOnly value={SAMPLE[id] ?? ""} placeholder={SAMPLE[id] ? "" : t("do wpisania ręcznie")} />
              </label>
            ))}
            {form.questions.filter((q) => q.trim()).map((q, i) => (
              <label key={i} className="li-form__field">
                <span>{q}</span>
                <input readOnly value="" placeholder={t("do wpisania ręcznie")} />
              </label>
            ))}
            <p className="li-form__privacy">
              {form.privacyUrl ? (
                <>
                  {t("Wysyłając, przekazujesz dane firmie {page}. Polityka prywatności:", { page })} <span className="rd-break">{form.privacyUrl}</span>
                </>
              ) : (
                <span className="ads-field__msg ads-field__msg--error">{t("Brak adresu polityki prywatności: LinkedIn nie przyjmie formularza.")}</span>
              )}
            </p>
            <button type="button" className="li-btn li-btn--primary" onClick={() => setTab("thanks")}>
              {t("Wyślij")}
            </button>
          </div>
        )}

        {current === "thanks" && form && (
          <div className="li-form li-form--thanks">
            <strong>{t("Dziękujemy!")}</strong>
            <p>{form.thankYou || t("Wiadomość z podziękowaniem")}</p>
            {form.thankYouUrl ? (
              <>
                <button type="button" className="li-btn li-btn--primary" onClick={() => setTapped((x) => !x)}>
                  {t("Odwiedź stronę")}
                </button>
                {tapped && <span className="rd-break ads-muted">{form.thankYouUrl}</span>}
              </>
            ) : (
              <p className="ads-muted">{t("Bez linku w potwierdzeniu osoba, która wysłała formularz, nie ma dokąd przejść dalej.")}</p>
            )}
          </div>
        )}

        {tapped && current === "feed" && (
          <p className="rd-note" role="status">
            {target ? (
              <>
                {t("Po kliknięciu „{cta}” odbiorca trafi na:", { cta })} <span className="rd-break">{target}</span>
              </>
            ) : (
              t("Przycisk nie ma jeszcze adresu: uzupełnij „Adres URL strony docelowej” w formularzu reklamy.")
            )}
          </p>
        )}
        {media && aspect === "9:16" && current === "feed" && <p className="ads-field__msg ads-field__msg--warn">{t("Pion 9:16 w kanale LinkedIn wygląda jak przeniesiony z TikToka: jest przycinany, a w B2B budzi mniej zaufania.")}</p>}
        {adSet.placements.selected.includes(LI_NETWORK) && current === "feed" && <p className="ads-muted">{t("Ta reklama pojawi się też w Sieci odbiorców LinkedIn: w aplikacjach i na stronach partnerów, gdzie wygląda inaczej.")}</p>}
      </div>
    </aside>
  );
}
