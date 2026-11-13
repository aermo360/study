"use client";

import { dailyAmount, estimateAudience, estimateDailyReach } from "@/lib/ads/estimate";
import { deviceShare } from "@/lib/ads/factors";
import { short } from "@/lib/ads/format";
import { geoOf, interestOf } from "@/lib/ads/geo";
import type { AdSet, Campaign } from "@/lib/ads/model";
import { scheduleDays } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { InfoTip } from "../ui";

/** Prawy panel grupy reklam: szacowana wielkość grupy odbiorców, zasięg dzienny i podsumowanie targetowania. */
export function AudiencePanel({ adSet: s, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const a = s.audience;
  const est = estimateAudience(a);
  const users = Math.round(est.users * (a.advantagePlus ? 1 : deviceShare(s.devices)));
  const budget = campaign.campaignBudget ? dailyAmount(campaign.budget, null) / Math.max(1, campaign.adSets.filter((x) => x.on).length) : dailyAmount(s.budget, scheduleDays(s.start, s.end));
  const reach = estimateDailyReach(budget, Math.max(users, 1), platform.bench.cpm);
  const level = users < 200_000 ? "Wąska" : users < 3_000_000 ? "Odpowiednia" : "Szeroka";
  const pos = Math.max(4, Math.min(96, ((Math.log10(Math.max(users, 1)) - 4) / 3.5) * 100));
  const age = `${a.ageMin}–${a.ageMax >= 65 ? "55+" : a.ageMax}`;
  return (
    <aside className="ads-side">
      <div className="tt-side">
        <h4>
          Szacowana wielkość grupy odbiorców
          <InfoTip>Szacunek z lokalizacji, wieku, płci, zainteresowań i systemu operacyjnego. Zbyt wąska grupa = drogie wyświetlenia i szybkie zmęczenie kreacji.</InfoTip>
        </h4>
        <p className="tt-big">{users > 0 ? `${short(Math.round(users * 0.85))}–${short(Math.round(users * 1.15))}` : "—"}</p>
        <div className="tt-meter" aria-label={`Grupa: ${level}`}>
          <span style={{ left: `${pos}%` }} />
        </div>
        <div className="ads-gauge__labels">
          <span>Wąska</span>
          <strong>{level}</strong>
          <span>Szeroka</span>
        </div>
        {a.advantagePlus && <p className="ads-muted">Automatyczne targetowanie: system może dotrzeć szerzej niż te ustawienia.</p>}
      </div>
      <div className="tt-side">
        <h4>Szacowany zasięg dzienny</h4>
        <p>
          <strong>{budget > 0 ? `${short(reach.low)}–${short(reach.high)}` : "—"}</strong> <span className="ads-muted">przy budżecie {Math.round(budget)} PLN dziennie</span>
        </p>
        <p className="ads-muted">Szacunki nie gwarantują wyników.</p>
      </div>
      <div className="tt-side">
        <h4>Podsumowanie targetowania</h4>
        <dl className="tt-summary">
          <dt>Lokalizacja</dt>
          <dd>{a.locations.map((l) => geoOf(l.id)?.label ?? l.id).join(", ") || "—"}</dd>
          <dt>Wiek</dt>
          <dd>{age}</dd>
          <dt>Płeć</dt>
          <dd>{a.gender === "all" ? "Wszyscy" : a.gender === "male" ? "Mężczyźni" : "Kobiety"}</dd>
          {!a.advantagePlus && (
            <>
              <dt>Zainteresowania i zachowania</dt>
              <dd>{a.interests.map((i) => interestOf(i)?.label ?? i).join(", ") || "Brak"}</dd>
              <dt>System operacyjny</dt>
              <dd>{s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : "Wszystkie"}</dd>
            </>
          )}
          <dt>Umiejscowienia</dt>
          <dd>{s.placements.advantage ? "Automatyczne" : s.placements.selected.map((p) => platform.placements.find((x) => x.id === p)?.label ?? p).join(", ") || "—"}</dd>
        </dl>
      </div>
    </aside>
  );
}
