"use client";

import { useState } from "react";
import type { Ad, GoogleSettings, Rsa } from "@/lib/ads/model";
import { useTx } from "../i18n";
import { Icon } from "../ui";

/**
 * Kombinacja nagłówków i tekstów, jaką Google mógłby złożyć: przypięte zostają na swoich pozycjach,
 * pozostałe są dobierane po kolei (numer kombinacji przesuwa wybór, tak jak „następny podgląd” w panelu).
 */
export function combination(rsa: Rsa, i: number, headlines: number, descriptions: number): { heads: string[]; descs: string[] } {
  const pick = (list: Rsa["headlines"], slots: number) => {
    const filled = list.filter((x) => x.text.trim());
    const free = filled.filter((x) => x.pin === null);
    const n = free.length;
    const rotated = n ? [...free.slice(i % n), ...free.slice(0, i % n)] : [];
    const out: string[] = [];
    let k = 0;
    for (let pos = 1; pos <= slots; pos++) {
      const pinned = filled.filter((x) => x.pin === pos);
      if (pinned.length) out.push(pinned[i % pinned.length].text);
      else if (k < rotated.length) out.push(rotated[k++].text);
    }
    return out;
  };
  return { heads: pick(rsa.headlines, headlines), descs: pick(rsa.descriptions, descriptions) };
}

function displayUrl(url: string, path1: string, path2: string): { host: string; crumbs: string } {
  let host = "twojastrona.pl";
  try {
    if (url) host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    /* zostaje przykład */
  }
  const crumbs = [path1, path2].filter(Boolean).join(" › ");
  return { host, crumbs };
}

/** Podgląd reklamy tekstowej w wynikach wyszukiwania: telefon albo komputer, z przełączaniem kombinacji. */
export function SerpPreview({ ad, settings, business, query }: { ad: Ad | undefined; settings: GoogleSettings | undefined; business: string; query: string }) {
  const t = useTx();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [i, setI] = useState(0);
  const rsa = ad?.rsa;
  const mobile = device === "mobile";
  const c = rsa ? combination(rsa, i, 3, mobile ? 1 : 2) : { heads: [], descs: [] };
  const url = displayUrl(ad?.url ?? "", rsa?.path1 ?? "", rsa?.path2 ?? "");
  const links = (settings?.sitelinks ?? []).filter((s) => s.text.trim());
  const callouts = (settings?.callouts ?? []).filter((s) => s.trim());

  return (
    <aside className="gg-preview" aria-label={t("Podgląd reklamy")}>
      <div className="gg-preview__bar">
        <span>{t("Podgląd")}</span>
        <span className="gg-preview__nav">
          <button type="button" className={`gg-btn gg-btn--small${mobile ? " gg-chip--blue" : ""}`} onClick={() => setDevice("mobile")} aria-pressed={mobile}>
            {t("Telefon")}
          </button>
          <button type="button" className={`gg-btn gg-btn--small${!mobile ? " gg-chip--blue" : ""}`} onClick={() => setDevice("desktop")} aria-pressed={!mobile}>
            {t("Komputer")}
          </button>
        </span>
      </div>
      <div className={`gg-serp${mobile ? " gg-serp--mobile" : ""}`}>
        <div className="gg-serp__q">
          <Icon name="search" size={15} /> {query}
        </div>
        {c.heads.length === 0 ? (
          <p className="gg-serp__empty">{t("Dodaj nagłówki i teksty reklamy, żeby zobaczyć podgląd.")}</p>
        ) : (
          <>
            <div className="gg-serp__sponsored">Sponsorowane</div>
            <div className="gg-serp__site">
              <span className="gg-serp__fav">{business.slice(0, 1)}</span>
              <span>
                <span className="gg-serp__name">{business}</span>
                <span className="gg-serp__url">
                  {url.host}
                  {url.crumbs ? ` › ${url.crumbs}` : ""}
                </span>
              </span>
            </div>
            <div className="gg-serp__title">{c.heads.join(" | ")}</div>
            <div className="gg-serp__desc">{c.descs.join(" ")}</div>
            {callouts.length > 0 && <div className="gg-serp__callouts">{callouts.slice(0, mobile ? 2 : 4).join(" · ")}</div>}
            {links.length >= 2 &&
              (mobile ? (
                <div className="gg-serp__chips">
                  {links.slice(0, 4).map((s, k) => (
                    <span key={k}>{s.text}</span>
                  ))}
                </div>
              ) : (
                <div className="gg-serp__links">
                  {links.slice(0, 4).map((s, k) => (
                    <span key={k}>
                      {s.text}
                      {s.line1 && <small>{s.line1}</small>}
                    </span>
                  ))}
                </div>
              ))}
            {mobile && settings?.phone && (
              <div className="gg-serp__call">
                <Icon name="phone" size={15} /> Zadzwoń: {settings.phone}
              </div>
            )}
          </>
        )}
      </div>
      {rsa && c.heads.length > 0 && (
        <div className="gg-preview__bar">
          <span className="gg-help">{t("Kombinacja {n}. Google składa reklamę z Twoich nagłówków i tekstów.", { n: i + 1 })}</span>
          <span className="gg-preview__nav">
            <button type="button" className="ads-iconbtn" aria-label={t("Poprzednia kombinacja")} disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))}>
              <Icon name="back" size={16} />
            </button>
            <button type="button" className="ads-iconbtn" aria-label={t("Następna kombinacja")} onClick={() => setI((x) => x + 1)}>
              <Icon name="chevron" size={16} />
            </button>
          </span>
        </div>
      )}
    </aside>
  );
}
