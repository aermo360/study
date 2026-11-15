/**
 * Wydarzenia rynkowe „Wojny agencji” (teksty dla graczy i rzutnika). Wpływ na symulację dają modyfikatory rynku
 * silnika (lib/ads), dopięte w `marketOf` w lib/agency/data.ts; tu tylko opis.
 */
export type AgencyEvent = { id: string; icon: string; title: string; text: string; hint: string };

export const EVENTS: Record<string, AgencyEvent> = {
  "black-friday": {
    id: "black-friday",
    icon: "🛍️",
    title: "Black Friday",
    text: "Wszyscy reklamodawcy licytują naraz: CPM na Meta i TikToku rośnie o ok. 35%, ale ludzie kupują chętniej (konwersja +25%).",
    hint: "Kampanie sprzedażowe z pikselem i zdarzeniem zakupu zarabiają teraz najwięcej. Nie optymalizujcie pod kliknięcia.",
  },
  "google-bidding-war": {
    id: "google-bidding-war",
    icon: "⚔️",
    title: "Wojna stawek w Google",
    text: "Konkurent podbił stawki: kliknięcie w wyszukiwarce kosztuje ok. 40% więcej.",
    hint: "Liczy się trafność: dokładniejsze dopasowania, wykluczenia i dobre reklamy obniżają koszt. Nie przepalajcie budżetu na szerokie hasła.",
  },
  "moderation-raid": {
    id: "moderation-raid",
    icon: "🚨",
    title: "Nalot moderacji",
    text: "Platformy zaostrzyły zasady: obietnice typu „gwarancja”, „100%”, „najlepszy” są odrzucane.",
    hint: "Przeczytajcie teksty reklam jeszcze raz. Konkret zamiast obietnic.",
  },
  "vertical-trend": {
    id: "vertical-trend",
    icon: "📱",
    title: "Moda na pion",
    text: "Algorytmy promują pionowe wideo: kreacje 9:16 mają ok. 20% wyższy CTR, kwadraty tracą.",
    hint: "Sprawdźcie proporcje materiałów i umiejscowienia (Reels, Stories, TikTok).",
  },
};
