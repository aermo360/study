/** Przekład metadanych paczki „Menedżer tagów” (nazwa, logo, komunikat startu) dla graczy UA i RU. */
import type { PackMetaTr } from "../i18n/content";

export const GTM_META_UK: PackMetaTr = {
  name: "Менеджер тегів",
  logo: ["Менеджер ", "тегів"],
  subtitle: "Пікселі, конверсії та GA4 без доступу до справжнього сайту",
  teamNames: ["Група A", "Група B", "Група C"],
  startMessage: "▶️ Старт! Контейнери відкрито. Тестуй у попередньому перегляді, публікуй, коли все працює.",
};

export const GTM_META_RU: PackMetaTr = {
  name: "Диспетчер тегов",
  logo: ["Диспетчер ", "тегов"],
  subtitle: "Пиксели, конверсии и GA4 без доступа к настоящему сайту",
  teamNames: ["Группа A", "Группа B", "Группа C"],
  startMessage: "▶️ Старт! Контейнеры открыты. Тестируй в предварительном просмотре, публикуй, когда всё работает.",
};
