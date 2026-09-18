import type { Metadata } from "next";
import { Figtree, Geist_Mono, JetBrains_Mono, Lato, Plus_Jakarta_Sans, Source_Sans_3 } from "next/font/google";
import "./globals.css";

// Panel: Plus Jakarta Sans. Slajdy (projekt z Claude Design, app/uni-slides.css):
// Source Sans 3 (tekst), Figtree (nagłówki WSB/DSW), Lato (nagłówki PWr), JetBrains Mono (kod).
const jakarta = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });
const source = Source_Sans_3({ variable: "--ff-source", subsets: ["latin", "latin-ext"], weight: ["400", "600", "700"] });
const figtree = Figtree({ variable: "--ff-figtree", subsets: ["latin", "latin-ext"], weight: ["400", "600", "700", "800"] });
const lato = Lato({ variable: "--ff-lato", subsets: ["latin", "latin-ext"], weight: ["400", "700", "900"] });
const jbmono = JetBrains_Mono({ variable: "--ff-jbmono", subsets: ["latin", "latin-ext"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "Study",
  description: "Prezentacje i panel wykładowcy",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pl"
      className={`${jakarta.variable} ${geistMono.variable} ${source.variable} ${figtree.variable} ${lato.variable} ${jbmono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
