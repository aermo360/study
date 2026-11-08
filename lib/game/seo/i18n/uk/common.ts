/** Gra SEO po ukraińsku: teksty wspólne paczki (nazwa, logo, drużyny, feed startu i bossa, nazwy mechanik). */
import type { PackMetaTr } from "../../../i18n/content";

export const COMMON: Omit<PackMetaTr, "worlds" | "primers" | "regions"> = {
  name: "Битва за TOP 1",
  logo: ["Битва за ", "TOP 1"],
  subtitle: "Командна гра про SEO",
  teamNames: ["Нульова позиція", "Noindex Nation", "Канібали ключів", "Six Seven CTR", "Сигма-сніпети", "Crawl Budget Gang", "Лінки з Огайо", "Топ 1 або ніщо"],
  startMessage: "▶️ Старт! Googlebot щойно вийшов з дому. Наздоганяйте!",
  bossMessage: "🏆 {who} зриває Чорний Капелюх! TOP 1 ваш.",
  typeLabels: {
    quiz: "Питання",
    color: "Вгадай колір",
    swipe: "Факт чи фейк",
    match: "Пари",
    cloze: "Пропуск",
    rebus: "Емодзі-ребус",
    hotspot: "Аудит",
    selector: "Снайпер",
    duel: "Дуель",
    numeric: "Калькулятор",
    order: "Склади порядок",
    spot: "Злови помилку",
    "code:fix": "Полагодь код сторінки",
  },
};
