"use client";

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-accent-soft text-xl text-accent">!</div>
      <h1 className="font-display mb-2 text-xl">Coś poszło nie tak</h1>
      <p className="mb-6 text-sm text-muted">
        Nie udało się zapisać lub wczytać danych. Sprawdź formularz i spróbuj ponownie.
        {error.digest && <span className="mt-2 block text-xs">kod: {error.digest}</span>}
      </p>
      <button type="button" onClick={reset} className="btn btn-primary">
        Spróbuj ponownie
      </button>
    </div>
  );
}
