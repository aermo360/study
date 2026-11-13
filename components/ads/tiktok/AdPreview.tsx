"use client";

import { useState } from "react";
import { libraryAspect } from "@/lib/ads/creatives/library";
import type { Ad, Aspect } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import { MediaThumb } from "../creative/CreativeArt";

type Where = "tiktok" | "global_app_bundle" | "pangle";

const WHERE: [Where, string, string][] = [
  ["tiktok", "T", "TikTok"],
  ["global_app_bundle", "G", "Global App Bundle"],
  ["pangle", "P", "Pangle"],
];

/**
 * Podgląd in-feed w ramce telefonu: pełny ekran 9:16 z paskiem akcji po prawej, nazwą konta, tekstem,
 * etykietą „Sponsorowane” i przyciskiem CTA. Kreacja inna niż 9:16 dostaje czarne pasy (tak widzi to użytkownik).
 */
export function TikTokPreview({ ad, platform }: { ad: Ad; platform: PlatformDef }) {
  const [where, setWhere] = useState<Where>("tiktok");
  const media = ad.media[0];
  const aspect: Aspect | undefined = media ? (media.kind === "upload" ? media.aspect : libraryAspect(media.id)) : undefined;
  const vertical = aspect === "9:16";
  const cta = labelOf(platform.ctas, ad.cta);
  const name = ad.identity || "Nazwa wyświetlana";
  const text = ad.primaryText.slice(0, platform.limits.primaryText);

  return (
    <aside className="ads-side">
      <div className="tt-side">
        <div className="tt-preview__where" role="tablist" aria-label="Umiejscowienie podglądu">
          {WHERE.map(([w, letter, label]) => (
            <button key={w} type="button" role="tab" aria-selected={where === w} title={label} className={where === w ? "is-active" : ""} onClick={() => setWhere(w)}>
              <span className={`tt-tile tt-tile--${w}`}>{letter}</span>
            </button>
          ))}
        </div>
        <div className="ads-row ads-row--between">
          <strong>Podgląd</strong>
          <span className="tt-select tt-select--static">{where === "tiktok" ? "W kanale" : "W aplikacji partnerskiej"}</span>
        </div>
        {where === "tiktok" ? (
          <div className="tt-phone">
            <div className={`tt-phone__screen${vertical ? "" : " is-letterbox"}`}>
              {media ? <MediaThumb media={media} play className="tt-phone__media" /> : <div className="tt-phone__empty">Dodaj wideo</div>}
              <div className="tt-phone__top">
                <span>Obserwowani</span>
                <strong>Dla Ciebie</strong>
              </div>
              <div className="tt-phone__rail" aria-hidden>
                <span className="tt-phone__avatar">{name.replace("@", "").slice(0, 1).toUpperCase()}</span>
                <span className="tt-phone__act">
                  <svg viewBox="0 0 24 24" width="26" height="26">
                    <path d="M12 21s-7-4.5-9.5-9A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z" fill="#fff" />
                  </svg>
                  {ad.spark ? "71,1 tys." : "12,4 tys."}
                </span>
                <span className="tt-phone__act">
                  <svg viewBox="0 0 24 24" width="26" height="26">
                    <path d="M4 5h16v11H9l-5 4z" fill="#fff" />
                  </svg>
                  {ad.spark ? "1281" : "214"}
                </span>
                <span className="tt-phone__act">
                  <svg viewBox="0 0 24 24" width="26" height="26">
                    <path d="M13 5l8 7-8 7v-4C7 15 4 17 3 20c0-6 3-10 10-11z" fill="#fff" />
                  </svg>
                  {ad.spark ? "232" : "41"}
                </span>
                <span className="tt-phone__disc" />
              </div>
              <div className="tt-phone__bottom">
                <strong>{name}</strong>
                {text && <p>{text}</p>}
                <span className="tt-phone__sponsored">Sponsorowane</span>
                <span className="tt-phone__music">♫ {ad.spark ? "Dźwięk oryginalny" : "Promowana muzyka"}</span>
                <span className="tt-phone__cta">
                  {cta} <span aria-hidden>›</span>
                </span>
              </div>
            </div>
            <nav className="tt-phone__nav" aria-hidden>
              <span>Główna</span>
              <span>Odkrywaj</span>
              <span className="tt-phone__plus">+</span>
              <span>Skrzynka</span>
              <span>Profil</span>
            </nav>
          </div>
        ) : (
          <div className="tt-phone tt-phone--app">
            <div className="tt-phone__app">
              <div className="tt-phone__appbar">Aplikacja partnerska</div>
              <div className="tt-phone__interstitial">
                {media ? <MediaThumb media={media} play className="tt-phone__media" /> : <div className="tt-phone__empty">Dodaj wideo</div>}
              </div>
              <div className="tt-phone__appfoot">
                <strong>{name}</strong>
                <span className="tt-phone__cta tt-phone__cta--solid">{cta}</span>
              </div>
            </div>
          </div>
        )}
        {media && !vertical && <p className="ads-field__msg ads-field__msg--warn">Ta kreacja nie jest pionowa (9:16): w kanale TikToka pojawią się czarne pasy, a widz od razu widzi reklamę.</p>}
        {ad.spark && <p className="ads-muted">Spark Ads: polubienia i komentarze z posta zostają przy reklamie.</p>}
      </div>
    </aside>
  );
}
