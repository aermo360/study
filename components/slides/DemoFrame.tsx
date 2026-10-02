"use client";

import { DEMO_SANDBOX } from "@/lib/srcdoc";

/**
 * Podgląd strony w odizolowanej ramce (bez skryptów, bez dostępu do aplikacji).
 * Domyślnie nie przyjmuje myszy ani fokusu, żeby klik w slajd dalej przełączał slajdy.
 * `interactive`: działa :hover, przewijanie i pola formularza; po zjechaniu myszą oddaje fokus,
 * bo fokus w ramce wyłączyłby strzałki prezentacji.
 */
export function DemoFrame({ srcDoc, title, interactive }: { srcDoc: string; title: string; interactive?: boolean }) {
  return (
    <iframe
      sandbox={DEMO_SANDBOX}
      srcDoc={srcDoc}
      title={title}
      referrerPolicy="no-referrer"
      tabIndex={interactive ? 0 : -1}
      onMouseLeave={interactive ? (e) => e.currentTarget.blur() : undefined}
    />
  );
}
