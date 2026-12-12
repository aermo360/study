/**
 * Makieta wariantu: rolka (pion 9:16), post (4:5) albo strona produktu w oknie przeglądarki.
 * Bez logotypów platform; marka „Lumi” jest wymyślona (ta sama co w zadaniach z Menedżera tagów).
 */
import type { Variant } from "@/lib/abtest/model";

export function Mockup({ v, slot, compact = false }: { v: Variant; slot: number; compact?: boolean }) {
  const a = v.art;
  return (
    <figure className={`ab-mock ab-mock--${a.format}${compact ? " ab-mock--compact" : ""}`}>
      <figcaption className="ab-mock__name">
        <i className={`ab-key ab-key--${slot}`} aria-hidden /> {v.name}
      </figcaption>
      <div className="ab-mock__device">
        {a.format === "page" ? (
          <div className="ab-mock__bar" aria-hidden>
            <span />
            <span />
            <span />
            <em>lumi-swiece.pl/las-po-deszczu</em>
          </div>
        ) : (
          <div className="ab-mock__top" aria-hidden>
            <b>lumi.swiece</b>
            <em>Sponsorowane</em>
          </div>
        )}
        <div className={`ab-mock__art ab-art--${a.bg}`}>
          <span className="ab-mock__emoji" aria-hidden>
            {a.emoji}
          </span>
          <span className="ab-mock__text">{a.text}</span>
          {a.format === "reel" && (
            <span className="ab-mock__play" aria-hidden>
              ▶ 0:15
            </span>
          )}
        </div>
        <p className="ab-mock__caption">{a.caption}</p>
        {a.format !== "page" ? <span className="ab-mock__cta">Kup teraz</span> : <span className="ab-mock__cta">Dodaj do koszyka · 69 zł</span>}
      </div>
    </figure>
  );
}
