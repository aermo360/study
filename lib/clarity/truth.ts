/**
 * Klucz „Detektywa z mapą cieplną” (tylko serwer): właściwa diagnoza, hipoteza, punkty i prawdziwy efekt każdej zmiany,
 * wyjaśnienia błędnych odpowiedzi i omówienie rundy. Efekt zmiany to względna zmiana metryki testu (0,14 = +14%).
 */
import "server-only";
import type { Truth } from "./model";

export const TRUTH: Record<string, Truth> = {
  zdjecie: {
    element: { best: "image", ok: ["thumbs"] },
    signal: { best: "dead" },
    hypothesis: "zoom",
    changes: {
      gallery: { score: 30, uplift: 0.2 },
      bigger: { score: 10, uplift: 0.03 },
      tocart: { score: 0, uplift: -0.06 },
      color: { score: 0, uplift: 0.005 },
    },
    why: {
      element: {
        thumbs: "Miniatury działają (zmieniają zdjęcie), a martwe kliknięcia skupiają się na głównym zdjęciu.",
        price: "Na cenie prawie nikt nie klika i nie ma przy niej sygnałów frustracji.",
        button: "Przycisk działa: martwych i wściekłych kliknięć prawie na nim nie ma.",
        reviews: "Opinie nie mają sygnałów frustracji, a problem widać wyżej, na zdjęciu.",
      },
      signal: {
        volume: "Jasna plama to jeszcze nie dowód. Dowodem jest filtr „Martwe kliknięcia”: ok. 3/4 kliknięć w zdjęcie nic nie robi.",
        rage: "Wściekłych kliknięć jest niewiele: tylko ok. 3% sesji na telefonie. Martwe kliknięcia ma prawie 4 na 10 sesji.",
        excessive: "Przewijanie jest tu w normie. Ludzie nie szukają czegoś na stronie, tylko próbują powiększyć zdjęcie.",
        quickback: "Szybkich powrotów jest tyle, co zwykle w sklepie.",
        fold: "Zdjęcie jest na samej górze, więc widzi je każdy. Problemem jest to, że nie reaguje na dotknięcie.",
        calm: "Martwe kliknięcia są kilka razy powyżej normy, a do koszyka trafia mało osób: to nie jest spokojna strona.",
      },
      hypothesis: {
        distract: "To korelacja, nie przyczyna. Nagrania pokazują próby powiększenia zdjęcia, a nie zachwyt nad nim.",
        buy: "Nagrania pokazują gest rozsuwania palcami, czyli chęć powiększenia, a nie zakupu.",
        price: "Żaden dowód nie wskazuje na cenę: nikt jej nie klika, a ludzie wychodzą po próbach powiększenia zdjęcia.",
      },
      change: {
        bigger: "Większe zdjęcie trochę pomaga, ale nadal nie da się obejrzeć etykiety i wosku z bliska.",
        tocart: "Dodawanie do koszyka po dotknięciu zdjęcia zaskakuje i irytuje: ludzie chcieli powiększenia.",
        color: "Kolor przycisku nie ma związku z problemem: przycisk nie był źródłem frustracji.",
      },
    },
    traps: { distract: "korelacja ≠ przyczyna", buy: "zła interpretacja intencji", price: "hipoteza bez dowodu" },
    truth: "Martwe kliknięcia na głównym zdjęciu: ludzie chcą je powiększyć. Galeria z powiększaniem: ok. +20% dodań do koszyka.",
    reveal:
      "Na telefonie prawie 4 na 10 sesji mają martwe kliknięcie, głównie na zdjęciu świecy. Nagrania pokazują rozsuwanie palcami i podwójne dotknięcie: to gesty powiększania. Przy produkcie, którego nie da się powąchać ani dotknąć, zdjęcie z bliska zastępuje oglądanie w sklepie. Martwe kliknięcie to oczekiwanie, którego strona nie spełnia: najlepsza zmiana spełnia to oczekiwanie, zamiast je obchodzić.",
  },
  platnosc: {
    element: { best: "alert", ok: ["button"] },
    signal: { best: "rage" },
    hypothesis: "error",
    changes: {
      inline: { score: 30, uplift: 0.11 },
      mask: { score: 15, uplift: 0.06 },
      provider: { score: 0, uplift: 0 },
      bigbtn: { score: 0, uplift: 0.01 },
    },
    why: {
      element: {
        button: "Przycisk to miejsce objawu (tam są wściekłe kliknięcia), ale przyczyną jest komunikat błędu, którego nie widać.",
        payment: "Do operatora płatności klient w ogóle nie dochodzi: walidacja zatrzymuje go wcześniej.",
        delivery: "Wybór dostawy działa, nie ma przy nim sygnałów frustracji.",
        summary: "Na podsumowaniu nikt nie klika z frustracją, a wychodzą osoby, które już wybrały dostawę.",
      },
      signal: {
        dead: "Martwych kliknięć jest tu tyle, co zwykle. Wyróżniają się wściekłe kliknięcia: 19% sesji na telefonie.",
        excessive: "Przewijania jest na telefonie trochę więcej niż zwykle, ale to skutek uboczny. Najmocniej odstają wściekłe kliknięcia: 19% sesji przy normie 2%.",
        quickback: "Szybkich powrotów jest mniej niż zwykle: ludzie zostają i próbują zapłacić.",
        fold: "Do przycisku dociera prawie 90% osób. Niewidoczny jest komunikat nad ekranem, a mapa przewijania tego nie pokaże: widać to po wściekłych kliknięciach i na nagraniach.",
        volume: "Dużo kliknięć w przycisk zamówienia to nic dziwnego. Dowodem jest filtr „Wściekłe kliknięcia”: ponad połowa kliknięć w ten przycisk.",
        calm: "Wściekłe kliknięcia ma co piąta sesja na telefonie, a do płatności dochodzi mniej niż połowa osób.",
      },
      hypothesis: {
        blik: "Na komputerze ten sam BLIK działa, a wściekłych kliknięć jest tylko 3%. Nagrania pokazują, że klient nie dochodzi do płatności: błąd jest przed operatorem.",
        small: "Przycisk reaguje: na nagraniach dotknięcia trafiają, tylko wynik (komunikat) jest poza ekranem.",
        cost: "Koszt dostawy jest widoczny wcześniej, a wściekłe kliknięcia zaczynają się dopiero po dotknięciu przycisku.",
      },
      change: {
        mask: "Maska usuwa najczęstszy błąd (kod pocztowy), ale inne błędy (telefon, e-mail) nadal pojawiają się poza ekranem.",
        provider: "Zmiana operatora nic nie da: klient nie dochodzi do płatności. To kosztowna zmiana na podstawie opinii obsługi, nie danych.",
        bigbtn: "Większy przycisk nie pokaże komunikatu błędu.",
      },
    },
    traps: { blik: "obwinianie operatora płatności", small: "objaw zamiast przyczyny", cost: "hipoteza bez dowodu" },
    truth: "Komunikat o błędnym kodzie pocztowym wyświetla się na górze, poza ekranem telefonu. Błąd przy polu i przewinięcie do niego: ok. +11% zakupów.",
    reveal:
      "Wściekłe kliknięcia na „Zamawiam i płacę” to objaw, nie przyczyna. Walidacja odrzuca kod pocztowy bez myślnika i pokazuje komunikat na górze formularza: na komputerze widać go od razu, na telefonie jest kilkaset pikseli wyżej, poza ekranem. Klient widzi tylko, że „przycisk nie działa”, i pisze do obsługi, że BLIK się zepsuł. Zawsze sprawdzaj segment (telefon/komputer) i oglądaj nagrania, zanim uwierzysz w najprostsze wyjaśnienie.",
  },
  dostawa: {
    element: { best: "footer", full: ["price"] },
    signal: { best: "excessive" },
    hypothesis: "cost",
    changes: {
      near: { score: 30, uplift: 0.16 },
      menu: { score: 10, uplift: 0.02 },
      short: { score: 0, uplift: -0.01 },
      sticky: { score: 5, uplift: 0.01 },
    },
    why: {
      element: {
        desc: "Opis jest czytany normalnie, a ludzie przewijają za niego aż do stopki.",
        reviews: "Opinie nie mają sygnałów frustracji.",
        image: "Zdjęcie ma trochę martwych kliknięć, ale w normie dla sklepu.",
      },
      signal: {
        fold: "Link jest pod linią zgięcia, ale ludzie do niego docierają: dowodem jest nadmierne przewijanie i kliknięcia w link w stopce.",
        dead: "Martwych kliknięć jest mniej niż zwykle w sklepie.",
        rage: "Wściekłych kliknięć prawie nie ma: ludzie nie złoszczą się na element, tylko czegoś szukają.",
        quickback: "Szybkich powrotów jest tyle, co zwykle. Najmocniej odstaje przewijanie: 24% sesji na telefonie przy normie 6%.",
        volume: "Duża liczba kliknięć w link w stopce pomaga zgadnąć, czego ludzie szukają, ale sama nie mówi o problemie. Mówi o nim przewijanie tam i z powrotem.",
        calm: "Nadmierne przewijanie jest kilka razy powyżej normy, a do koszyka trafia mniej osób niż średnio w sklepie.",
      },
      hypothesis: {
        long: "Ludzie nie czytają opisu z nudów, tylko go przeskakują w drodze do stopki.",
        sample: "Nagrania to przykłady, ale 24% sesji z nadmiernym przewijaniem i 1300 kliknięć w link „Dostawa” to duża próba, nie kilka osób.",
        contact: "Na nagraniach ludzie otwierają „Dostawa i płatności”, nie „Kontakt”.",
      },
      change: {
        menu: "Link w menu skraca szukanie, ale nadal trzeba opuścić kartę, żeby poznać koszt.",
        short: "Krótszy opis nie odpowiada na pytanie o dostawę.",
        sticky: "Przyklejony przycisk ułatwia dodanie, ale klient nadal nie wie, ile zapłaci za dostawę.",
      },
    },
    traps: { long: "zła interpretacja przewijania", sample: "„za mała próba” mimo dużej próby", contact: "hipoteza bez dowodu" },
    truth: "Klienci szukają kosztu dostawy, który jest tylko w stopce. Informacja pod ceną: ok. +16% dodań do koszyka.",
    reveal:
      "Nadmierne przewijanie oznacza, że ktoś czegoś szuka. Mapa kliknięć pokazuje, czego: link „Dostawa i płatności” w stopce ma ponad pięć razy więcej kliknięć niż przycisk „Dodaj do koszyka”. Koszt dostawy to jedna z najczęstszych przyczyn porzucenia zakupu, więc powinien być tam, gdzie klient podejmuje decyzję: przy cenie. Nagrania pokazują też próg darmowej dostawy: informacja o nim może podnieść wartość koszyka.",
  },
  tiktok: {
    element: { best: "hero", ok: ["tiles"] },
    signal: { best: "quickback" },
    hypothesis: "match",
    changes: {
      banner: { score: 30, uplift: 0.28 },
      footer: { score: 10, uplift: 0.04 },
      stop: { score: 0, uplift: 0, untestable: true },
      story: { score: 0, uplift: -0.02 },
    },
    why: {
      element: {
        tiles: "Ceny bez rabatu potwierdzają problem, ale pierwsze, co widzi osoba z reklamy, to baner bez obiecanej promocji.",
        nav: "Wyszukiwarka to próba ratunku: ktoś szuka rabatu, którego nie ma na stronie.",
        about: "Do sekcji „O marce” dociera mniej niż 1/3 osób: wychodzą wcześniej.",
        footer: "Do stopki dociera ok. 1/5 osób z reklamy.",
      },
      signal: {
        dead: "Martwych kliknięć jest mniej niż zwykle w sklepie.",
        rage: "Wściekłych kliknięć prawie nie ma: ludzie się nie złoszczą, tylko od razu wychodzą.",
        excessive: "Przewijania jest mniej niż zwykle: ludzie nie szukają długo, wracają po kilku sekundach.",
        fold: "Baner i ceny prawie wszyscy widzą bez przewijania. Kłopot w tym, czego na nich nie ma: obiecanego rabatu.",
        volume: "Najwięcej kliknięć zbierają produkty i baner, ale to tylko popularność. Problem pokazują szybkie powroty: ok. 41% sesji na telefonie.",
        calm: "Szybkich powrotów jest pięć razy więcej niż zwykle, a zakupów prawie nie ma.",
      },
      hypothesis: {
        quality: "To ignoruje segment i dowody: ta sama strona sprzedaje ruchowi z Instagramu, a osoby z TikToka wychodzą po 6 s, szukając rabatu.",
        slow: "Strona ładuje się w 1,9 s, a na nagraniach ludzie ją oglądają, zanim wyjdą.",
        short: "To korelacja: krótkie wizyty nie powodują braku zakupów, oba wynikają z niespełnionej obietnicy.",
      },
      change: {
        footer: "Do stopki dociera ok. 1/5 osób z reklamy, więc większość nadal nie zobaczy kodu.",
        stop: "Wyłączenie reklamy to nie test zmiany na stronie: tracisz tani ruch, a problem jest na stronie, nie w kanale.",
        story: "Dłuższa strona nie pokaże rabatu, po który przyszli ludzie.",
      },
    },
    traps: { quality: "pomija segment (źródło ruchu)", slow: "hipoteza bez dowodu", short: "korelacja ≠ przyczyna" },
    truth: "Reklama obiecuje −20%, a strona go nie pokazuje. Baner z tym samym hasłem i kodem: ok. +28% dodań do koszyka z TikToka.",
    reveal:
      "Szybki powrót to sygnał: „to nie to, po co przyszedłem”. 46% osób z reklamy TikTok wraca po kilku sekundach, a z Instagramu tylko 9%: problem dotyczy jednego źródła ruchu, więc szukaj go w tym, co to źródło obiecuje. Reklama mówi „−20%”, strona mówi „Zimowa kolekcja” i pokazuje pełne ceny. Zgodność przekazu (to samo hasło, ta sama oferta, to samo zdjęcie) to podstawa stron docelowych reklam.",
  },
  newsletter: {
    element: { best: "newsletter", ok: ["hero"] },
    signal: { best: "fold" },
    hypothesis: "fold",
    changes: {
      up: { score: 30, uplift: 0.65 },
      popup: { score: 10, uplift: 0.4 },
      bigger: { score: 0, uplift: 0.04 },
      color: { score: 0, uplift: 0.01 },
    },
    why: {
      element: {
        hero: "Wysokie zdjęcie spycha formularz w dół, ale problemem do rozwiązania jest miejsce formularza.",
        tiles: "Bestsellery działają: to najczęściej klikany element na telefonie.",
        nav: "Menu nie ma sygnałów frustracji.",
        reviews: "Opinie są pod formularzem i nie mają z nim związku.",
      },
      signal: {
        volume: "Najjaśniejsza plama to bestsellery i zdjęcie, a one działają. Tu liczy się, ile osób w ogóle zobaczyło formularz.",
        calm: "Sygnałów frustracji rzeczywiście nie ma, ale lejek nie jest dobry: na telefonie 70% osób nie widzi formularza.",
        dead: "Martwych kliknięć prawie nie ma: elementy strony działają.",
        rage: "Wściekłych kliknięć nie ma: nikt się nie złości, bo mało kto widzi formularz.",
        excessive: "Przewijanie jest w normie. Większość osób po prostu nie dochodzi tak nisko.",
        quickback: "Szybkich powrotów jest tyle, co zwykle w sklepie.",
      },
      hypothesis: {
        average: "Średnia dla całej strony ukrywa segment. Na komputerze formularz widzi 88% osób, na telefonie 30%: problem dotyczy telefonów.",
        discount: "Osoby, które widzą formularz, zapisują się równie często na obu urządzeniach (ok. 5,5%): rabat działa.",
        mobile: "Ci, którzy na telefonie widzą formularz, zapisują się tak samo często jak na komputerze.",
      },
      change: {
        popup: "Okienko podnosi zapisy, ale też irytuje (więcej szybkich powrotów) i na komputerze naprawia coś, co działało.",
        bigger: "Większy rabat nie pomoże, jeśli 70% osób nie widzi formularza.",
        color: "Kolor przycisku nie ma znaczenia dla osób, które nie doszły do formularza.",
      },
    },
    traps: { average: "średnia ukrywa segment", discount: "hipoteza bez dowodu", mobile: "uogólnienie zamiast danych segmentu" },
    truth: "Na telefonie formularz widzi tylko ok. 30% osób. Przeniesienie go pod zdjęcie: ok. +65% zapisów na telefonie.",
    reveal:
      "Tu nie ma frustracji: nikt się nie złości, bo nikt formularza nie widzi. Mapa przewijania na telefonie pokazuje, że do formularza dociera ok. 30% osób, a na komputerze 88%. Lejek mówi resztę: z tych, którzy go zobaczyli, zapisuje się ok. 5,5% na obu urządzeniach. Element, który działa, ale jest za nisko, potrzebuje innego miejsca, a nie większego rabatu. Zawsze porównuj telefon i komputer osobno.",
  },
  baner: {
    element: { best: "none" },
    signal: { best: "calm" },
    hypothesis: "popular",
    changes: {
      skip: { score: 30, uplift: 0, skip: true },
      remove: { score: 0, uplift: -0.06 },
      recolor: { score: 0, uplift: 0 },
      carousel: { score: 0, uplift: -0.03 },
    },
    ghost: "remove",
    why: {
      element: {
        hero: "Baner ma najwięcej kliknięć, bo jest największy i najwyżej, a do tego prowadzi do kolekcji, która sprzedaje najlepiej. Martwych i wściekłych kliknięć prawie nie ma.",
        tiles: "Bestsellery działają: kliknięcia są zamierzone, sygnały frustracji w normie.",
        nav: "Menu nie ma sygnałów frustracji.",
        footer: "Stopka nie ma sygnałów frustracji.",
      },
      signal: {
        volume: "Jasna plama pokazuje tylko, gdzie ludzie klikają, nie czy coś jest źle. Sprawdź filtry martwych i wściekłych kliknięć oraz lejek.",
        dead: "Martwych kliknięć jest mniej niż zwykle w sklepie.",
        rage: "Wściekłych kliknięć jest mniej niż zwykle w sklepie.",
        excessive: "Przewijanie jest w normie: ludzie znajdują to, czego szukają.",
        quickback: "Szybkich powrotów jest tyle, co zwykle w sklepie.",
        fold: "Baner jest na samej górze i widzą go wszyscy.",
      },
      hypothesis: {
        steal: "To korelacja: baner i bestsellery nie konkurują, osoby z banera kupują częściej niż średnio.",
        angry: "Liczba kliknięć to nie frustracja. Filtr „Wściekłe kliknięcia” na banerze jest prawie pusty.",
        sample: "Jedno nagranie to anegdota, a nie dowód. Na tysiącach sesji baner ma konwersję 3,4% przy średniej 2,1%.",
      },
      change: {
        remove: "Usunięcie banera odcina najlepiej sprzedające wejście do kolekcji: w teście wyszłoby gorzej albo bez różnicy, a test zabrałby miejsce pilniejszym sprawom.",
        recolor: "Zmiana koloru działającego elementu to test bez hipotezy: w najlepszym razie nic nie zmieni.",
        carousel: "Karuzele rozpraszają, a kolejne slajdy ogląda mało osób.",
      },
    },
    traps: { steal: "korelacja ≠ przyczyna", angry: "intensywność ≠ problem", sample: "jedno nagranie jako dowód" },
    truth: "Baner działa: kliknięcia są zamierzone, a osoby z banera kupują częściej niż średnio. Nie ma czego testować.",
    reveal:
      "Mapa kliknięć pokazuje popularność, nie problem: największy element na górze strony zawsze będzie najjaśniejszy. Zanim coś zmienisz, sprawdź trzy rzeczy: czy kliknięcia są martwe albo wściekłe, czy nagrania pokazują frustrację i czy lejek z tego elementu jest słaby. Tu wszystkie trzy mówią „działa”. Czas na testy jest ograniczony (jeden test naraz, trzy tygodnie do świąt), więc dobry analityk umie też powiedzieć: tego nie ruszamy, testujemy coś pilniejszego.",
  },
};
