/** Etykiety kolumn i wyników jak w tabeli menedżera reklam. */
import { tx, type Lang } from "./i18n";
import type { SlideRef } from "./model";
import type { ResultKind } from "./platforms/types";

/** Nazwa wyniku w języku `lang` (brak = polski). */
export function resultLabel(kind: ResultKind | null, event: string, lang?: Lang): string {
  switch (kind) {
    case "conversion":
      return (
        {
          purchase: tx(lang, "Zakupy w witrynie"),
          add_to_cart: tx(lang, "Dodania do koszyka w witrynie"),
          initiate_checkout: tx(lang, "Rozpoczęcia realizacji zakupu"),
          lead: tx(lang, "Kontakty w witrynie"),
          complete_registration: tx(lang, "Rejestracje"),
          view_content: tx(lang, "Wyświetlenia zawartości"),
        }[event] ?? tx(lang, "Konwersje")
      );
    case "value":
      return tx(lang, "Zakupy w witrynie");
    case "lpv":
      return tx(lang, "Wyświetlenia strony docelowej");
    case "link_click":
      return tx(lang, "Kliknięcia linku");
    case "reach":
      return tx(lang, "Zasięg");
    case "impressions":
      return tx(lang, "Wyświetlenia");
    case "ad_recall":
      return tx(lang, "Szac. wzrost zapamiętania reklamy");
    case "thruplay":
      return tx(lang, "ThruPlay");
    case "engagement":
      return tx(lang, "Aktywność dotycząca posta");
    case "lead":
      return tx(lang, "Kontakty");
    case "message":
      return tx(lang, "Rozpoczęte rozmowy");
    case "call":
      return tx(lang, "Połączenia");
    case "install":
      return tx(lang, "Instalacje aplikacji");
    default:
      return tx(lang, "Wyniki");
  }
}

export function slideHref(s: SlideRef): string {
  return `/s/${s.deck}?uni=dsw#${s.slide}`;
}
