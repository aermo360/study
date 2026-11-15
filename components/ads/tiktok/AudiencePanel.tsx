"use client";

import { adSetDailyBudget, estimateAudience, estimateDailyReach } from "@/lib/ads/estimate";
import { deviceShare } from "@/lib/ads/factors";
import { dec, num } from "@/lib/ads/format";
import { geoOf, interestOf } from "@/lib/ads/geo";
import type { AdSet, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import { useTx } from "../i18n";
import { InfoTip } from "../ui";
import type { T } from "./labels";

/** Skrót dużych liczb jak short() z lib/ads/format („1,2 mln”, „340 tys.”), z jednostką w języku gracza. */
function short(t: T, n: number): string {
  if (n >= 1_000_000) return t("{x} mln", { x: dec(n / 1_000_000, 1) });
  if (n >= 10_000) return t("{x} tys.", { x: num(n / 1000) });
  return num(n);
}

/** Prawy panel grupy reklam: szacowana wielkość grupy odbiorców, zasięg dzienny i podsumowanie targetowania. */
export function AudiencePanel({ adSet: s, campaign, platform }: { adSet: AdSet; campaign: Campaign; platform: PlatformDef }) {
  const t = useTx();
  const a = s.audience;
  const est = estimateAudience(a);
  const users = Math.round(est.users * (a.advantagePlus ? 1 : deviceShare(s.devices)));
  const budget = adSetDailyBudget(campaign, s);
  const reach = estimateDailyReach(budget, Math.max(users, 1), platform.bench.cpm);
  const level = users < 200_000 ? t("Wąska") : users < 3_000_000 ? t("Odpowiednia") : t("Szeroka");
  const pos = Math.max(4, Math.min(96, ((Math.log10(Math.max(users, 1)) - 4) / 3.5) * 100));
  const age = `${a.ageMin}–${a.ageMax >= 65 ? "55+" : a.ageMax}`;
  return (
    <aside className="ads-side">
      <div className="tt-side">
        <h4>
          {t("Szacowana wielkość grupy odbiorców")}
          <InfoTip>{t("Szacunek z lokalizacji, wieku, płci, zainteresowań i systemu operacyjnego. Zbyt wąska grupa = drogie wyświetlenia i szybkie zmęczenie kreacji.")}</InfoTip>
        </h4>
        <p className="tt-big">{users > 0 ? `${short(t, Math.round(users * 0.85))}–${short(t, Math.round(users * 1.15))}` : "—"}</p>
        <div className="tt-meter" aria-label={t("Grupa: {level}", { level })}>
          <span style={{ left: `${pos}%` }} />
        </div>
        <div className="ads-gauge__labels">
          <span>{t("Wąska")}</span>
          <strong>{level}</strong>
          <span>{t("Szeroka")}</span>
        </div>
        {a.advantagePlus && <p className="ads-muted">{t("Automatyczne targetowanie: system może dotrzeć szerzej niż te ustawienia.")}</p>}
      </div>
      <div className="tt-side">
        <h4>{t("Szacowany zasięg dzienny")}</h4>
        <p>
          <strong>{budget > 0 ? `${short(t, reach.low)}–${short(t, reach.high)}` : "—"}</strong> <span className="ads-muted">{t("przy budżecie {amount} PLN dziennie", { amount: Math.round(budget) })}</span>
        </p>
        <p className="ads-muted">{t("Szacunki nie gwarantują wyników.")}</p>
      </div>
      <div className="tt-side">
        <h4>{t("Podsumowanie targetowania")}</h4>
        <dl className="tt-summary">
          <dt>{t("Lokalizacja")}</dt>
          <dd>{a.locations.map((l) => t(geoOf(l.id)?.label ?? l.id)).join(", ") || "—"}</dd>
          <dt>{t("Wiek")}</dt>
          <dd>{age}</dd>
          <dt>{t("Płeć")}</dt>
          <dd>{a.gender === "all" ? t("Wszyscy") : a.gender === "male" ? t("Mężczyźni") : t("Kobiety")}</dd>
          {!a.advantagePlus && (
            <>
              <dt>{t("Zainteresowania i zachowania")}</dt>
              <dd>{a.interests.map((i) => t(interestOf(i)?.label ?? i)).join(", ") || t("Brak")}</dd>
              <dt>{t("System operacyjny")}</dt>
              <dd>{s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : t("Wszystkie")}</dd>
            </>
          )}
          <dt>{t("Umiejscowienia")}</dt>
          <dd>{s.placements.advantage ? t("Automatyczne") : s.placements.selected.map((p) => platform.placements.find((x) => x.id === p)?.label ?? p).join(", ") || "—"}</dd>
        </dl>
      </div>
    </aside>
  );
}
