import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../gra/ads.css";

export const metadata: Metadata = {
  title: "Symulator kampanii · piaskownica",
  robots: { index: false, follow: false },
};

export default function SymulatorLayout({ children }: { children: ReactNode }) {
  return children;
}
