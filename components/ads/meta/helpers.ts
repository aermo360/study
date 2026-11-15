import { useEffect, useRef, type RefObject } from "react";
import { libraryAspect } from "@/lib/ads/creatives/library";
import type { Aspect } from "@/lib/ads/model";

export function aspectOfLibrary(id: string): Aspect {
  return libraryAspect(id) ?? "1:1";
}

/** Zamyka rozwinięte menu po kliknięciu poza nim i po Escape. */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && closeRef.current();
    const key = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, ref]);
}

/**
 * Okno dialogowe: po otwarciu fokus trafia do okna (Escape działa od razu, bez klikania w okno),
 * a po zamknięciu wraca do przycisku, który je otworzył.
 */
export function useDialogKeys(onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const card = [...document.querySelectorAll<HTMLElement>(".ads-modal .ads-modal__card")].at(-1);
    const first =
      card?.querySelector<HTMLElement>("[data-autofocus]:not(:disabled)") ??
      card?.querySelector<HTMLElement>(".ads-modal__body :is(input, select, textarea, button):not(:disabled)") ??
      card?.querySelector<HTMLElement>("button");
    first?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || card?.contains(document.activeElement)) return; // w oknie Escape obsługuje już Modal
      closeRef.current();
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, []);
}
