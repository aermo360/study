"use client";

import { geoOf, interestOf } from "@/lib/ads/geo";
import type { Campaign, Decision, Grade } from "@/lib/ads/model";
import { PLATFORMS } from "@/lib/ads/platforms";
import { metaPlatform } from "@/lib/ads/platforms/meta";
import { goalOf, labelOf, objectiveOf } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import type { SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { CampaignTable } from "../meta/CampaignTable";
import { TikTokTable } from "../tiktok/CampaignTable";
import { RedditTable } from "../reddit/CampaignTable";
import { communityOf } from "@/lib/ads/communities";
import { CampaignsTable, KeywordsTable, ShareCards, TermsTable } from "../google/Tables";
import { summaryRows } from "../google/Wizard";
import { DailyBreakdown, GradeView, StoreReport } from "../Report";

/** Kampania studenta w panelu: ocena, tabela, wyniki i streszczenie ustawień. */
export function CampaignReadonly({ campaign: c, draftOnly, sim, grade, scenario, decisions }: { campaign: Campaign; draftOnly: boolean; sim: SimResult | null; grade: Grade | null; scenario: PublicScenario; decisions: Decision[] }) {
  const p = PLATFORMS[scenario.platform] ?? metaPlatform;
  if (p.id === "google") return <GoogleReadonly campaign={c} draftOnly={draftOnly} sim={sim} grade={grade} scenario={scenario} decisions={decisions} />;
  const tiktok = p.id === "tiktok";
  const reddit = p.id === "reddit";
  const auto = tiktok || reddit ? "automatyczne" : "Advantage+";
  return (
    <div className="ads-root" style={{ minHeight: 0, background: "transparent" }}>
      <div className="ads-page" style={{ padding: 0 }}>
        {reddit ? (
          <RedditTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        ) : tiktok ? (
          <TikTokTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        ) : (
          <CampaignTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        )}
        <div className="ads-grid">
          {grade ? <GradeView grade={grade} maxPoints={scenario.maxPoints} /> : <section className="ads-card">Brak oceny (szkic albo rundy jeszcze trwają).</section>}
          <div className="ads-stack">
            {sim && <StoreReport sim={sim} scenario={scenario} />}
            <section className="ads-card">
              <h3>Ustawienia</h3>
              <p>
                Cel: <strong>{objectiveOf(p, c.objective)?.label ?? "—"}</strong> · kategorie specjalne: {c.specialCategories.length ? c.specialCategories.map((x) => labelOf(p.specialCategories, x)).join(", ") : "brak"} · {reddit ? "Campaign budget optimization" : tiktok ? "optymalizacja budżetu kampanii" : "budżet kampanii Advantage+"}:{" "}
                {c.campaignBudget ? `tak (${c.budget?.amount} zł, ${c.budget?.kind === "daily" ? "dziennie" : "całkowity"})` : "nie"}
              </p>
              {c.adSets.map((s) => (
                <div key={s.id} style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--ads-line-2)" }}>
                  <strong>{s.name}</strong> {!s.on && <span className="ads-muted">(wyłączony)</span>}
                  <p className="ads-muted">
                    {goalOf(p, c.objective, s.conversionLocation, s.performanceGoal)?.label ?? s.performanceGoal} · piksel: {s.pixel ? `tak, ${labelOf(p.events, s.event)}` : "nie"} · budżet: {c.campaignBudget ? "kampanii" : `${s.budget?.amount ?? "—"} zł ${s.budget?.kind === "daily" ? "dziennie" : "całkowity"}`} · {s.start} → {s.end ?? "bez końca"}
                  </p>
                  <p className="ads-muted">
                    {s.audience.advantagePlus ? `${auto} · ` : ""}
                    {s.audience.locations.map((l) => `${geoOf(l.id)?.label ?? l.id}${l.radiusKm ? ` +${l.radiusKm} km` : ""}`).join(", ")} · {s.audience.ageMin}–{s.audience.ageMax === 65 ? "65+" : s.audience.ageMax} · {s.audience.gender === "all" ? "wszyscy" : s.audience.gender === "male" ? "mężczyźni" : "kobiety"}
                    {s.audience.interests.length ? ` · ${s.audience.interests.map((i) => interestOf(i)?.label ?? i).join(", ")}` : ""} · umiejscowienia: {s.placements.advantage ? auto : s.placements.selected.map((x) => p.placements.find((pl) => pl.id === x)?.label ?? x).join(", ")}
                    {tiktok && ` · system: ${s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : "wszystkie"} · dayparting: ${s.dayparting ? `${s.dayparting.length} z 168 godzin` : "cały dzień"}`}
                    {reddit && ` · strategia: ${labelOf(p.bidStrategies, c.bidStrategy)}${s.bidAmount ? ` ${s.bidAmount} zł` : ""} · system: ${s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : "wszystkie"}`}
                  </p>
                  {reddit && (
                    <p className="ads-muted">
                      Społeczności: {(s.communities ?? []).map((id) => communityOf(id)?.id ?? id).join(", ") || "brak"} · słowa kluczowe: {(s.keywords ?? []).join(", ") || "brak"}
                    </p>
                  )}
                  {s.ads.map((a) => (
                    <div key={a.id} style={{ display: "flex", gap: 10, marginTop: 8 }}>
                      <div style={{ display: "flex", gap: 4 }}>
                        {a.media.map((m, i) => (
                          <MediaThumb key={i} media={m} className="ads-table__thumb" />
                        ))}
                      </div>
                      <div>
                        <strong>{a.name}</strong> {tiktok && <span className="ads-muted">{a.spark ? "Spark Ads" : "własna tożsamość"}: {a.identity || "—"}</span>}
                        {reddit && (
                          <span className="ads-muted">
                            {a.format === "text" ? "post tekstowy" : a.format === "carousel" ? "karuzela" : a.format === "video" ? "wideo" : "obraz"} · {a.identity || "—"} · komentarze: {a.allowComments ? "włączone" : "wyłączone"}
                          </span>
                        )}
                        <p style={{ fontSize: 13 }}>{a.primaryText}</p>
                        {reddit && a.body && <p className="ads-muted">{a.body}</p>}
                        <p className="ads-muted">
                          {a.headline} · {labelOf(p.ctas, a.cta)} · {a.url}
                          {a.urlParams ? `?${a.urlParams}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </section>
            {decisions.length > 0 && (
              <section className="ads-card">
                <h3>Decyzje w rundach</h3>
                <ul>
                  {decisions.map((d, i) => (
                    <li key={i}>
                      dzień {d.day}: {decisionText(d)}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
        {sim && <DailyBreakdown sim={sim} />}
      </div>
    </div>
  );
}

function decisionText(d: Decision): string {
  switch (d.kind) {
    case "toggle":
      return `${d.on ? "włącz" : "wyłącz"} ${d.target}`;
    case "budget":
      return `budżet ${d.target} → ${d.amount} zł`;
    case "swap":
      return `kreacja ${d.target} → ${d.mediaId}`;
    case "negative":
      return `wykluczające słowo kluczowe ${d.text}`;
    case "keyword":
      return `słowo kluczowe ${d.text} w grupie ${d.target}`;
    case "bid":
      return `stawka ${d.target} → ${d.amount} zł`;
  }
}

/** Kampania Google w panelu: tabela kampanii, udział w wyświetleniach, słowa z Wynikiem jakości, wyszukiwane hasła i ustawienia. */
function GoogleReadonly({ campaign: c, draftOnly, sim, grade, scenario, decisions }: { campaign: Campaign; draftOnly: boolean; sim: SimResult | null; grade: Grade | null; scenario: PublicScenario; decisions: Decision[] }) {
  return (
    <div className="ads-root" style={{ minHeight: 0, background: "transparent" }}>
      <div className="ads-gg" style={{ background: "transparent" }}>
        <div className="ads-stack" style={{ gap: 16 }}>
          <CampaignsTable c={c.google ? c : null} sim={sim} draftOnly={draftOnly} />
          {sim && <ShareCards sim={sim} />}
          <div className="ads-grid">
            {grade ? <GradeView grade={grade} maxPoints={scenario.maxPoints} /> : <section className="ads-card">Brak oceny (szkic albo rundy jeszcze trwają).</section>}
            <div className="ads-stack">
              {sim && <StoreReport sim={sim} scenario={scenario} />}
              <section className="ads-card">
                <h3>Ustawienia</h3>
                {summaryRows(c).map((sec) => (
                  <div key={sec.section} style={{ marginTop: 8 }}>
                    <strong>{sec.section}</strong>
                    {sec.rows.map(([k, v]) => (
                      <p key={k} className="ads-muted">
                        {k}: {v}
                      </p>
                    ))}
                  </div>
                ))}
              </section>
              {decisions.length > 0 && (
                <section className="ads-card">
                  <h3>Decyzje w rundach</h3>
                  <ul>
                    {decisions.map((d, i) => (
                      <li key={i}>
                        dzień {d.day}: {decisionText(d)}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
          {c.google && <KeywordsTable c={c} sim={sim} draftOnly={draftOnly} />}
          {c.google && sim && <TermsTable c={c} sim={sim} />}
          {c.adSets.map((s) => (
            <section key={s.id} className="ads-card">
              <strong>{s.name}</strong> <span className="ads-muted">{(s.keywords ?? []).join(", ")}</span>
              {s.ads.map((a) => (
                <div key={a.id} style={{ marginTop: 8 }}>
                  <p className="ads-muted">{a.url}</p>
                  <p style={{ fontSize: 13 }}>{a.rsa?.headlines.map((h) => `${h.text}${h.pin ? ` [poz. ${h.pin}]` : ""}`).join(" | ")}</p>
                  <p className="ads-muted">{a.rsa?.descriptions.map((d) => d.text).join(" · ")}</p>
                </div>
              ))}
            </section>
          ))}
          {sim && <DailyBreakdown sim={sim} />}
        </div>
      </div>
    </div>
  );
}
