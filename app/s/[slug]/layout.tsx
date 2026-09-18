import type { ReactNode } from "react";
import { Figtree, JetBrains_Mono, Lato, Source_Sans_3 } from "next/font/google";

// Kroje z projektu Claude Design (app/uni-slides.css): Source Sans 3 (tekst), Figtree (nagłówki WSB/DSW),
// Lato (nagłówki PWr), JetBrains Mono (kod). Tylko tutaj, żeby panel ich nie pobierał.
const source = Source_Sans_3({ variable: "--ff-source", subsets: ["latin", "latin-ext"], weight: ["400", "600", "700"] });
const figtree = Figtree({ variable: "--ff-figtree", subsets: ["latin", "latin-ext"], weight: ["600", "700", "800"] });
const lato = Lato({ variable: "--ff-lato", subsets: ["latin", "latin-ext"], weight: ["700", "900"] });
const jbmono = JetBrains_Mono({ variable: "--ff-jbmono", subsets: ["latin", "latin-ext"], weight: ["400"] });

export default function SlidesLayout({ children }: { children: ReactNode }) {
  return <div className={`${source.variable} ${figtree.variable} ${lato.variable} ${jbmono.variable}`}>{children}</div>;
}
