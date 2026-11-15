"use client";

import { adSetDailyBudget, estimateAudience, estimateDailyReach } from "@/lib/ads/estimate";
import { num } from "@/lib/ads/format";
import type { AdSet, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { InfoTip, useShort } from "../ui";

/** Prawy panel zestawu reklam: definicja grupy odbiorców i szacowane dzienne wyniki. */
export function AudienceGauge({ adSet, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const t = useTx();
  const short = useShort();
  const est = estimateAudience(adSet.audience);
  const budget = adSetDailyBudget(campaign, adSet);
  const reach = estimateDailyReach(budget, Math.max(est.users, 1), platform.bench.cpm);
  const angle = -90 + est.breadth * 180;
  return (
    <aside className="ads-side">
      <div className="ads-side__card">
        <h4>
          {t("Definicja grupy odbiorców")}
          <InfoTip>{t("Szacunek z ustawień lokalizacji, wieku, płci i zainteresowań. Zbyt wąska grupa = drogie wyświetlenia i szybkie wypalenie reklamy.")}</InfoTip>
        </h4>
        <svg viewBox="0 0 200 110" className="ads-gauge" role="img" aria-label={t("Grupa odbiorców: {label}", { label: t(est.label) })}>
          <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--ads-line)" strokeWidth="14" />
          <path d="M20 100 A80 80 0 0 1 60 31" fill="none" stroke="var(--ads-yellow)" strokeWidth="14" />
          <path d="M60 31 A80 80 0 0 1 140 31" fill="none" stroke="var(--ads-green)" strokeWidth="14" />
          <path d="M140 31 A80 80 0 0 1 180 100" fill="none" stroke="var(--ads-yellow)" strokeWidth="14" />
          <line x1="100" y1="100" x2={100 + 70 * Math.cos(((angle - 90) * Math.PI) / 180)} y2={100 + 70 * Math.sin(((angle - 90) * Math.PI) / 180)} stroke="var(--ads-ink)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="100" r="5" fill="var(--ads-ink)" />
        </svg>
        <div className="ads-gauge__labels">
          <span>{t("Konkretna")}</span>
          <strong>{t(est.label)}</strong>
          <span>{t("Szeroka")}</span>
        </div>
        <p>
          {t("Szacowana wielkość grupy odbiorców:")} <strong>{est.users > 0 ? `${short(est.low)}–${short(est.high)}` : "—"}</strong>
        </p>
        {adSet.audience.advantagePlus && <p className="ads-muted">{t("Advantage+ może pokazać reklamę także poza sugestiami, jeśli znajdzie tam lepsze wyniki.")}</p>}
      </div>
      <div className="ads-side__card">
        <h4>
          {t("Szacowane wyniki dzienne")}
          <InfoTip>{t("Orientacyjnie dla budżetu dziennego {amount} zł przy typowym koszcie wyświetleń. Prawdziwe wyniki zależą też od kreacji i aukcji.", { amount: num(budget) })}</InfoTip>
        </h4>
        <p>
          {t("Zasięg:")} <strong>{budget > 0 ? `${short(reach.low)}–${short(reach.high)}` : "—"}</strong>
        </p>
        <p className="ads-muted">{t("Szacunki nie gwarantują wyników.")}</p>
      </div>
    </aside>
  );
}
