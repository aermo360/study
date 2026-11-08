"use client";

import { useEffect } from "react";

/**
 * Błąd w grze (np. stara karta po wdrożeniu nowej wersji): zamiast pustej strony przycisk odświeżenia.
 * Postęp jest na serwerze, a pozycja na mapie w przeglądarce, więc odświeżenie niczego nie gubi.
 */
export default function GameError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="gra-shell gra-shell--entry">
      <div className="gra-card gra-stack" style={{ maxWidth: 460, textAlign: "center" }}>
        <div style={{ fontSize: "3rem" }}>🐛</div>
        <h1 className="gra-h2">Bug zjadł ekran gry</h1>
        <p className="gra-muted">Punkty są bezpieczne na serwerze. Odśwież stronę i gramy dalej. · Оновіть сторінку. · Обновите страницу.</p>
        <button type="button" className="gra-btn gra-btn--primary" onClick={() => window.location.reload()}>
          🔄 Odśwież
        </button>
        {error.digest && <p className="gra-small gra-muted">kod: {error.digest}</p>}
      </div>
    </main>
  );
}
