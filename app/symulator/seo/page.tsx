import type { Metadata } from "next";
import { connection } from "next/server";
import { ContentSandbox } from "@/components/content/ContentSandbox";
import { requireGames } from "@/lib/auth-guard";
import { CONTENT_SCENARIO_LIST } from "@/lib/content/server";
import "../../gra/gtm.css";
import "../../gra/content.css";
import "../../gra/auto.css";

export const metadata: Metadata = { title: "SEO i treści · piaskownica", robots: { index: false, follow: false } };

/** Piaskownica prowadzącego: symulator SEO i treści bez sesji gry. */
export default async function SeoSandboxPage() {
  await connection();
  await requireGames();
  return <ContentSandbox scenarios={CONTENT_SCENARIO_LIST} />;
}
