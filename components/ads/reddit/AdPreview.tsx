"use client";

import { useState } from "react";
import { libraryAspect } from "@/lib/ads/creatives/library";
import type { Ad, AdSet, Aspect } from "@/lib/ads/model";
import { activeRedditPlacements, redditTone } from "@/lib/ads/platforms/reddit";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";
import { domainOf, type T } from "./labels";

type Where = "feed" | "conversation";

function Vote({ dir }: { dir: "up" | "down" }) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden className={`rd-vote rd-vote--${dir}`}>
      <path d={dir === "up" ? "M10 3 L17 11 H13 V17 H7 V11 H3 Z" : "M10 17 L3 9 H7 V3 H13 V9 H17 Z"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function Bubble() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
      <path d="M3 4 H17 V13 H8 L4 16.5 V13 H3 Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/** Przykładowe komentarze pod reklamą: pokazują, jak społeczność reaguje na ton posta (ilustracja, nie dane). */
function sampleComments(t: T, ad: Ad, brand: string): { user: string; text: string; brand?: boolean; score: number }[] {
  const tone = redditTone(ad);
  if (tone.salesy.length || tone.caps) {
    return [
      { user: "u/cichy_lurker", text: t("Kolejna reklama, która krzyczy jak ulotka z marketu. Pass."), score: 214 },
      { user: "u/zgryzliwy_kot", text: t("Ile wykrzykników trzeba, żeby coś kupić? Pytam dla kolegi."), score: 97 },
    ];
  }
  if (tone.authentic) {
    return [
      { user: "u/ciekawski_maker", text: t("Jak wygląda wysyłka i ile się czeka?"), score: 41 },
      { user: brand, text: t("Wysyłamy w 24 h, paczkomaty i kurier. Pytaj śmiało o szczegóły!"), brand: true, score: 38 },
    ];
  }
  return [{ user: "u/neutral_user", text: t("A czym to się różni od tańszych z marketu?"), score: 12 }];
}

/**
 * Podgląd posta reklamowego: w kanale (Feed) i w wątku (Conversation), z etykietą „Promoted”, głosami,
 * paskiem linku i przyciskiem CTA. W wątku widać przykładowe komentarze, które zależą od tonu posta.
 */
export function RedditPreview({ ad, adSet, platform }: { ad: Ad; adSet: AdSet; platform: PlatformDef }) {
  const t = useTx();
  const [where, setWhere] = useState<Where>("feed");
  const [tapped, setTapped] = useState(false);
  const active = activeRedditPlacements(adSet.placements);
  const off = !active.includes(where);
  const media = ad.media[0];
  const aspect: Aspect | undefined = media ? (media.kind === "upload" ? media.aspect : libraryAspect(media.id)) : undefined;
  const cta = labelOf(platform.ctas, ad.cta);
  const profile = ad.identity || "u/profil";
  const target = ad.url ? `${ad.url}${ad.urlParams ? (ad.url.includes("?") ? "&" : "?") + ad.urlParams : ""}` : "";
  const headline = ad.primaryText.slice(0, platform.limits.primaryText) || t("Nagłówek posta (Headline)");
  const comments = ad.allowComments ? sampleComments(t, ad, profile) : [];

  const linkBar = (
    <div className="rd-post__link">
      <span className="rd-post__domain">{domainOf(ad.url) || t("adres strony")}</span>
      <button type="button" className="rd-btn rd-btn--small" onClick={() => setTapped((t) => !t)}>
        {cta}
      </button>
    </div>
  );
  const actions = (
    <div className="rd-post__actions" aria-hidden>
      <span className="rd-post__pill">
        <Vote dir="up" /> Vote <Vote dir="down" />
      </span>
      <span className="rd-post__pill">
        <Bubble /> {ad.allowComments ? comments.length : "Comments off"}
      </span>
      <span className="rd-post__pill">Share</span>
    </div>
  );
  const body = ad.body?.trim();

  return (
    <aside className="ads-side">
      <div className="rd-card rd-side">
        <div className="rd-tabs rd-tabs--small" role="tablist" aria-label={t("Umiejscowienie podglądu")}>
          {(
            [
              ["feed", "Feed"],
              ["conversation", "Conversation"],
            ] as const
          ).map(([w, label]) => (
            <button key={w} type="button" role="tab" aria-selected={where === w} className={`${where === w ? "is-active" : ""}${active.includes(w) ? "" : " is-off"}`} onClick={() => (setWhere(w), setTapped(false))}>
              {label}
            </button>
          ))}
        </div>
        {off && <p className="ads-field__msg ads-field__msg--warn">{t("To umiejscowienie jest wyłączone w grupie reklam: tu reklama się nie wyświetli.")}</p>}

        {where === "feed" ? (
          <article className="rd-post">
            <header className="rd-post__head">
              <span className="rd-post__avatar">{profile.replace(/^u\//, "").slice(0, 1).toUpperCase()}</span>
              <span>
                <strong>{profile}</strong> <span className="rd-post__promoted">· Promoted</span>
              </span>
            </header>
            <h4 className="rd-post__title">{headline}</h4>
            {body && ad.format === "text" && <p className="rd-post__body">{body.slice(0, 280)}{body.length > 280 ? "…" : ""}</p>}
            {media ? (
              <div className={`rd-post__media${aspect === "9:16" ? " is-cropped" : ""}`}>
                <MediaThumb media={media} play className="rd-post__img" />
                {ad.format === "carousel" && ad.media.length > 1 && <span className="rd-post__cards">1 / {ad.media.length}</span>}
              </div>
            ) : ad.format !== "text" ? (
              <div className="rd-post__empty">{ad.format === "video" ? t("Dodaj film") : t("Dodaj obraz")}</div>
            ) : null}
            {ad.format !== "text" && linkBar}
            {ad.format === "text" && ad.url && linkBar}
            {actions}
          </article>
        ) : (
          <div className="rd-thread">
            <div className="rd-thread__op">
              <small className="ads-muted">{t("r/społeczność · post użytkownika")}</small>
              <span className="rd-thread__line" />
              <span className="rd-thread__line rd-thread__line--short" />
            </div>
            <article className="rd-post rd-post--compact">
              <header className="rd-post__head">
                <span className="rd-post__avatar">{profile.replace(/^u\//, "").slice(0, 1).toUpperCase()}</span>
                <span>
                  <strong>{profile}</strong> <span className="rd-post__promoted">· Promoted</span>
                </span>
              </header>
              <div className="rd-post__row">
                <h4 className="rd-post__title">{headline}</h4>
                {media && <MediaThumb media={media} className="rd-post__thumb" />}
              </div>
              {linkBar}
            </article>
            {ad.allowComments ? (
              <ul className="rd-comments" aria-label={t("Przykładowe komentarze pod reklamą")}>
                {comments.map((cm, i) => (
                  <li key={i} className={cm.brand ? "is-brand" : ""}>
                    <strong>{cm.user}</strong> {cm.brand && <span className="rd-op">OP</span>}
                    <p>{cm.text}</p>
                    <small className="ads-muted">
                      <Vote dir="up" /> {cm.score}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ads-muted">{t("Komentarze pod reklamą są wyłączone (Allow comments on Reddit post: off).")}</p>
            )}
            <p className="ads-muted">{t("Komentarze to ilustracja: pokazują, jak społeczność zwykle reaguje na taki ton posta.")}</p>
          </div>
        )}

        {tapped && (
          <p className="rd-note" role="status">
            {adSet.conversionLocation !== "website" ? (
              t("W tej grupie reklam przycisk nie prowadzi na stronę, tylko do formularza na Reddicie.")
            ) : target ? (
              <>
                {t("Po kliknięciu „{cta}” odbiorca trafi na:", { cta })} <span className="rd-break">{target}</span>
              </>
            ) : (
              t("Przycisk nie ma jeszcze adresu: uzupełnij „Destination URL” w formularzu reklamy.")
            )}
          </p>
        )}
        {media && aspect === "9:16" && <p className="ads-field__msg ads-field__msg--warn">{t("Pion 9:16 jest w kanale przycinany do 4:5: to, co na górze i na dole kadru, zniknie.")}</p>}
      </div>
    </aside>
  );
}
