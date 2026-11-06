import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./gra.css";

export const metadata: Metadata = {
  title: "Bitwa o <body> · gra z HTML i CSS",
  robots: { index: false, follow: false },
};

export default function GraLayout({ children }: { children: ReactNode }) {
  return <div className="gra-root">{children}</div>;
}
