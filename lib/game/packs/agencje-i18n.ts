/** Przekład metadanych paczki „Wojna agencji” (nazwa, logo, komunikat startu) dla graczy UA i RU. */
import type { PackMetaTr } from "../i18n/content";

export const AGENCJE_META_UK: PackMetaTr = {
  name: "Війна агенцій",
  logo: ["Війна ", "агенцій"],
  subtitle: "Командна гра на конфігураторах реклами",
  teamNames: ["Агенція Лис", "Під лупою", "Клік&Ко", "Нічні сови", "Охоплення", "Конверсія"],
  startMessage: "▶️ Старт! Місто прокидається, перші клієнти чекають на мапі. Успіхів, агенції!",
};

export const AGENCJE_META_RU: PackMetaTr = {
  name: "Война агентств",
  logo: ["Война ", "агентств"],
  subtitle: "Командная игра на конфигураторах рекламы",
  teamNames: ["Агентство Лис", "Под лупой", "Клик&Ко", "Ночные совы", "Охват", "Конверсия"],
  startMessage: "▶️ Старт! Город просыпается, первые клиенты ждут на карте. Удачи, агентства!",
};
