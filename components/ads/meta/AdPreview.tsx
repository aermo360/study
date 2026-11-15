"use client";

import { useState } from "react";
import { aspectOfLibrary } from "./helpers";
import type { Ad, Aspect } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import { MediaThumb } from "../creative/CreativeArt";
import { useTx } from "../i18n";

type Where = "feed" | "stories" | "reels";

/** W kanale pion 9:16 jest przycinany do 4:5. */
const FEED_RATIO: Record<Aspect, string> = { "1:1": "1 / 1", "4:5": "4 / 5", "9:16": "4 / 5", "1.91:1": "1.91 / 1", "16:9": "16 / 9" };

/** Podgląd reklamy w ramce telefonu: kanał, relacje, rolki. Pokazuje ucięcie tekstu i pasy przy złych proporcjach. */
export function AdPreview({ ad, platform, page }: { ad: Ad; platform: PlatformDef; page: string }) {
  const t = useTx();
  const [where, setWhere] = useState<Where>("feed");
  const [card, setCard] = useState(0);
  const media = ad.media[Math.min(card, Math.max(ad.media.length - 1, 0))];
  const aspect: Aspect | undefined = media ? (media.kind === "upload" ? media.aspect : aspectOfLibrary(media.id)) : undefined;
  const cta = t(labelOf(platform.ctas, ad.cta));
  const limit = platform.limits.primaryText;
  const text = ad.primaryText.length > limit && where === "feed" ? `${ad.primaryText.slice(0, limit)}…` : ad.primaryText;
  const vertical = where !== "feed";
  const fit = vertical ? (aspect === "9:16" ? "cover" : "letterbox") : aspect === "9:16" ? "crop" : "cover";
  const avatar = page.slice(0, 1).toUpperCase() || "?";

  return (
    <aside className="ads-side">
      <div className="ads-side__card">
        <div className="ads-tabs ads-tabs--small" role="tablist" aria-label={t("Podgląd umiejscowienia")}>
          {(
            [
              ["feed", t("Kanał")],
              ["stories", t("Relacje")],
              ["reels", t("Rolki")],
            ] as const
          ).map(([w, l]) => (
            <button key={w} type="button" role="tab" aria-selected={where === w} className={where === w ? "is-active" : ""} onClick={() => setWhere(w)}>
              {l}
            </button>
          ))}
        </div>
        <div className={`ads-phone ads-phone--${where}`}>
          {!vertical ? (
            <div className="ads-post">
              <div className="ads-post__head">
                <span className="ads-avatar">{avatar}</span>
                <div>
                  <strong>{page || t("Wybierz stronę")}</strong>
                  <small>{t("Sponsorowane")}</small>
                </div>
              </div>
              <p className="ads-post__text">
                {text || <span className="ads-muted">{t("Tekst główny")}</span>}
                {ad.primaryText.length > limit && <span className="ads-muted"> {t("Zobacz więcej")}</span>}
              </p>
              <div className={`ads-post__media ads-fit--${fit}`} style={{ aspectRatio: FEED_RATIO[aspect ?? "4:5"] }}>{media ? <MediaThumb media={media} play className="ads-post__img" /> : <div className="ads-post__empty">{t("Dodaj multimedia")}</div>}</div>
              {ad.format === "carousel" && ad.media.length > 1 && (
                <div className="ads-dots">
                  {ad.media.map((_, i) => (
                    <button key={i} type="button" aria-label={t("Karta {n}", { n: i + 1 })} className={i === card ? "is-on" : ""} onClick={() => setCard(i)} />
                  ))}
                </div>
              )}
              <div className="ads-post__foot">
                <div>
                  <small>{ad.url ? hostOf(ad.url).toUpperCase() : t("WITRYNA")}</small>
                  <strong>{ad.headline || t("Nagłówek")}</strong>
                  {ad.description && <small>{ad.description}</small>}
                </div>
                {ad.cta !== "none" && <span className="ads-post__cta">{cta}</span>}
              </div>
            </div>
          ) : (
            <div className={`ads-story ads-fit--${fit}`}>
              {media ? <MediaThumb media={media} play className="ads-story__img" /> : <div className="ads-post__empty">{t("Dodaj multimedia")}</div>}
              <div className="ads-story__top">
                <span className="ads-avatar">{avatar}</span>
                <strong>{page}</strong>
                <small>{t("Sponsorowane")}</small>
              </div>
              <div className="ads-story__bottom">
                {where === "reels" && <p>{ad.primaryText.slice(0, 80)}{ad.primaryText.length > 80 ? "…" : ""}</p>}
                {ad.cta !== "none" && <span className="ads-post__cta">{cta}</span>}
              </div>
            </div>
          )}
        </div>
        {fit === "letterbox" && <p className="ads-field__msg ads-field__msg--warn">{t("Ta kreacja nie jest pionowa: w relacjach i rolkach pojawią się pasy.")}</p>}
        {fit === "crop" && <p className="ads-muted">{t("Pionowa kreacja w kanale zostanie przycięta do 4:5.")}</p>}
      </div>
    </aside>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
