import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./gra.css";
import "./ads.css";
import "./agency.css";
import "./gtm.css";
import "./gtm-site.css";
import "./auto.css";
import "./content.css";
import "./abtest.css";
import "./clarity.css";

export const metadata: Metadata = {
  title: "Bitwa · gra drużynowa z zajęć",
  robots: { index: false, follow: false },
};

export default function GraLayout({ children }: { children: ReactNode }) {
  return <div className="gra-root">{children}</div>;
}
