import type { ReactNode } from "react";

/**
 * Slide layouts used inside MDX. They only reference theme tokens
 * (var(--uni-*)), never hard-coded colors, so every deck renders in any
 * university skin. Final look will come from the Claude Design pass.
 */

export function TitleSlide({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="slide-layout slide-title">
      <h1>{title}</h1>
      {subtitle && <p className="slide-subtitle">{subtitle}</p>}
      {children}
    </div>
  );
}

export function Section({ number, title }: { number?: string | number; title: string }) {
  return (
    <div className="slide-layout slide-section">
      {number !== undefined && <span className="slide-section-number">{number}</span>}
      <h2>{title}</h2>
    </div>
  );
}

export function TwoCol({ children }: { children: ReactNode }) {
  return <div className="slide-twocol">{children}</div>;
}

export function Col({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function Quote({ children, author }: { children: ReactNode; author?: string }) {
  return (
    <figure className="slide-quote">
      <blockquote>{children}</blockquote>
      {author && <figcaption>{author}</figcaption>}
    </figure>
  );
}

export function FullImage({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="slide-fullimage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** Speaker notes: hidden on the slide, shown in presenter mode (P). */
export function Notes({ children }: { children: ReactNode }) {
  return <aside className="slide-notes">{children}</aside>;
}

export const slideComponents = { TitleSlide, Section, TwoCol, Col, Quote, FullImage, Notes };
