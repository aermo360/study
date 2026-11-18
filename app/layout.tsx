import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { colorModeScript } from "@/lib/color-mode";
import "./globals.css";

// Panel: Plus Jakarta Sans. Kroje slajdów ładuje tylko trasa /s (app/s/[slug]/layout.tsx).
const jakarta = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Study",
  description: "Prezentacje i panel wykładowcy",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: skrypt motywu ustawia data-color-mode na <html> przed hydracją.
    <html lang="pl" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: colorModeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
