"use client";

import { dailyAmount, estimateAudience, estimateDailyReach } from "@/lib/ads/estimate";
import { num, short } from "@/lib/ads/format";
import type { AdSet, Campaign } from "@/lib/ads/model";
import { scheduleDays } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { InfoTip } from "../ui";

/** Prawy panel zestawu reklam: definicja grupy odbiorców i szacowane dzienne wyniki. */
export function AudienceGauge({ adSet, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const est = estimateAudience(adSet.audience);
  const budget = campaign.campaignBudget ? dailyAmount(campaign.budget, null) / Math.max(1, campaign.adSets.filter((s) => s.on).length) : dailyAmount(adSet.budget, scheduleDays(adSet.start, adSet.end));
  const reach = estimateDailyReach(budget, Math.max(est.users, 1), platform.bench.cpm);
  const angle = -90 + est.breadth * 180;
  return (
    <aside className="ads-side">
      <div className="ads-side__card">
        <h4>
          Definicja grupy odbiorców
          <InfoTip>Szacunek z ustawień lokalizacji, wieku, płci i zainteresowań. Zbyt wąska grupa = drogie wyświetlenia i szybkie wypalenie reklamy.</InfoTip>
        </h4>
        <svg viewBox="0 0 200 110" className="ads-gauge" role="img" aria-label={`Grupa odbiorców: ${est.label}`}>
          <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--ads-line)" strokeWidth="14" />
          <path d="M20 100 A80 80 0 0 1 60 31" fill="none" stroke="var(--ads-yellow)" strokeWidth="14" />
          <path d="M60 31 A80 80 0 0 1 140 31" fill="none" stroke="var(--ads-green)" strokeWidth="14" />
          <path d="M140 31 A80 80 0 0 1 180 100" fill="none" stroke="var(--ads-yellow)" strokeWidth="14" />
          <line x1="100" y1="100" x2={100 + 70 * Math.cos(((angle - 90) * Math.PI) / 180)} y2={100 + 70 * Math.sin(((angle - 90) * Math.PI) / 180)} stroke="var(--ads-ink)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="100" r="5" fill="var(--ads-ink)" />
        </svg>
        <div className="ads-gauge__labels">
          <span>Konkretna</span>
          <strong>{est.label}</strong>
          <span>Szeroka</span>
        </div>
        <p>
          Szacowana wielkość grupy odbiorców: <strong>{est.users > 0 ? `${short(est.low)}–${short(est.high)}` : "—"}</strong>
        </p>
        {adSet.audience.advantagePlus && <p className="ads-muted">Advantage+ może pokazać reklamę także poza sugestiami, jeśli znajdzie tam lepsze wyniki.</p>}
      </div>
      <div className="ads-side__card">
        <h4>
          Szacowane wyniki dzienne
          <InfoTip>Orientacyjnie dla budżetu dziennego {num(budget)} zł przy typowym koszcie wyświetleń. Prawdziwe wyniki zależą też od kreacji i aukcji.</InfoTip>
        </h4>
        <p>
          Zasięg: <strong>{budget > 0 ? `${short(reach.low)}–${short(reach.high)}` : "—"}</strong>
        </p>
        <p className="ads-muted">Szacunki nie gwarantują wyników.</p>
      </div>
    </aside>
  );
}
