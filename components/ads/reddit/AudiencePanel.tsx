"use client";

import { communityOf, communityUsersIn, redditAudience } from "@/lib/ads/communities";
import { adSetDailyBudget, estimateDailyReach } from "@/lib/ads/estimate";
import { short } from "@/lib/ads/format";
import { geoOf, interestOf } from "@/lib/ads/geo";
import type { AdSet, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { InfoTip } from "../ui";

/** Prawy panel grupy reklam: „Audience size”, szacowane wyświetlenia dzienne i podsumowanie targetowania. */
export function RedditAudiencePanel({ adSet: s, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const t = useTx();
  const a = s.audience;
  const users = redditAudience(s);
  const budget = adSetDailyBudget(campaign, s);
  const reach = estimateDailyReach(budget, Math.max(users, 1), platform.bench.cpm);
  const level = users < 15_000 ? "Narrow" : users < 1_000_000 ? "Balanced" : "Broad";
  const pos = Math.max(4, Math.min(96, ((Math.log10(Math.max(users, 1)) - 3.5) / 3.5) * 100));
  const communities = s.communities ?? [];
  return (
    <aside className="ads-side">
      <div className="rd-card rd-side">
        <h4>
          Audience size
          <InfoTip>{t("Szacunek: użytkownicy Reddita w lokalizacji, zawężeni do wybranych społeczności, zainteresowań i słów kluczowych (te łączą się przez LUB, każde poszerza grupę). Zbyt wąska grupa = drogie wyświetlenia i szybkie zmęczenie reklamy.")}</InfoTip>
        </h4>
        <p className="rd-big">{users > 0 ? `${short(Math.round(users * 0.85))}–${short(Math.round(users * 1.15))}` : "—"}</p>
        <div className="rd-meter" aria-label={t("Grupa: {level}", { level })}>
          <span style={{ left: `${pos}%` }} />
        </div>
        <div className="ads-gauge__labels">
          <span>Narrow</span>
          <strong>{level}</strong>
          <span>Broad</span>
        </div>
        {a.advantagePlus && <p className="ads-muted">{t("Automated targeting: Reddit może dotrzeć do podobnych osób poza Twoim wyborem.")}</p>}
      </div>
      <div className="rd-card rd-side">
        <h4>
          Estimated daily reach
          <InfoTip>{t("Ile różnych osób może dziennie zobaczyć reklamę przy tym budżecie i typowym koszcie tysiąca wyświetleń na Reddicie.")}</InfoTip>
        </h4>
        <p>
          <strong>{budget > 0 ? `${short(reach.low)}–${short(reach.high)}` : "—"}</strong> <span className="ads-muted">{t("osób przy budżecie {budget} zł dziennie", { budget: Math.round(budget) })}</span>
        </p>
        <p className="ads-muted">{t("Szacunki nie gwarantują wyników.")}</p>
      </div>
      <div className="rd-card rd-side">
        <h4>Targeting summary</h4>
        <dl className="rd-summary">
          <dt>Location</dt>
          <dd>{a.locations.map((l) => t(geoOf(l.id)?.label ?? l.id)).join(", ") || "—"}</dd>
          <dt>Communities</dt>
          <dd>
            {communities.length === 0
              ? t("Brak")
              : communities.map((id) => (
                  <span key={id} className="rd-summary__line">
                    {communityOf(id)?.id ?? id} <small>{t("ok. {n} os.", { n: short(Math.round(communityUsersIn(id, a.locations))) })}</small>
                  </span>
                ))}
          </dd>
          <dt>Interests</dt>
          <dd>{a.interests.map((i) => t(interestOf(i)?.label ?? i)).join(", ") || t("Brak")}</dd>
          <dt>Keywords</dt>
          <dd>{(s.keywords ?? []).join(", ") || t("Brak")}</dd>
          <dt>Gender · Devices</dt>
          <dd>
            {a.gender === "all" ? "All" : a.gender === "male" ? "Male" : "Female"} · {s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : "All devices"}
          </dd>
          <dt>Placements</dt>
          <dd>{s.placements.advantage ? "Automatic" : s.placements.selected.map((p) => platform.placements.find((x) => x.id === p)?.label ?? p).join(", ") || "—"}</dd>
        </dl>
      </div>
    </aside>
  );
}
