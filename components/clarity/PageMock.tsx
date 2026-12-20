"use client";

/**
 * Uproszczona makieta strony sklepu Lumi w ramce telefonu albo okna przeglądarki, z nakładką:
 * mapa kliknięć (plamy wg liczby kliknięć w wybranym filtrze), mapa przewijania (kolor wg odsetka osób i linia zgięcia) albo nic.
 * Elementy z listy podejrzanych można dotknąć, żeby wskazać je w diagnozie.
 */
import { blockTops, type Block, type ClickFilter, type Device, type Hotspot, type ScrollMap } from "@/lib/clarity/model";

type Overlay = { mode: "clicks"; hotspots: Hotspot[]; filter: ClickFilter } | { mode: "scroll"; scroll: ScrollMap } | { mode: "plain" };

type Props = {
  url: string;
  device: Device;
  blocks: Block[];
  overlay: Overlay;
  /** Id elementów, które można wskazać (diagnoza); brak = makieta tylko do oglądania. */
  selectable?: Set<string>;
  selected?: string | null;
  onSelect?: (id: string) => void;
};

/** Kolor mapy cieplnej: 0 = niebieski (mało), 1 = czerwony (dużo). */
export function heat(t: number, alpha = 1): string {
  const x = Math.max(0, Math.min(1, t));
  return `hsl(${Math.round(240 - 240 * x)} 92% 50% / ${alpha})`;
}

function BlockBody({ b }: { b: Block }) {
  switch (b.kind) {
    case "nav":
      return (
        <div className="cl-b-nav">
          <b>{b.text}</b>
          <span aria-hidden>🔍 🛒 ☰</span>
        </div>
      );
    case "steps":
      return (
        <div className="cl-b-steps">
          {(b.items ?? []).map((s, i) => (
            <span key={s} className={i === 1 ? "is-on" : ""}>
              {i + 1}. {s}
            </span>
          ))}
        </div>
      );
    case "image":
      return (
        <div className="cl-b-image">
          <span className="cl-b-image__emoji" aria-hidden>
            {b.text}
          </span>
          <span className="cl-b-image__cap">{b.sub}</span>
        </div>
      );
    case "thumbs":
      return (
        <div className="cl-b-thumbs">
          {(b.items ?? []).map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>
      );
    case "title":
      return (
        <div className="cl-b-title">
          <strong>{b.text}</strong>
          {b.sub && <small>{b.sub}</small>}
        </div>
      );
    case "price":
      return (
        <div className="cl-b-price">
          <strong>{b.text}</strong>
          {b.sub && <small>{b.sub}</small>}
        </div>
      );
    case "button":
      return (
        <div className="cl-b-button">
          <span>{b.text}</span>
        </div>
      );
    case "text":
      return (
        <div className="cl-b-text">
          <strong>{b.text}</strong>
          <p>{b.sub}</p>
          <i />
          <i />
          <i className="is-short" />
        </div>
      );
    case "fields":
      return (
        <div className="cl-b-fields">
          {(b.items ?? []).map((f) => (
            <label key={f}>
              <span>{f}</span>
              <i />
            </label>
          ))}
        </div>
      );
    case "choices":
      return (
        <div className="cl-b-choices">
          <strong>{b.text}</strong>
          {(b.items ?? []).map((c, i) => (
            <span key={c} className={i === 0 ? "is-on" : ""}>
              {c}
            </span>
          ))}
        </div>
      );
    case "alert":
      return (
        <div className="cl-b-alert">
          <strong>⚠ {b.text}</strong>
          {b.sub && <small>{b.sub}</small>}
        </div>
      );
    case "hero":
      return (
        <div className="cl-b-hero">
          <strong>{b.text}</strong>
          {b.sub && <small>{b.sub}</small>}
          {b.items?.[0] && <span className="cl-b-hero__btn">{b.items[0]}</span>}
        </div>
      );
    case "tiles":
      return (
        <div className="cl-b-tiles">
          {(b.items ?? []).map((t, i) => {
            const [emoji, ...rest] = t.split(" ");
            return (
              <span key={i} className="cl-b-tile">
                <em aria-hidden>{emoji}</em>
                {rest.length > 0 && <small>{rest.join(" ")}</small>}
              </span>
            );
          })}
        </div>
      );
    case "newsletter":
      return (
        <div className="cl-b-news">
          <strong>{b.text}</strong>
          <span className="cl-b-news__row">
            <i>{b.items?.[0]}</i>
            <b>{b.items?.[1]}</b>
          </span>
        </div>
      );
    case "reviews":
      return (
        <div className="cl-b-reviews">
          <strong>{b.text}</strong>
          <small>{b.sub}</small>
        </div>
      );
    case "footer":
      return (
        <div className="cl-b-footer">
          {(b.items ?? []).map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      );
  }
}

export function PageMock({ url, device, blocks, overlay, selectable, selected, onSelect }: Props) {
  const max = overlay.mode === "clicks" ? Math.max(1, ...overlay.hotspots.map((h) => h[overlay.filter])) : 1;
  const { tops, total } = blockTops(blocks, device);

  return (
    <div className={`cl-device cl-device--${device}`}>
      <div className="cl-device__bar" aria-hidden>
        <span />
        <span />
        <span />
        <em>{url}</em>
      </div>
      <div className={`cl-page cl-page--${overlay.mode}`} style={{ height: total }}>
        {blocks.map((b, i) => {
          const pickable = Boolean(onSelect && selectable?.has(b.id));
          const reach = overlay.mode === "scroll" ? (overlay.scroll.reach[b.id] ?? 0) : null;
          const content = (
            <>
              <div className="cl-block__body">
                <BlockBody b={b} />
              </div>
              {reach !== null && (
                <span className="cl-scrollfill" style={{ background: heat(reach / 100, 0.42) }}>
                  <b>{reach}%</b>
                </span>
              )}
              {selected === b.id && <span className="cl-block__pick">Twój wybór</span>}
            </>
          );
          const cls = `cl-block cl-block--${b.kind}${pickable ? " is-pickable" : ""}${selected === b.id ? " is-picked" : ""}`;
          return pickable ? (
            <button key={b.id} type="button" className={cls} style={{ top: tops[i], height: b.h[device] }} onClick={() => onSelect!(b.id)} aria-pressed={selected === b.id} aria-label={`Wskaż: ${b.label}`}>
              {content}
            </button>
          ) : (
            <div key={b.id} className={cls} style={{ top: tops[i], height: b.h[device] }}>
              {content}
            </div>
          );
        })}
        {overlay.mode === "clicks" &&
          overlay.hotspots.map((h, k) => {
            const i = blocks.findIndex((b) => b.id === h.el);
            const v = h[overlay.filter];
            if (i < 0 || v <= 0) return null;
            const t = v / max;
            const size = Math.round(36 + 110 * Math.sqrt(t));
            return (
              <span
                key={k}
                className="cl-heat"
                style={{
                  left: `${h.x}%`,
                  top: tops[i] + (blocks[i].h[device] * h.y) / 100,
                  width: size,
                  height: size,
                  background: `radial-gradient(circle, ${heat(t, 0.95)} 0%, ${heat(t * 0.6, 0.6)} 38%, ${heat(t * 0.25, 0)} 70%)`,
                }}
                aria-hidden
              />
            );
          })}
        {overlay.mode === "scroll" && (
          <div className="cl-fold" style={{ top: Math.min(total - 2, overlay.scroll.fold) }}>
            <span>Średnia linia zgięcia (koniec pierwszego ekranu)</span>
          </div>
        )}
      </div>
    </div>
  );
}
