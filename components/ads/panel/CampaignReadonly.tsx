"use client";

import { geoOf, interestOf } from "@/lib/ads/geo";
import type { Campaign, Decision, Grade } from "@/lib/ads/model";
import { PLATFORMS } from "@/lib/ads/platforms";
import { metaPlatform } from "@/lib/ads/platforms/meta";
import { goalOf, labelOf, objectiveOf } from "@/lib/ads/platforms/types";
import type { Vars } from "@/lib/ads/i18n";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import type { SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { CampaignTable } from "../meta/CampaignTable";
import { TikTokTable } from "../tiktok/CampaignTable";
import { RedditTable } from "../reddit/CampaignTable";
import { communityOf } from "@/lib/ads/communities";
import { LinkedInTable } from "../linkedin/CampaignTable";
import { EMPTY_LI, liField, liFunction, liIndustry, liSeniority, liSize, liTitle } from "@/lib/ads/linkedin-audience";
import { CampaignsTable, KeywordsTable, ShareCards, TermsTable } from "../google/Tables";
import { summaryRows } from "../google/Wizard";
import { DailyBreakdown, GradeView, StoreReport } from "../Report";
import { useTx } from "../i18n";

/** Kampania studenta w panelu: ocena, tabela, wyniki i streszczenie ustawień. */
export function CampaignReadonly({ campaign: c, draftOnly, sim, grade, scenario, decisions }: { campaign: Campaign; draftOnly: boolean; sim: SimResult | null; grade: Grade | null; scenario: PublicScenario; decisions: Decision[] }) {
  const p = PLATFORMS[scenario.platform] ?? metaPlatform;
  if (p.id === "google") return <GoogleReadonly campaign={c} draftOnly={draftOnly} sim={sim} grade={grade} scenario={scenario} decisions={decisions} />;
  return <PlatformReadonly campaign={c} draftOnly={draftOnly} sim={sim} grade={grade} scenario={scenario} decisions={decisions} />;
}

/** Kampania Meta albo TikTok w panelu. */
function PlatformReadonly({ campaign: c, draftOnly, sim, grade, scenario, decisions }: { campaign: Campaign; draftOnly: boolean; sim: SimResult | null; grade: Grade | null; scenario: PublicScenario; decisions: Decision[] }) {
  const t = useTx();
  const p = PLATFORMS[scenario.platform] ?? metaPlatform;
  const tiktok = p.id === "tiktok";
  const reddit = p.id === "reddit";
  const linkedin = p.id === "linkedin";
  const auto = linkedin ? t("rozszerzenie grupy odbiorców") : tiktok || reddit ? t("automatyczne") : "Advantage+";
  const liNames = (ids: string[], of: (id: string) => { label: string } | undefined) => ids.map((id) => t(of(id)?.label ?? id)).join(", ") || t("wszystkie");
  const budgetKind = (kind: string | undefined) => (kind === "daily" ? t("dziennie") : t("całkowity"));
  return (
    <div className="ads-root" style={{ minHeight: 0, background: "transparent" }}>
      <div className="ads-page" style={{ padding: 0 }}>
        {linkedin ? (
          <LinkedInTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        ) : reddit ? (
          <RedditTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        ) : tiktok ? (
          <TikTokTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        ) : (
          <CampaignTable campaign={c.objective ? c : null} sim={sim} platform={p} draftOnly={draftOnly} />
        )}
        <div className="ads-grid">
          {grade ? <GradeView grade={grade} maxPoints={scenario.maxPoints} /> : <section className="ads-card">{t("Brak oceny (szkic albo rundy jeszcze trwają).")}</section>}
          <div className="ads-stack">
            {sim && <StoreReport sim={sim} scenario={scenario} />}
            <section className="ads-card">
              <h3>{t("Ustawienia")}</h3>
              <p>
                {t("Cel:")} <strong>{c.objective && objectiveOf(p, c.objective) ? t(objectiveOf(p, c.objective)!.label) : "—"}</strong> · {t("kategorie specjalne:")}{" "}
                {c.specialCategories.length ? c.specialCategories.map((x) => t(labelOf(p.specialCategories, x))).join(", ") : t("brak")} · {linkedin ? t("Dynamiczny budżet grupy") : reddit ? "Campaign budget optimization" : tiktok ? t("optymalizacja budżetu kampanii") : t("budżet kampanii Advantage+")}:{" "}
                {c.campaignBudget ? t("tak ({amount} zł, {kind})", { amount: c.budget?.amount ?? "—", kind: budgetKind(c.budget?.kind) }) : t("nie")}
              </p>
              {c.adSets.map((s) => (
                <div key={s.id} style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--ads-line-2)" }}>
                  <strong>{s.name}</strong> {!s.on && <span className="ads-muted">{t("(wyłączony)")}</span>}
                  <p className="ads-muted">
                    {goalOf(p, c.objective, s.conversionLocation, s.performanceGoal) ? t(goalOf(p, c.objective, s.conversionLocation, s.performanceGoal)!.label) : s.performanceGoal} · {t("piksel:")}{" "}
                    {s.pixel ? t("tak, {event}", { event: t(labelOf(p.events, s.event)) }) : t("nie")} · {t("budżet:")}{" "}
                    {c.campaignBudget ? t("kampanii") : t("{amount} zł {kind}", { amount: s.budget?.amount ?? "—", kind: budgetKind(s.budget?.kind) })} · {s.start} → {s.end ?? t("bez końca")}
                  </p>
                  <p className="ads-muted">
                    {s.audience.advantagePlus ? `${auto} · ` : ""}
                    {s.audience.locations.map((l) => `${geoOf(l.id) ? t(geoOf(l.id)!.label) : l.id}${l.radiusKm ? ` +${l.radiusKm} km` : ""}`).join(", ")} · {s.audience.ageMin}–{s.audience.ageMax === 65 ? "65+" : s.audience.ageMax} ·{" "}
                    {s.audience.gender === "all" ? t("wszyscy") : s.audience.gender === "male" ? t("mężczyźni") : t("kobiety")}
                    {s.audience.interests.length ? ` · ${s.audience.interests.map((i) => (interestOf(i) ? t(interestOf(i)!.label) : i)).join(", ")}` : ""} · {t("umiejscowienia:")}{" "}
                    {s.placements.advantage ? auto : s.placements.selected.map((x) => { const pl = p.placements.find((y) => y.id === x); return pl ? t(pl.label) : x; }).join(", ")}
                    {tiktok &&
                      ` · ${t("system:")} ${s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : t("wszystkie")} · dayparting: ${s.dayparting ? t("{n} z 168 godzin", { n: s.dayparting.length }) : t("cały dzień")}`}
                    {(reddit || linkedin) &&
                      ` · ${t("strategia:")} ${t(labelOf(p.bidStrategies, c.bidStrategy))}${s.bidAmount ? ` ${s.bidAmount} zł` : ""} · ${t("system:")} ${s.devices === "android" ? "Android" : s.devices === "ios" ? "iOS" : t("wszystkie")}`}
                  </p>
                  {linkedin && (
                    <p className="ads-muted">
                      {t("Funkcja:")} {liNames((s.linkedin ?? EMPTY_LI).functions, liFunction)} · {t("stanowisko:")} {liNames((s.linkedin ?? EMPTY_LI).titles, liTitle)} · {t("poziom:")} {liNames((s.linkedin ?? EMPTY_LI).seniorities, liSeniority)} · {t("rozmiar firmy:")}{" "}
                      {liNames((s.linkedin ?? EMPTY_LI).sizes, liSize)} · {t("branża:")} {liNames((s.linkedin ?? EMPTY_LI).industries, liIndustry)} · {t("język profilu:")} {(s.linkedin ?? EMPTY_LI).language}
                    </p>
                  )}
                  {reddit && (
                    <p className="ads-muted">
                      {t("Społeczności:")} {(s.communities ?? []).map((id) => communityOf(id)?.id ?? id).join(", ") || t("brak")} · {t("słowa kluczowe:")} {(s.keywords ?? []).join(", ") || t("brak")}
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
                        <strong>{a.name}</strong> {tiktok && <span className="ads-muted">{a.spark ? "Spark Ads" : t("własna tożsamość")}: {a.identity || "—"}</span>}
                        {reddit && (
                          <span className="ads-muted">
                            {a.format === "text" ? t("post tekstowy") : a.format === "carousel" ? t("karuzela") : a.format === "video" ? t("wideo") : t("obraz")} · {a.identity || "—"} · {a.allowComments ? t("komentarze włączone") : t("komentarze wyłączone")}
                          </span>
                        )}
                        <p style={{ fontSize: 13 }}>{a.primaryText}</p>
                        {reddit && a.body && <p className="ads-muted">{a.body}</p>}
                        {linkedin && a.leadForm && (
                          <p className="ads-muted">
                            {t("Formularz:")} {a.leadForm.fields.map((f) => t(liField(f)?.label ?? f)).join(", ")}
                            {a.leadForm.questions.length ? ` + ${t("pytania: {n}", { n: a.leadForm.questions.length })}` : ""} · {t("polityka prywatności:")} {a.leadForm.privacyUrl || t("brak")} · {a.leadForm.thankYouUrl || t("bez linku w potwierdzeniu")}
                          </p>
                        )}
                        <p className="ads-muted">
                          {a.headline} · {t(labelOf(p.ctas, a.cta))} · {a.url}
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
                <h3>{t("Decyzje w rundach")}</h3>
                <ul>
                  {decisions.map((d, i) => (
                    <li key={i}>
                      {t("dzień {day}:", { day: d.day })} {decisionText(d, t)}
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

function decisionText(d: Decision, t: (pl: string, vars?: Vars) => string): string {
  switch (d.kind) {
    case "toggle":
      return d.on ? t("włącz {target}", { target: d.target }) : t("wyłącz {target}", { target: d.target });
    case "budget":
      return t("budżet {target} → {amount} zł", { target: d.target, amount: d.amount });
    case "swap":
      return t("kreacja {target} → {media}", { target: d.target, media: d.mediaId });
    case "negative":
      return t("wykluczające słowo kluczowe {text}", { text: d.text });
    case "keyword":
      return t("słowo kluczowe {text} w grupie {target}", { text: d.text, target: d.target });
    case "bid":
      return t("stawka {target} → {amount} zł", { target: d.target, amount: d.amount });
  }
}

/** Kampania Google w panelu: tabela kampanii, udział w wyświetleniach, słowa z Wynikiem jakości, wyszukiwane hasła i ustawienia. */
function GoogleReadonly({ campaign: c, draftOnly, sim, grade, scenario, decisions }: { campaign: Campaign; draftOnly: boolean; sim: SimResult | null; grade: Grade | null; scenario: PublicScenario; decisions: Decision[] }) {
  const t = useTx();
  return (
    <div className="ads-root" style={{ minHeight: 0, background: "transparent" }}>
      <div className="ads-gg" style={{ background: "transparent" }}>
        <div className="ads-stack" style={{ gap: 16 }}>
          <CampaignsTable c={c.google ? c : null} sim={sim} draftOnly={draftOnly} />
          {sim && <ShareCards sim={sim} />}
          <div className="ads-grid">
            {grade ? <GradeView grade={grade} maxPoints={scenario.maxPoints} /> : <section className="ads-card">{t("Brak oceny (szkic albo rundy jeszcze trwają).")}</section>}
            <div className="ads-stack">
              {sim && <StoreReport sim={sim} scenario={scenario} />}
              <section className="ads-card">
                <h3>{t("Ustawienia")}</h3>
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
                  <h3>{t("Decyzje w rundach")}</h3>
                  <ul>
                    {decisions.map((d, i) => (
                      <li key={i}>
                        {t("dzień {day}:", { day: d.day })} {decisionText(d, t)}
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
                  <p style={{ fontSize: 13 }}>{a.rsa?.headlines.map((h) => `${h.text}${h.pin ? ` ${t("[poz. {n}]", { n: h.pin })}` : ""}`).join(" | ")}</p>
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
