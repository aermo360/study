import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JetBrains_Mono } from "next/font/google";

// Krój kodu jak na slajdach (app/s/[slug]/layout.tsx); panel go nie pobiera.
const jbmono = JetBrains_Mono({ variable: "--ff-jbmono", subsets: ["latin", "latin-ext"], weight: ["400", "600"] });

export const metadata: Metadata = { title: "Piaskownica · Study", robots: { index: false, follow: false } };

export default function PlaygroundLayout({ children }: { children: ReactNode }) {
  return <div className={jbmono.variable}>{children}</div>;
}
