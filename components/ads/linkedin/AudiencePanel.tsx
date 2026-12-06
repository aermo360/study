"use client";

import { adSetDailyBudget, estimateDailyReach } from "@/lib/ads/estimate";
import { short } from "@/lib/ads/format";
import { geoOf } from "@/lib/ads/geo";
import { EMPTY_LI, LI_MIN_AUDIENCE, liFunction, liIndustry, liSeniority, liSize, liTitle, linkedinAudience } from "@/lib/ads/linkedin-audience";
import type { AdSet, Campaign } from "@/lib/ads/model";
import { LI_NETWORK } from "@/lib/ads/platforms/linkedin";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { InfoTip } from "../ui";

/** Prawy panel grupy reklam: „Prognozowane wyniki” (wielkość grupy odbiorców, dzienny zasięg) i podsumowanie kierowania. */
export function LinkedInAudiencePanel({ adSet: s, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const t = useTx();
  const a = s.audience;
  const li = s.linkedin ?? EMPTY_LI;
  const users = linkedinAudience(s);
  const budget = adSetDailyBudget(campaign, s);
  const reach = estimateDailyReach(budget, Math.max(users, 1), platform.bench.cpm);
  const level = users < 20_000 ? "Wąska" : users < 400_000 ? "Dobra" : "Szeroka";
  const pos = Math.max(4, Math.min(96, ((Math.log10(Math.max(users, 1)) - 2.5) / 4) * 100));
  const names = (ids: string[], of: (id: string) => { label: string } | undefined) => ids.map((id) => t(of(id)?.label ?? id)).join(", ") || t("Wszystkie");
  const cpc = platform.bench.cpm / 1000 / platform.bench.ctr;
  return (
    <aside className="ads-side">
      <div className="rd-card rd-side">
        <h4>
          {t("Prognozowana grupa odbiorców")}
          <InfoTip>{t("Szacunek: członkowie LinkedIn w wybranych lokalizacjach i języku profilu, zawężeni przez atrybuty. Najmniejsza grupa, jaką przyjmie LinkedIn, to 300 członków; przy reklamach w kanale zwykle celuje się w 50 tys. lub więcej.")}</InfoTip>
        </h4>
        <p className="rd-big">{users > 0 ? short(users) : "—"}</p>
        <div className="rd-meter" aria-label={t("Grupa: {level}", { level: t(level) })}>
          <span style={{ left: `${pos}%` }} />
        </div>
        <div className="ads-gauge__labels">
          <span>{t("Wąska")}</span>
          <strong>{t(level)}</strong>
          <span>{t("Szeroka")}</span>
        </div>
        {users > 0 && users < LI_MIN_AUDIENCE && <p className="ads-field__msg ads-field__msg--error">{t("Grupa odbiorców jest zbyt wąska. Minimum to {min} członków.", { min: LI_MIN_AUDIENCE })}</p>}
        {a.advantagePlus && <p className="ads-muted">{t("Rozszerzenie grupy odbiorców jest włączone: LinkedIn pokaże reklamę także osobom spoza wybranych atrybutów.")}</p>}
      </div>
      <div className="rd-card rd-side">
        <h4>
          {t("Prognozowane wyniki")}
          <InfoTip>{t("Ile różnych osób może dziennie zobaczyć reklamę przy tym budżecie i typowym koszcie tysiąca wyświetleń na LinkedIn (ok. {cpm} zł).", { cpm: Math.round(platform.bench.cpm) })}</InfoTip>
        </h4>
        <p>
          <strong>{budget > 0 ? `${short(reach.low)}–${short(reach.high)}` : "—"}</strong> <span className="ads-muted">{t("osób przy budżecie {budget} zł dziennie", { budget: Math.round(budget) })}</span>
        </p>
        <p className="ads-muted">{t("Typowe kliknięcie kosztuje tu ok. {cpc} zł: kilka razy więcej niż na Facebooku.", { cpc: Math.round(cpc) })}</p>
        <p className="ads-muted">{t("Szacunki nie gwarantują wyników.")}</p>
      </div>
      <div className="rd-card rd-side">
        <h4>{t("Podsumowanie grupy odbiorców")}</h4>
        <dl className="rd-summary">
          <dt>{t("Lokalizacja")}</dt>
          <dd>{a.locations.map((l) => t(geoOf(l.id)?.label ?? l.id)).join(", ") || "—"}</dd>
          <dt>{t("Język profilu")}</dt>
          <dd>{li.language === "en" ? t("angielski") : t("polski")}</dd>
          <dt>{t("Funkcja stanowiska pracy")}</dt>
          <dd>{names(li.functions, liFunction)}</dd>
          {li.titles.length > 0 && (
            <>
              <dt>{t("Stanowisko")}</dt>
              <dd>{names(li.titles, liTitle)}</dd>
            </>
          )}
          <dt>{t("Poziom w hierarchii")}</dt>
          <dd>{names(li.seniorities, liSeniority)}</dd>
          <dt>{t("Rozmiar firmy")}</dt>
          <dd>{names(li.sizes, liSize)}</dd>
          <dt>{t("Branża firmy")}</dt>
          <dd>{names(li.industries, liIndustry)}</dd>
          <dt>{t("Umiejscowienia")}</dt>
          <dd>{s.placements.selected.includes(LI_NETWORK) ? t("LinkedIn i Sieć odbiorców LinkedIn") : "LinkedIn"}</dd>
        </dl>
      </div>
    </aside>
  );
}
