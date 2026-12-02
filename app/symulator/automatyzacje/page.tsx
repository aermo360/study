import type { Metadata } from "next";
import { connection } from "next/server";
import { AutoSandbox } from "@/components/auto/AutoSandbox";
import { requireGames } from "@/lib/auth-guard";
import { AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";
import "../../gra/gtm.css";
import "../../gra/auto.css";

export const metadata: Metadata = { title: "Automatyzacje z AI · piaskownica", robots: { index: false, follow: false } };

/** Piaskownica prowadzącego: symulator automatyzacji (w stylu Make) bez sesji gry. */
export default async function AutomatyzacjePage() {
  await connection();
  await requireGames();
  return <AutoSandbox scenarios={AUTO_SCENARIO_LIST} />;
}
