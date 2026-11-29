import type { Metadata } from "next";
import { connection } from "next/server";
import { GtmSandbox } from "@/components/gtm/GtmSandbox";
import { requireGames } from "@/lib/auth-guard";
import { gtmScenarioList } from "@/lib/gtm/scenarios";
import "../../gra/gtm.css";
import "../../gra/gtm-site.css";

export const metadata: Metadata = { title: "Menedżer tagów · piaskownica", robots: { index: false, follow: false } };

/** Piaskownica prowadzącego: symulator Menedżera tagów bez sesji gry. */
export default async function TagiPage() {
  await connection();
  await requireGames();
  return <GtmSandbox lists={{ pl: gtmScenarioList("pl"), uk: gtmScenarioList("uk"), ru: gtmScenarioList("ru") }} />;
}
