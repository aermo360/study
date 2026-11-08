/** Gra SEO po rosyjsku: teksty wspólne paczki (nazwa, logo, drużyny, feed startu i bossa, nazwy mechanik). */
import type { PackMetaTr } from "../../../i18n/content";

export const COMMON: Omit<PackMetaTr, "worlds" | "primers" | "regions"> = {
  name: "Битва за TOP 1",
  logo: ["Битва за ", "TOP 1"],
  subtitle: "Командная игра про SEO",
  teamNames: ["Нулевая позиция", "Noindex Nation", "Каннибалы ключей", "Six Seven CTR", "Сигма-сниппеты", "Crawl Budget Gang", "Ссылки из Огайо", "Топ 1 или ничего"],
  startMessage: "▶️ Старт! Googlebot только что вышел из дома. Догоняйте!",
  bossMessage: "🏆 {who} срывает Чёрную Шляпу! TOP 1 ваш.",
  typeLabels: {
    quiz: "Вопрос",
    color: "Угадай цвет",
    swipe: "Факт или фейк",
    match: "Пары",
    cloze: "Пропуск",
    rebus: "Эмодзи-ребус",
    hotspot: "Аудит",
    selector: "Снайпер",
    duel: "Дуэль",
    numeric: "Калькулятор",
    order: "Расставь по порядку",
    spot: "Поймай ошибку",
    "code:fix": "Почини код страницы",
  },
};
