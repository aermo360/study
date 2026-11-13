import { connection } from "next/server";
import { SandboxClient } from "@/components/ads/sandbox/SandboxClient";
import { requireAuth } from "@/lib/auth-guard";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";

/** Piaskownica prowadzącego: konfiguratory reklam bez sesji gry (pełna szerokość, poza układem panelu). */
export default async function SymulatorPage() {
  await connection();
  await requireAuth();
  return <SandboxClient scenarios={SCENARIO_LIST} />;
}
