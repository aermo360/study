/** Etykiety kolumn i wyników jak w tabeli menedżera reklam. */
import type { SlideRef } from "./model";
import type { ResultKind } from "./platforms/types";

export function resultLabel(kind: ResultKind | null, event: string): string {
  switch (kind) {
    case "conversion":
      return (
        { purchase: "Zakupy w witrynie", add_to_cart: "Dodania do koszyka w witrynie", initiate_checkout: "Rozpoczęcia realizacji zakupu", lead: "Kontakty w witrynie", complete_registration: "Rejestracje", view_content: "Wyświetlenia zawartości" }[event] ??
        "Konwersje"
      );
    case "value":
      return "Zakupy w witrynie";
    case "lpv":
      return "Wyświetlenia strony docelowej";
    case "link_click":
      return "Kliknięcia linku";
    case "reach":
      return "Zasięg";
    case "impressions":
      return "Wyświetlenia";
    case "ad_recall":
      return "Szac. wzrost zapamiętania reklamy";
    case "thruplay":
      return "ThruPlay";
    case "engagement":
      return "Aktywność dotycząca posta";
    case "lead":
      return "Kontakty";
    case "message":
      return "Rozpoczęte rozmowy";
    case "call":
      return "Połączenia";
    case "install":
      return "Instalacje aplikacji";
    default:
      return "Wyniki";
  }
}

export function slideHref(s: SlideRef): string {
  return `/s/${s.deck}?uni=dsw#${s.slide}`;
}
