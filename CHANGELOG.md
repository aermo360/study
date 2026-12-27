# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), wersjonowanie: SemVer.

## [0.98.0] - 2026-12-27

Migracja 0030 (tylko dodaje kolumny).

### Added
- Dane studentów znikają po 6 miesiącach bez aktywności: nicki i imiona zmieniają się w „Gracz 12”, a czat, wgrane pliki i własne teksty są usuwane. Punkty i oceny zostają. Informacja o tym jest przy dołączaniu do gry i na początku testu.
- Kopia bazy trafia codziennie, zaszyfrowana, na drugi serwer. Nieudana kopia albo wysyłka daje alert na Telegramie.

### Fixed
- Kopia bazy sprawdza, czy zrzut jest kompletny. Wcześniej ucięty zrzut wyglądał jak udany.

## [0.97.0] - 2026-12-27

### Added
- Notatki do 57 slajdów w prezentacjach 1–3 i `sma-cw-1`.

### Changed
- Prezentacje o reklamie, SEO i analityce: 36 drobnych poprawek faktów, rachunków i odesłań. Czasy na kartach zadań zgadzają się z grą.
- Tekst w makietach na slajdach ma co najmniej 16 px.

### Fixed
- Testy: wpisane 0 punktów zostaje zerem, a odpowiedź „nie Chrome” nie przechodzi jako „Chrome”.
- Listy źródeł i długie zdania nie wychodzą już poza slajd.

## [0.96.0] - 2026-12-27

Migracja 0029 (indeksy).

### Added
- Menedżer tagów: przycisk „Zacznij od nowa” i szablon Clarity.
- Symulatory: gdy druga karta zapisała nowszą wersję, można jednym kliknięciem wrócić do swojej.
- Wyścig wariantów i Detektyw: panel oznacza odpowiedzi oddane po odsłonięciu rundy.

### Changed
- Symulator kampanii: UTM wpisane w adres się liczą, wyłączona grupa nie blokuje publikacji, częściowe naprawy dają częściowe punkty, a koszt zlecenia w Google jest bliski celowi z briefu.
- Wojna agencji: brakująca kampania w finale liczy się jako 0% przy premii, a usługi bez efektu są bezpłatne. Premia „klient poleca” jest widoczna u gracza, w panelu i w CSV.
- Automatyzacje: `round()` działa jak w Make, a za długi tekst ma jasny komunikat.
- Gry HTML i SEO: więcej poprawnych rozwiązań przechodzi, puste elementy już nie. Klikanie wszystkiego w jedną stronę daje 0 punktów.
- Statystyki pomijają wyrzuconych graczy, a wyrzucony gracz nie wejdzie z tej samej przeglądarki pod nowym nickiem. Przywraca go odznaczenie „wyrzucony” w panelu.

### Fixed
- Równoczesne zakupy i publikacje w Wojnie agencji nie dają ujemnej kasy ani podwójnych rozliczeń.
- Numer opcji w danych gry nie zdradza poprawnej odpowiedzi.
- Zerwane połączenie w każdej grze daje komunikat zamiast ciszy.
- Zmiana nazwy zmiennej w Menedżerze tagów obejmuje tabele i adresy.

### Security
- Wysyłany plik jest czytany tylko do limitu, także gdy przeglądarka nie poda rozmiaru.

## [0.95.0] - 2026-12-27

### Security
- Notatki prelegenta i poprawne odpowiedzi do quizów nie trafiają już do przeglądarki studenta. Notatki widzi tylko zalogowany właściciel prezentacji, a odpowiedź do quizu przychodzi z serwera po kliknięciu.

### Changed
- Symulatory (kampanie, tagi, automatyzacje, treści): liczy się najlepsza publikacja. Słabsza poprawka nie odbiera punktów.
- Rundy optymalizacji: 30 punktów za spokojne zmiany rośnie razem z zyskiem.
- Wojna agencji: zysk klienta liczy się tylko w ramach budżetu z briefu (10% tolerancji).
- Bonus drużyny za świat i bossa zależy od osób obecnych w chwili ukończenia. Spóźniony gracz go nie odbiera.
- Po zalogowaniu wracasz na stronę, z której przyszło logowanie, także na slajd w oknie prelegenta.

## [0.94.0] - 2026-12-27

Migracja 0028 (Wojna agencji).

### Changed
- Wyścig wariantów i Detektyw: liczby na mapach, w lejku i pulpicie zgadzają się ze sobą, a kolejność odpowiedzi jest inna u każdego gracza.
- Ocena treści sprawdza fakty i powtórzenia, więc tekst bez treści nie dostaje już wysokiej oceny.
- Testy: warianty odpowiedzi rozdziela tylko znak „|”. Ukośnik jest częścią odpowiedzi („google / organic”).
- Prezentacje: FAQ w Google, indeksowanie mobilne, raport o funkcjach AI, aktualizacje 2026, statusy indeksowania i GA4 zgodne ze stanem na grudzień 2026. Blok 4 „Analityki marketingowej” ma dwa warianty na 90 minut.

### Fixed
- Wojna agencji, Menedżer tagów i Automatyzacje: poprawki oceny z audytu (E1, E3–E6, F1–F6, G1–G4).
- Gry HTML i SEO: w lukach pierwsza opcja nie jest już zawsze poprawna, a finał SEO czyta JSON-LD tak jak Google.
- Testy: czasy „1min20s”, „1h5min” i 1'20" są czytane poprawnie.
- Ponowny import planu nie kasuje własnych notatek, a CSV zarobków ostrzega o zajęciach bez stawki.
- Obraz Dockera: aplikacja może zapisać cache obrazków.

## [0.93.0] - 2026-12-27

### Security
- Po tej wersji każdy musi raz zalogować się ponownie. Sesja zależy od hasła, więc zmiana albo reset hasła wylogowuje wszystkie inne urządzenia.
- Logowanie: limit prób liczony na adres i konto. Obca osoba nie zablokuje już logowania wszystkim.
- Dołączanie do gry ma limit prób (240 na minutę z jednej sieci, wystarcza na całą salę).

### Added
- Ocena kampanii wykrywa ustawienia, które psują kampanię: zła domena, tekst bez treści, emisja przez godzinę na dobę, koszt docelowy albo stawka nie do osiągnięcia, zły język. Poprawna kampania ma tę samą ocenę co wcześniej.
- Limit kosztu, limit stawki, stawka ręczna i docelowy ROAS działają w Meta, TikToku, Reddicie i LinkedIn: za niska kwota przegrywa aukcje i nie wydaje budżetu (stan „Ograniczone przez stawkę”).

### Changed
- Rzutnik Symulatora kampanii, Menedżera tagów, Automatyzacji, SEO i treści, Wyścigu wariantów i Detektywa zajmuje cały ekran, bez menu panelu, i odświeża się bez migania.
- Ciemniejszy szary tekst w panelu i grach.
- Decki i podpowiedzi o reklamach zgodne ze stanem na grudzień 2026: Google bez wyboru języka i z budżetem całkowitym, budżet w górę najwyżej o 20% na raz, liczby Andromedy, reklamy polityczne w UE, Pangle niedostępny w Polsce.

### Fixed
- Test z linku przyjmuje odpowiedzi od całej sali naraz (wcześniej 8 na minutę z jednej sieci).
- Telefon: brief da się zamknąć, a edytory Meta, TikToka, Google i LinkedIn, Menedżer tagów i mapa Wojny agencji mieszczą się na ekranie.
- Google: „Sprzedaż” zamiast „Potencjalnych klientów” to pół punktów, tak jak mówi opis.
- Zadania z leadami: leadów nie jest już mniej niż klientów.
- LinkedIn: skasowanie całego kierowania nie jest naprawą, a wąski wybór dokładnie z briefu nie traci punktów.

## [0.92.2] - 2026-12-27

### Security
- Ocena prac w Menedżerze tagów, Automatyzacjach oraz SEO i treściach ma twardy limit czasu (1,5 s) i nie zatrzyma już serwera. Po przekroczeniu limitu ta osoba czeka minutę, reszta gra dalej.
- Menedżer tagów: zmienne, które rozdmuchują tekst, nie zużywają całej pamięci.
- Automatyzacje: pętla albo podwójne połączenie między modułami kończy przebieg po 4000 krokach z czytelnym komunikatem.
- SEO i treści: długi ciąg nawiasów w tekście liczy się liniowo.

### Added
- Raport z pełnego audytu aplikacji: `AUDIT-2026-12.md`.

## [0.92.1] - 2026-12-27

### Security
- Next.js 16.3.5 → 16.5.3, zod 4.6.5 → 4.6.7 oraz sharp i source-map-js z poprawkami bezpieczeństwa: m.in. zdalne wykonanie kodu przez optymalizację obrazów (GHSA-2464-fhr4-w9xw) i zablokowanie serwera żądaniem do server action (GHSA-p3m5-59mp-jv5r).

## [0.92.0] - 2026-12-20

### Added
- Zakładka „Testy” w panelu: testy z odpowiedziami do wpisania (liczba, czas, tekst, lista, pytanie otwarte), publiczny link `/t/<id>` bez logowania i bez limitu czasu, z imieniem osoby. Odpowiedzi zapisują się w przeglądarce jako szkic, przed wysłaniem jest przegląd, a po wysłaniu ten sam link pokazuje własne odpowiedzi i wynik, gdy prowadzący go odsłoni.
- Klucz jako zakres („od–do”, także dla czasu, np. 1 min – 1 min 30 s), lista akceptowanych wariantów albo pozycje listy z punktami częściowymi; pytania bez klucza i otwarte oceniane ręcznie (✓, ½, ✗). Zmiana klucza przelicza wszystkie wyniki.
- Statystyki dla prowadzącego: średni wynik i mediana, odsetek poprawnych na pytanie, najczęstsze odpowiedzi z przyciskiem „Uznaj” (dopisuje odpowiedź do klucza), rozrzut liczb i czasów, użyte podpowiedzi, eksport CSV.
- Podpowiedzi „Gdzie to znaleźć?”: dymek ze ścieżką w menu i makietą ekranu GA4 z zaznaczonym raportem, zakresem dat, wymiarem i kolumną (rysunek, nie zrzut ekranu). Można je wyłączyć dla całego testu.
- Szablon „Detektyw w GA4: konto demo”: 22 pytania z konta demo GA4 (bez dwóch powtórek i bez pytania o słowo kluczowe, którego GA4 nie pokazuje), każde z podpowiedzią.

### Changed
- Migracja `0027_tests`: tabele `tests` i `test_submissions`; dla konta właściciela zakłada test „Detektyw w GA4: konto demo”.

## [0.91.0] - 2026-12-20

### Added
- Gra „Detektyw z mapą cieplną” (paczka `clarity`): symulowany panel w stylu Microsoft Clarity dla sklepu Lumi (mapy kliknięć i przewijania, sygnały frustracji, nagrania sesji jako osie czasu, lejek). Sześć spraw, w każdej diagnoza (element i sygnał), hipoteza, zmiana do testu i symulowany wynik testu A/B. Szósta sprawa to pułapka, w której najlepiej nie testować. Prowadzący otwiera sprawy po kolei, pokazuje omówienie z wyborami klasy na rzutniku, ma kartę „Analityka diagnoz” i eksport CSV. Tylko po polsku.
- „Analityka marketingowa”: slajd „Gra · Detektyw z mapą cieplną” w części o Clarity (119 slajdów).

### Changed
- Migracja `0026_clarity`: tabele `clarity_plays` i `clarity_session_config`, gra `clarity` w CHECK `game_sessions_game`.

## [0.90.0] - 2026-12-20

### Added
- Symulator Menedżera tagów: zadanie „Formularz kontaktowy jak w WordPressie” (`gtm-contact-lumi`). Nowa strona Lumi `/kontakt` z formularzem w stylu Contact Form 7, który wysyła się w tle: przy błędzie walidacji wypycha `wpcf7invalid`, przy wysłaniu `wpcf7mailsent`, w obu przypadkach `wpcf7submit` i Przesłanie formularza. Ocena sprawdza, że generate_lead liczy tylko wysłane wiadomości, nie newsletter ani zamówienie, i ma parametr form_id.
- Symulator Menedżera tagów: tag „Microsoft Clarity - Official” z galerii szablonów, zakładka Clarity w podglądzie i zadanie „Microsoft Clarity tylko po zgodzie na analitykę” (`gtm-clarity-lumi`): wczytanie raz na każdej stronie po zgodzie, także na stronie, na której kliknięto zgodę (reguła consent_update), nigdy po odmowie.
- Zestaw zadań „Analityka marketingowa” (`am-dzien`) w panelu gry.
- „Analityka marketingowa”: slajdy „Zadanie 5 · Formularz jak w WordPressie” i „Zadanie 6 · Clarity tylko po zgodzie” w bloku 4.

## [0.89.1] - 2026-12-20

### Added
- „Analityka marketingowa”: ćwiczenie „Detektyw w GA4” po bloku 2: 23 pytania prowadzącego do konta demo GA4 w pięciu kartach (odbiorcy, pozyskiwanie, zaangażowanie, sprzedaż, technologia) i slajd z omówieniem „Gdzie czego szukać”; w notatkach raporty z odpowiedziami i pułapki (słowo kluczowe tylko w Search Console, porzucenia w lejku a współczynnik odrzuceń).

## [0.89.0] - 2026-12-20

### Added
- Prezentacja „Analityka marketingowa · Cały dzień” (`analityka-marketingowa`, folder „Analityka marketingowa”, skórka WSB): 4 bloki po 90 min w jednym decku. Teoria analityki, GA4 z zadaniami na koncie demo, Google Tag Manager z zadaniami w symulatorze (slajdy złożone z istniejących decków) oraz nowy blok 4: strona testowa w WordPressie (TasteWP, GTM4WP, Site Kit, baner zgód z Consent Mode v2, Contact Form 7 jako generate_lead, ćwiczenie 40 min, sprawdzanie w podglądzie i DebugView), Microsoft Clarity (mapy cieplne, nagrania, sygnały frustracji, limity, zgody od 31.10.2025, ćwiczenie z szablonem GTM), od obserwacji do testu A/B, slajdy z wykładu o testach A/B, VWO jako Wingify (rodzaje testów, SmartStats, cennik bez darmowego planu, flicker) i narzędzia do ćwiczeń, w tym gra „Wyścig wariantów”.

## [0.88.0] - 2026-12-19

### Added
- Prezentacja „Nowoczesna administracja: administracja blisko obywatela” (`nowoczesna-administracja-4`, konto Mateusza, folder „Nowoczesna administracja”, skórka UO): 69 slajdów z PowerPointa przeniesione na układy Study, sześć działów (perspektywa mieszkańca, informacja i język, obsługa i jakość, dostępność, kanały i projektowanie usług, kierownik i dobre praktyki), 13 dyskusji w ramkach „Dyskusja · N min”, zadanie „Sprawdźcie stronę swojej gminy”, notatki prowadzącego w formacie Study (pojęcia: KPA art. 64 § 2, PJM/SJM/SKOGN, BIP, NIK, OECD, GOV.UK).

## [0.87.0] - 2026-12-15

### Changed
- Gry nie kończą się same: każda nowa gra (HTML, SEO, symulator kampanii, Menedżer tagów, automatyzacje, treści, Wyścig wariantów) jest bez limitu czasu, a w formularzu nowej gry nie ma już pola czasu. Grę kończy tylko „🏁 Koniec”, a nowy przycisk „↺ Otwórz grę ponownie” przywraca zakończoną grę.
- „Wojna agencji”: czas gry to teraz „Tempo rund” (rundy dalej zmieniają się z zegarem), a po czasie rund gra trwa w finale bez odliczania (zegar ∞).
- Komunikat po zakończeniu gry: „Prowadzący zakończył grę” zamiast „Czas minął”.
- Migracja `0025_games_unlimited` (dane): trwające, wstrzymane i czekające gry poza „Wojną agencji” dostają „bez limitu”; gry, którym czas minął bez „Koniec”, wracają do działania. Gier zakończonych przez prowadzącego nie zmienia.

### Added
- Symulator kampanii: zestawy „Meta: wszystkie zadania” i „Wszystkie zadania (wszystkie platformy)”; zniesiony limit 12 zadań w jednej grze. Finały „Wojny agencji” zostają do zaznaczenia ręcznie.

## [0.86.0] - 2026-12-12

### Added
- Gra „Wyścig wariantów” (paczka `abtest`, kurs Analityka social media): 7 rund testów A/B dla marki Lumi.
  - Każda runda: makiety wariantów (rolka, post, strona), typ na oko, potem dane. W wyścigu dzień po dniu: metryki narastająco z pasmem przedziału 95%, wskaźnik „szansa, że B jest lepsze” i jego historia, podział ruchu z testem chi², segmenty, tabela liczb, wydany budżet. Na koniec decyzja, pytania liczbowe i odsłona prawdy z linkiem do slajdu.
  - Rundy: haczyk rolki (krzywa utrzymania, klik w wykres), CTR kontra koszt zakupu, test A/A i podglądanie, segmenty i paradoks Simpsona, zły podział ruchu (SRM), metryka ochronna (darmowa dostawa), zmęczenie kreacji.
  - Dane deterministyczne z ziarna (sesja, gracz, runda), prawda i ocena tylko na serwerze. Punkty: typ, decyzja (połowa przy szansie poniżej 95% albo za krótkim teście), odpowiedzi, oszczędność budżetu; ranking drużyn.
  - Panel prowadzącego: otwieranie rund po kolei, odsłona wybranej rundy na rzutniku, analityka na żywo (ukończenia, trafne decyzje i typy, średni dzień zatrzymania, fałszywi zwycięzcy, mediana szansy przy stopie, rozkład decyzji i typów, histogram dni zatrzymania, intuicja kontra dane, trafność pytań, automatyczne punkty „Do omówienia”), tabela wyników graczy i eksport CSV.
  - Migracja `0024_abtest`: tabele `abtest_plays` i `abtest_session_config`, gra `abtest` w ograniczeniu `game_sessions_game`.
- Prezentacja „Analityka social media · Ćw. 3 · Wyścig wariantów: testy A/B” (`asm-cw-3`, 23 slajdy): metryka główna i ochronna, szum i przedział ufności, szansa na wygraną (próg 95%, w Meta 65% według poradników), zasady gry, omówienie każdej rundy z wykresem z tego samego silnika co gra, lejek i koszt zakupu, wielkość próby i MDE, test A/B w Meta, próbne rolki na Instagramie, lista kontrolna, zadanie „Plan testu dla marki”.
- Wykresy do slajdów `AbFigure` (przedziały, podglądanie, Simpson, lejek, krzywa utrzymania, zmęczenie kreacji) w tokenach `--uni-*`.

## [0.85.0] - 2026-12-12

### Added
- Prezentacja „Analityka social media · Ćw. 2 · Tagi u siebie, wywiad u konkurencji” (`asm-cw-2`, 26 slajdów, 2 × 90 min):
  - część 1: powtórka Menedżera tagów od wklejenia kontenera na stronę, zadanie „GA4 od zera” z dwoma krokami robionymi razem, „Zakup w GA4” dla szybszych;
  - część 2: wywiad o konkurencji z darmowych narzędzi: Biblioteka reklam Meta (dane UE z DSA: zasięg, wiek, płeć), TikTok Creative Center (Top Ads z regionem Polska, wykres sekunda po sekundzie), biblioteka reklam TikToka, Google Trends, analiza komentarzy z AI z kontrolą próbki; ćwiczenie „Karta marki” w parach.

### Changed
- Zadanie „GA4 od zera” (Lumi) zaczyna się od pustej strony: najpierw trzeba wkleić kod kontenera w widoku „Kod strony” (nowy krok i ocena „Kontener wklejony na stronę”, 35 min). Szablon strony i ocena instalacji są wspólne dla Szprychy i Lumi.

## [0.84.0] - 2026-12-10

### Added
- Skórka uczelni „Uniwersytet Opolski” (`uo`): logo UO, czerń i pomarańcz z logo (#ff9800 jako akcent, #e07b00 dla tekstu w kolorze marki, w trybie ciemnym #ff9800). Uczelnia dostępna też przy grupach i stawkach. Migracja `0023_seed_university_uo` (dopisuje uczelnię do słownika `universities`).
- Frontmatter prezentacji `uni:` ustawia domyślną skórkę, gdy adres nie ma `?uni=`.
- Prezentacja „Nowoczesna administracja: urząd jako organizacja” (`nowoczesna-administracja-3`, konto Mateusza, folder „Nowoczesna administracja”): 45 slajdów wykładu 60–75 min z notatkami prowadzącego, domyślnie w skórce UO.

## [0.83.0] - 2026-12-06

### Added
- Symulator kampanii: piąta platforma, LinkedIn (Menedżer kampanii po polsku, nazwy z polskiej pomocy LinkedIn, stan z grudnia 2026):
  - hierarchia Kampania → Grupa reklam → Reklama; cele w trzech grupach lejka (Świadomość marki; Odwiedziny witryny, Zaangażowanie, Wyświetlenia wideo; Generowanie potencjalnych klientów, Konwersje w witrynie), Kandydaci i Potencjalni kandydaci niedostępne;
  - kierowanie: lokalizacja (kraj, region, miasto) z rodzajem lokalizacji, język profilu, rozmiar i branża firmy, funkcja, stanowisko, poziom w hierarchii (LUB w atrybucie, I między atrybutami), minimum 300 członków; „Włącz rozszerzenie grupy odbiorców” i „Sieć odbiorców LinkedIn” domyślnie włączone jak w panelu;
  - reklama: pojedynczy obraz, karuzela, wideo; tekst wstępu (150 znaków widocznych, limit 3000), nagłówek (70 zalecane, limit 200), CTA po polsku; formularz generowania potencjalnych klientów (pola z profilu, do 12 pól i 3 pytań, wymagana polityka prywatności, potwierdzenie z linkiem); podgląd posta „Promowane”, formularza i potwierdzenia;
  - model: CPM ok. 125 zł, CTR ok. 0,45%, odsetek wypełnień formularza ok. 13% malejący z każdym polem; LinkedIn Insight Tag jako źródło konwersji; minimum 40 zł dziennie;
  - ocena: dopasowanie kierowania zawodowego, rozszerzenie grupy odbiorców, Sieć odbiorców LinkedIn, formularz; „Krok po kroku” dla LinkedIn.
- Zadania: „Kadrowo: leady B2B na LinkedIn” (brief, 30 min, 3 warianty budżetu) i „Napraw konto: BiuroLiczy na LinkedIn” (7 błędów, 20 min); zestaw „LinkedIn” w piaskownicy, oba w zestawie PWr PPC w bloku 4 (dla szybszych).
- Deck pem-ppc: blok 4 „TikTok, Reddit i LinkedIn”, temat 3 z 3 „LinkedIn” (kierowanie na stanowisko i firmę, reklama z formularzem na makiecie telefonu, rachunek kosztu leada, dwa domyślne przełączniki, pytanie A–D); okładka gry z zadaniami LinkedIn.
- Przekłady UA i RU wszystkich tekstów LinkedIn.

### Changed
- Migracja 0022: `ad_campaigns.platform` dopuszcza `linkedin`.

## [0.82.0] - 2026-12-06

### Changed
- Symulator Reddita zgodny z panelem z grudnia 2026 (pomoc Reddita):
  - pięć celów jedną listą, bez grup lejka: Awareness and consideration, Traffic, Sales, Lead generation, App promotion (zamiast Brand Awareness and Reach, Video Views, Conversions…); identyfikatory bez zmian, więc szkice i wzorce działają;
  - cele optymalizacji: „Landing Page Visits (beta)”, „6-second video views” zamiast „Reach”; w Sales nie ma już Landing page views; Lead generation tylko na stronie (formularze na Reddicie wygaszono);
  - zdarzenie „Page Visit” zamiast „View Content”, CTA „Get Quote” i „View More” oraz nowe Read More, Subscribe, Visit Store, Book Now;
  - „Automated targeting” zamiast „Expand targeting”, „Allow comments on Reddit post” zamiast „Allow comments”, typ posta „Free-form” zamiast „Text”;
  - lokalizacja tylko kraj albo region (bez miast), opisy wieku, kategorii specjalnej (housing, employment, credit), Cost cap (od 10.02.2027 bez Sales i Lead generation), długości wideo i proporcji obrazu (4:3);
  - słowa kluczowe działają tylko w EN/DE/FR/IT/ES/NL: ostrzeżenie przy polskich słowach, w briefach KlawiszLab, Smocza Kość i Filamentownia trafne są tylko angielskie rdzenie.
- Symulator TikToka:
  - zdarzenie „Zakup” zamiast „Ukończona płatność”, „Lead (potencjalny klient)” zamiast „Przesłanie formularza”;
  - umiejscowienie „TikTok Ad Network (dawniej Pangle)” z informacją, że ona i Global App Bundle nie działają przy kierowaniu na UE;
  - cele wideo: 6 sekund (skupione wyświetlenie) i 15 sekund zamiast 2 sekund;
  - ostrzeżenie, że w UE osoby 13–17 nie dostają reklam spersonalizowanych; opisy długości filmu (5–60 s), okna zachowań (7 lub 15 dni), kategorii specjalnych w USA i Kanadzie oraz tożsamości (konto TikTok od 2026).
- Krok po kroku, oceny, zadania „napraw konto” i decki (pem-ppc, sma-cw-3, sma-cw-5, konfiguratory-reklam) używają nowych nazw; przekłady UA i RU zaktualizowane.

## [0.81.0] - 2026-12-06

### Added
- Symulator kampanii: tryb „Krok po kroku” nad menedżerem reklam (Google, Meta, TikTok, Reddit; brief, napraw konto, rundy). Kroki w kolejności kreatora z nazwami pól jak w panelu i wskazówką, przycisk „Sprawdź postęp” pokazuje przy każdym kroku ✓ / ◐ / ○ z tej samej oceny co po publikacji (bez punktów i bez treści poprawek; w „napraw konto” tylko liczba poprawionych błędów). Po publikacji znaczniki wynikają z raportu. Działa też w piaskownicy prowadzącego.
- Testy: każda pozycja oceny należy do jakiegoś kroku, wzorcowe rozwiązanie zalicza wszystkie kroki, pusty szkic żadnego.

## [0.80.0] - 2026-12-06

### Added
- Gry bez limitu czasu: w formularzu „Nowa gra” pole „Bez limitu czasu” (domyślnie zaznaczone; nie dotyczy „Wojny agencji”, która liczy rundy z czasu gry). Zegar pokazuje „∞”, grę kończy przycisk „Koniec”.
- Panel gry: przycisk „♾️ Bez limitu” zdejmuje limit w trwającej grze, także gdy czas już minął.

### Changed
- Migracja 0021_game_unlimited: ograniczenie `game_sessions_duration` dopuszcza 0 (bez limitu) obok 5–720 minut.

## [0.79.1] - 2026-12-06

### Fixed
- Panele gier (Symulator kampanii, Menedżer tagów, automatyzacja, SEO i treści): po kliknięciu zestawu lista zadań od razu pokazuje nowe zaznaczenia, a wybrany zestaw jest wyróżniony (✓). Wcześniej zapis działał, ale checkboxy zostawały stare i wyglądało, jakby klik nic nie robił.

## [0.79.0] - 2026-12-06

### Added
- Slajdy: `PpcFunnel`, lejek od wyświetlenia do zakupu z liczbami na każdym etapie (deck pem-ppc, blok 1, zamiast schematu ze strzałkami).
- Menedżer tagów: zadanie „Piksel Meta: odsłona i zakup” ocenia też ścieżkę „Tylko analityczne”, więc zgoda analytics_storage zamiast ad_storage traci punkty.

### Changed
- Deck pem-ppc po audycie: około 40 poprawek treści i notatek (rachunek CPC i budżet Szybkiego Kranu, kurs i kwoty, Reddit z danymi za III kw. 2026, Performance Max, Consent Mode, TikTok Purchase, zdarzenia i nawiązania do zadań GTM), nowe pułapki (automatycznie stosowane rekomendacje, korekty sezonowości), test A/B na przykładzie reklamy Meta.
- Symulator kampanii: cel „Sprzedaż” zamiast „Potencjalni klienci” przy usłudze daje połowę punktów z jasnym komentarzem; Spark Ads z konta marki zamiast konta twórcy daje połowę punktów; struktura kampanii wymaga reklam dla każdej usługi z briefu; zasoby oceniane łagodniej (pełne punkty od 90% jakości); jaśniejsze komunikaty o słowach kluczowych w nagłówkach i liczbie nagłówków.
- Symulator kampanii: w rundach „bez nerwowych zmian” punkty tylko za faktyczne decyzje (pusta runda nie daje już premii).
- Menedżer tagów, zadania Szprychy: wzorce używają wbudowanej reguły „Wszystkie strony”; jaśniejsze kroki dla Purchase w Meta (Object Properties), dla podglądu z gclid (zgoda od razu na pierwszej stronie) i dla PageView przed zgodą; wskazówka o zakupie z Conversions API w zakładce Meta; komunikaty o wartości undefined i nazwie zdarzenia purchase małymi literami.
- Menedżer tagów, Piksel Meta: identyfikator wpisany na sztywno zamiast w stałej daje połowę punktów za identyfikator (jak w zadaniu z tagiem Google).

### Fixed
- Menedżer tagów: tag łączący konwersje dostaje połowę punktów, gdy jest dobrze ustawiony, a sama konwersja nie działa (wcześniej 0).
- Menedżer tagów UA/RU: przycisk banera po polsku jak na stronie („Akceptuję wszystkie”), „Створити”/„Создать” jak w panelu, nazwa szybkiego wyboru „Реклама Google (gclid)”.
- Symulator kampanii, TikTok: przełącznik Spark Ads da się włączyć także kliknięciem w etykietę.
- Symulator kampanii, Google: nagłówek dodany z klocków zaczyna się wielką literą, a nazwy miast też są pisane wielką literą.
- Wzorcowe teksty Szprychy (Meta) i Kropki (TikTok) zgodne z briefem.
- Slajdy PPC: makieta telefonu mniejsza, więc slajd nie jest już automatycznie pomniejszany; legenda obok czytelniejsza.

## [0.78.1] - 2026-12-06

### Changed
- Deck pem-llm: wykres ChatGPT bez słupka „1 mln po 5 dniach” (inna miara, przy tej skali niewidoczny); tytuł i podpis mówią wprost, co pokazują słupki.

### Removed
- Deck pem-llm: slajd z analogią „embedding jak opis mieszkania w ogłoszeniu” (32 slajdy).

## [0.78.0] - 2026-12-06

### Added
- Slajdy: makiety do dnia PPC (`components/slides/ppc.tsx`): `GoogleAdMock` (reklama w wynikach Google z ponumerowanymi zasobami i wariant „bez zasobów / z zasobami”), `RsaMix` (nagłówki i opisy składane w reklamy), `PhoneAd` (reklama w kanale Instagrama i na TikToku), `AbTest` (dwie wersje strony, podział ruchu, współczynnik konwersji i pewność wyniku), `DataLayerDemo` (strona podziękowania → `dataLayer.push` → zmienne w Menedżerze tagów → tagi).
- Menedżer tagów: trzy krótkie zadania na stronie Szprychy od pustego kontenera: „Tag Google na każdej stronie” (10 min), „Konwersja Google Ads: zakup” z tagiem łączącym (15 min), „Piksel Meta: odsłona i zakup” po zgodzie (15 min). Kroki, podpowiedzi i przekład UA/RU.

### Changed
- Deck pem-ppc przebudowany na pięć bloków (155 slajdów): 1 teoria PPC bez platformy (modele rozliczeń, aukcja, wskaźniki, ile wolno zapłacić) bez gry; 2 Google Ads z historią, pokazem w panelu i grą Szybki Kran; 3 Meta; 4 TikTok i Reddit (nowy temat o Reddicie); 5 konwersje i Menedżer tagów z warstwą danych i testem A/B na obrazku. Okładka gry po każdym bloku z nazwą gry i zadania. Pytania do sali tylko jako A–D.
- Symulator kampanii, zestaw „PWr PPC: cały dzień (bloki 2–4)”: zadania pogrupowane według nowych bloków (Google, Meta, TikTok i Reddit).
- Menedżer tagów: zestaw „PWr PPC, blok 5: Szprycha od podstaw” (trzy nowe zadania, dla szybszych Trzy platformy i Napraw kontener) zamiast „blok 4”.
- Mapa dnia PPC: pięć bloków.

### Removed
- Deck pem-ppc: AI Max, podsumowania bloków, karty ćwiczeń, omówienia błędów i powtórzenia z bloku „Kampania, która zarabia”.

## [0.77.0] - 2026-12-05

### Added
- Slajdy: komponent `GrowthChart` (słupki wzrostu w czasie, kolory z tokenów `--uni-*`).
- Deck pem-llm (33 slajdy): wykres użytkowników ChatGPT od startu (milion po 5 dniach, potem użytkownicy tygodniowo do 1,2 mld we wrześniu 2026, źródła w notatkach); tabela „Ile wyszukiwań robi które AI” (Tryb AI w Google, ChatGPT darmowy i myślący, Perplexity); pięć slajdów o embeddingach z decku o AI (towarzystwo słów, lista liczb, analogia z mieszkaniem, podobieństwo, mapa znaczeń) przed porównaniem akapitów Szprychy; slajd „Dlaczego wyświetleń w AI prawie nie da się zmierzyć”.

### Changed
- Deck pem-llm: rozbijanie pytania opisane osobno dla każdego AI (ChatGPT zwykle robi 1–2 wyszukiwania albo żadnego); Search Console opisane zgodnie ze stanem z grudnia 2026 (osobny raport AI, bez zapytań); mit „trzeba pisać osobno dla AI” zamiast hasła „pisz dla AI, nie dla ludzi”.

### Removed
- Deck pem-llm: lista kontrolna i końcowe zadanie.

## [0.76.0] - 2026-12-05

### Changed
- Deck pem-ppc przebudowany według lekcji z dnia SEO (162 slajdy zamiast 70): ciąg dalszy opowieści o Szprysze („SEO zadziała za kilka miesięcy, sezon jest w marcu”), mapa dnia z czterema blokami, okładki bloków i tematów, okładki pokazów na żywo (Planer słów kluczowych, Centrum przejrzystości reklam, raport haseł w piaskownicy, Biblioteka reklam Meta, TikTok Creative Center, podgląd w Menedżerze tagów), historia PPC i prawdziwe dane z Ahrefs, jedno ćwiczenie na blok (1 Szybki Kran, 2 rundy, 3 Szprycha: Black Friday, 4 Trzy platformy w GTM) z kartą, wejściem i omówieniem. Rachunki Szprychy spójne między blokami (sufit popytu na frazy serwisu, ROAS a ROI). Bez slajdów o prowadzącym.
- Slajdy: kod w pasiastych wierszach tabel ma białe tło z ramką (wcześniej zlewał się z wierszem).

## [0.75.0] - 2026-12-05

### Added
- Deck pem-llm „Teksty, które cytuje AI” (27 slajdów, ok. 28 min, folder PWr, między dniem SEO a PPC): jak AI wybiera źródła (RAG, query fan-out, porównanie fragmentów), jak pisać fragmenty do cytowania (odpowiedź na początku, wyniki badania GEO, encje, formaty, przed i po na akapicie Szprychy), wzmianki o marce i boty AI, pomiar w GA4 i Search Console, pokaz Ahrefs Brand Radar, mity i lista kontrolna. Liczby ze źródłami w notatkach. W pem-seo notatka przy „Wyszukiwanie z AI” wskazuje rozszerzenie.
- Menedżer tagów: zestaw „PWr PPC, blok 4: trzy platformy + naprawa kontenera”.

## [0.74.0] - 2026-12-05

### Changed
- Symulator reklam, zestaw „PWr PPC: cały dzień (ćwiczenia 1–3)”: jedno ćwiczenie na blok (1 Szybki Kran, 2 Szybki Kran: rundy, 3 Szprycha: Black Friday) i zadania „dla szybszych” (Lekki Karton, AGD Medyk, Knot). Lista zadań studenta jest pogrupowana blokami dnia z nazwami jak na mapie dnia w decku, zadania dla szybszych mają przerywaną ramkę. Inne zestawy wyglądają jak dotąd.
- Mapa dnia w slajdach (`DayMap`) przyjmuje `day="ppc"`: cztery bloki dnia PPC.

## [0.73.0] - 2026-12-05

### Added
- Symulator SEO i treści: ćwiczenie 1b „Kampania w Pomelli” (ok. 15 min, blok 1, obok „Brief i artykuł”). Student wpisuje adres strony, swoje polecenie i poprawkę oraz wgrywa zrzut Business DNA i kreację. Obrazki są zmniejszane w przeglądarce do JPG (do ok. 1 MB), a serwer sprawdza typ po bajtach, gracza i zadanie. Ocena liczy tylko pliki naprawdę wgrane przez gracza.
- Panel gry: karta „Pliki z Pomelli” z miniaturami plików wszystkich studentów; podgląd pracy pokazuje pliki w pełnym rozmiarze. Piaskownica trzyma pliki tylko w karcie przeglądarki.
- Migracja 0020_content_files: tabela `content_files` (bajty obrazków w bazie, kasowane razem z grą i graczem).

### Changed
- Zestawy „PWr: cały dzień” i „Blok 1” zawierają ćwiczenie 1b.
- Deck pem-seo (201 slajdów): okładki tematów w każdym bloku (nowy layout `Topic`: „Blok N · temat k z M” z mapą tematów bloku, bez osobnego odcinka na pasku postępu); okładki pokazów na żywo „Google Pomelli” (po „Jak brzmi Szprycha”) i „Google Antigravity”; karta ćwiczenia 1b; treści poza SEO jako blok 5 „Treści poza SEO i z AI” (mapa dnia z 5 blokami), do niego przeniesione „Artykuł z AI” i „Treści z AI: prawa, oznaczanie i prawda”; Genie przed Flow; slajd o indeksowaniu z operatorem `site:szprycha.pl`; bez wzmianek o wyłączonym Flow na kontach uczelnianych; „Bitwa o TOP 1” bez gry drużynowej.

## [0.72.0] - 2026-12-05

### Changed
- Symulator SEO i treści, poprawki wyglądu: pogrubione nagłówki kart, sekcji, okien i listy zadań; etykiety pól i punkty audytu wyraźniejsze; w podglądzie strony w telefonie nagłówki i pogrubienia wyglądają jak na prawdziwej stronie (wcześniej H1 i H2 miały zwykłą grubość, co psuło „Test 5 sekund”).
- Pasek z firmą: opis zadania w jednej linii, „Sprawdź postęp” i „Oddaj do oceny” zawsze obok siebie (wcześniej „Oddaj” spadało pod spód).
- „Sprawdź postęp” w pasku otwiera panel kroków z wynikiem (wcześniej sprawdzał bez widocznego efektu).
- Zadania na kartach: dłuższe odpowiedzi jako lista z kółkiem wyboru zamiast poszarpanych przycisków; karty opinii bez powtórzonego tytułu (gwiazdki i autor w nagłówku); zaznaczona karta z zieloną ramką; krótsza etykieta „Rozbuduj treść i linki wewnętrzne (pozycja 8–20)”.

## [0.71.0] - 2026-12-05

### Changed
- Gra „SEO i treści” na dzień PWr: jedno ćwiczenie na blok, numer ćwiczenia = numer bloku. 1 „Brief i artykuł” (45 min, wróciło), 2 „Frazy i intencje”, 3 „Optymalizacja podstrony” (dla szybszych „Wyniki w Google”), 4 „Lokalnie i pomiar” (opinie, wizytówki i Search Console w jednym zadaniu, 25 min), 5 Flow i Flow Music poza symulatorem.
- Zadania na kartach o lejku, PESO/ZMOT, kalendarzu, głosie marki, briefie i linkach nie są już w planie dnia ani w zestawach (zostają dostępne w starych grach).
- Lista zadań studenta pogrupowana blokami („Blok 1 · …”), na kartach etykieta „Ćwiczenie N”, zadanie dla szybszych z przerywaną ramką.
- Okno briefu: krótki opis, numerowane kroki zadania, reszta (wymagania, wskazówki) zwinięta pod „Więcej o zadaniu”.
- Panel gry: zestawy „PWr: cały dzień (ćwiczenia 1–4)” i narastające bloki 1–4, zadania podpisane numerem ćwiczenia.
- Deck pem-seo: ćwiczenia numerowane 1–5 zgodnie z blokami, „Brief i artykuł” z powrotem jako ćwiczenie bloku 1, karta ćwiczenia 4 z podziałem czasu na trzy części, mapa dnia z nowymi nazwami.

## [0.70.0] - 2026-12-04

### Changed
- Gra może trwać do 12 godzin (wcześniej 4); gra „SEO i treści” domyślnie trwa 480 minut, żeby jedna gra wystarczyła na cały dzień zajęć. Migracja 0019_game_duration poszerza ograniczenie `game_sessions_duration` do 5–720 minut.
- Zestawy blokowe w panelu gry „SEO i treści” są narastające (Bloki 1–2, 1–3, 1–4): przełączenie na kolejny blok nie zabiera studentom zadań z poprzednich.
- Zadania na kartach: „Sprawdź postęp” podpowiada tylko przy kartach z błędną odpowiedzią (puste karty są liczone), a podpowiedzi naprowadzają zamiast podawać odpowiedź. Klucz: SMS z rabatem przyjmuje SMOT albo bodziec, reklama w Google rozważanie albo decyzję; jednoznaczna karta z wyceną; etykieta „Przepisz title i opis” mówi o wysokiej pozycji i niskim CTR.
- Wyniki w Google: „fraza na początku tytułu” przyjmuje odmianę, interpunkcję i jedno słowo wtrącone („Rowery gravel”, „Sklep rowerowy we Wrocławiu”); wezwanie do działania rozpoznaje więcej czasowników (rezerwuj, dzwoń, odwiedź, poznaj…) i nie myli „sprawdzony” z „sprawdź”; etykieta długości podaje limity.
- Panel prowadzącego: podgląd zadań na kartach pokazuje wszystkie poprawne odpowiedzi i koloruje według nich (wcześniej poprawny drugi miesiąc w kalendarzu był czerwony).
- Dane Szprychy ujednolicone w symulatorze i decku: nazwa „Szprycha” bez dopisku, godziny 10–18, od 2012 roku, opinie 4,6, przegląd od 99 zł.
- Deck pem-seo po audycie: usunięte odwołania do dawnego zadania z artykułem, poprawione odwołania do bloków, FMOT zgodny z zadaniem, mapa fraz zgodna z symulatorem (gravel w sklepie), plan 90 dni z klastrem „Przegląd po zimie”, plan cięć dla bloków 2 i 4, kickery „Blok N · …” na wszystkich slajdach bloków, przejście do bonusu z grą.

### Fixed
- Panel „Kroki zadania” w symulatorze SEO i treści pokazywał opis z symulatora GTM („ścieżki po sklepie z kontenerem”).
- „Pokaż gdzie” w zadaniach na kartach wskazuje nagłówek sekcji zamiast środka długiej listy.

### Security
- Lista podstron do zadania „Frazy i intencje” jest w module bez klucza, więc kod przeglądarki nie zawiera już intencji i grup fraz.

## [0.69.0] - 2026-12-04

### Added
- Symulator SEO i treści: nowy typ zadań „na kartach” (decide) z obrazkami na kartach (wykres sezonowości, wizytówka, opinia, wiersz z Search Console, post) i podpowiedziami wskazującymi karty do poprawy; klucz odpowiedzi zostaje na serwerze.
- Dziewięć zadań na kartach dla Szprychy: momenty prawdy (ZMOT), lejek i kanały PESO, kalendarz sezonu, głos marki, brief do wyklikania, wizytówki i NAP, odpowiedzi na opinie, ocena linków, Search Console: od liczby do decyzji.
- Zadanie „Wyniki w Google dla 6 podstron” (snippets): title i opis z podglądem wyniku na żywo i sześcioma warunkami pod każdym podglądem.
- Zestawy zadań w panelu gry: cały dzień PWr (12 zadań) i osobno bloki 1–4; podgląd odpowiedzi studenta ze wzorcem w panelu prowadzącego.
- Deck pem-seo: slajd „Losowy internauta”, slajdy otwierające bloki (numer bloku i mapa dnia), przerwy między blokami, wejścia i karty ćwiczeń w symulatorze dla bloków 1–4.

### Changed
- pem-seo (173 slajdy): wyraźny podział na bloki (nadtytuł „Blok N · …” na każdym slajdzie), treści poza SEO (formaty, wideo, social, newsletter, recykling, Google Labs, Flow, Flow Music, Genie) przeniesione na koniec dnia razem z ćwiczeniem we Flow i Flow Music; brief przeniesiony do bloku 1; gra „Bitwa o TOP 1” jako bonus.
- Ćwiczenia: blok 1 to pięć zadań na kartach, blok 3 to podstrona i wyniki w Google dla 6 podstron (zamiast pisania artykułu), blok 4 to Zadanie D w symulatorze i ćwiczenie E we Flow.

## [0.68.0] - 2026-12-04

### Added
- Slajdy `PageAnatomy` (jedna podstrona Szprychy z ośmioma ponumerowanymi elementami, klik w legendzie podświetla element) i `GscMock` (makieta raportu Skuteczność z Search Console: kafelki włączają linie wykresu, tabela zapytań z wnioskiem).
- Deck pem-seo: definicja ZMOT, część „Treści z AI: nie tylko tekst” (Google Labs, Flow, Flow Music, Genie, zasady prawne, pokaz na żywo), warsztat po bloku 1 „Szprycha poza tekstem” (pięć krótkich zadań zamiast jednego dużego), slajd o NAP, pokaz Search Console, omówienia Zadań A i B po ćwiczeniach.

### Changed
- pem-seo (163 slajdy): oś czasu przed historiami, E-E-A-T przeniesione do bloku o Google, mapa fraz na slajdzie tylko jako wzór (pełna po ćwiczeniu), Zadanie C (brief i artykuł) przeniesione do bloku 3 razem z Zadaniem B, numery telefonu Szprychy spójne z ćwiczeniem.
- Symulator SEO i treści: czas zadań B i C 20 i 25 minut (razem jeden blok).

### Fixed
- PageRank na slajdzie: „Policz PageRank” mógł rzucić błąd, gdy pierwsza klatka animacji miała ujemny czas.

## [0.67.0] - 2026-12-04

### Added
- Nowe slajdy interaktywne: `DayMap` (mapa dnia z czterema blokami i ćwiczeniami), `SerpMock` (makieta strony wyników: reklamy, Przegląd od AI, mapa, wyniki organiczne, „Ludzie pytają też”, wideo, zakupy, wyniki rozszerzone; podpisy stref i podświetlanie kliknięciem), `ClusterMap` (klaster tematyczny na obrazku: strona filarowa, artykuły, linki w obie strony), `PageRankGraph` (prawdziwy PageRank liczony na oczach sali i „losowy internauta”).

### Changed
- Deck pem-seo (PWr, SEO i content marketing) napisany od nowa jako jedna opowieść o Szprysze: 150 slajdów, zaczyna od content marketingu (definicja, historia, PESO, lejek, formaty i kanały, kalkulatory z Google Antigravity, strategia), potem Google (dlaczego hegemon, założyciele i garaż Susan Wojcicki, PageRank, wizualizacja SERP, intencje, Ahrefs na prawdziwych danych, klastry), strona do czytania i zaufanie, lokalnie, AI i pomiar. Notatki kończą się przejściem do kolejnego slajdu.
- ScanDemo ma te same dane Szprychy co ćwiczenie (adres, ceny, 48 h, telefon).

## [0.66.0] - 2026-12-04

### Added
- Symulator SEO i treści (paczka gry „SEO i treści”, piaskownica /symulator/seo) na przykładzie Szprychy (serwis i sklep rowerowy we Wrocławiu), trzy zadania po ok. 45 min z krokami, podpowiedziami i „👉 Pokaż gdzie”:
  - „Frazy i intencje”: 30 fraz z wolumenem, trudnością, CPC i miniaturą wyników Google; intencje, klastry, podstrony (kanibalizacja), trzy priorytety.
  - „Optymalizacja podstrony”: ze ściany tekstu do strony do skanowania; title, opis, URL, nagłówki, akapity, lista, linki, alt, LocalBusiness zgodny z Profilem Firmy, upychanie fraz.
  - „Brief i artykuł”: brief z pytań „Ludzie pytają też”, artykuł z pokryciem tematu, czytelnością (FOG-PL), krokami, E-E-A-T i CTA.
- Wizualne podglądy: wynik w Google (desktop i telefon, ucinanie w pikselach), strona w telefonie, „Przed / Po”, „Test 5 sekund” (rozmycie zwykłego tekstu), „Wzorzec F”, audyt na żywo z wynikiem.
- Decki „Praktyczny e-marketing” (PWr): SEO i content marketing (pem-seo, 70 slajdów, 4 bloki po 45 min teorii + ćwiczenia, nowy interaktywny slajd ScanDemo „ściana tekstu kontra tekst do skanowania”) i Płatne kampanie reklamowe PPC (pem-ppc, 70 slajdów, ćwiczenia w symulatorze reklam i GTM).
- Preset „PWr PPC” w symulatorze reklam.
- Migracja 0018_content: tabele `content_workspaces` i `content_session_config`, gra „content”.

## [0.65.1] - 2026-12-02

### Added
- Symulator automatyzacji: wyjaśnienia błędów po ludzku (co się stało, jak naprawić) w wyniku przebiegu, w inspektorze modułu i przy włączaniu scenariusza, z przyciskami „👉 Pokaż gdzie” i „Otwórz ustawienia modułu”. Ostrzeżenie o filtrach, które nie przepuściły żadnego pakietu, i o scenariuszu kończącym się na wyzwalaczu; informacja o błędach obsłużonych ponowieniem.
- Wskazywanie palcem: pulsująca obwódka, animowana dłoń i dymek. „👉 Pokaż gdzie” przy każdym kroku zadania i przy błędach; przewodnik „Jak to działa?” (5 miejsc), sam przy pierwszym otwarciu symulatora w przeglądarce.
- Liczniki na filtrach po przebiegu (ile pakietów przeszło / ile dotarło), filtr bez przepustu na pomarańczowo.

### Changed
- Każde „Uruchom raz” jest widoczne: przycisk „Uruchom ponownie”, numer i godzina przebiegu, animacja baniek i przepływu po połączeniach, znacznik „wynik bez zmian”, gdy ten sam scenariusz daje ten sam wynik (model jest deterministyczny).
- Pusty prompt zgłaszany przed limitem API (spójniejsze komunikaty).
- Autozapis: po kilku nieudanych próbach (np. po aktualizacji symulatora) prośba o odświeżenie strony; szkic zostaje w przeglądarce i wraca po odświeżeniu.

## [0.65.0] - 2026-12-02

### Added
- Symulator automatyzacji z AI (w stylu Make): płótno z modułami, router i filtry na połączeniach (warunki „i”/„lub”), mapowanie `{{n.pole}}` z wyborem pól, pakiety i operacje, agregatory (liczbowy w grupach, tekstowy), obliczenia (`round(x; 2)`), arkusze, Slack, Gmail (wersja robocza / wysyłka), CRM, harmonogram, obsługa błędów (Ignoruj, Wznów z wartościami zastępczymi, Ponów), „Uruchom raz” z bańkami operacji, inspektorem wejścia i wyjścia oraz efektami (arkusze, Slack, skrzynka, koszt AI), włączanie scenariusza = publikacja do oceny. Wspólne z symulatorem GTM: brief, kroki z podpowiedziami i „Sprawdź postęp”, ocena pogrupowana krokami, autozapis.
- Symulowany model Gemini (bez API i kosztów), deterministyczny, ale reagujący na prompt jak prawdziwy: brak danych w prompcie, lista kategorii (dozwolone wartości w schemacie albo w treści), temperatura, przykłady (few-shot), Flash a Pro (koszt ×5), wstrzykiwanie poleceń (ochrona: instrukcja systemowa i ograniczniki), zmyślanie faktów i liczb, błąd 429.
- Cztery zadania dla sklepu „Ziarno”: zgłoszenia od klientów (55 min, 12 zgłoszeń widocznych i 8 ukrytych w ocenie), raport z kampanii w poniedziałek o 8:00 (35 min, liczy kod, pisze model), posty o nowościach (30 min, temperatura do kreatywnych tekstów, fakty z arkusza), napraw scenariusz stażysty (30 min, sześć błędów).
- Paczka gry „Automatyzacje z AI” (kod przez /gra, panel z presetem, postępy studentów, najczęstsze błędy z linkami do slajdów, rzutnik, CSV, podgląd scenariusza studenta), piaskownica prowadzącego /symulator/automatyzacje ze wzorcowymi rozwiązaniami.
- Migracja 0017_auto: tabele `auto_workspaces` i `auto_session_config`, gra „auto” w ograniczeniu `game_sessions_game`.

### Changed
- Deck „AI w marketingu · Zaj. 7” (28 slajdów): nowe slajdy pod symulator (pakiety i operacje, router i filtry, sześć zasad promptu w automatyzacji, wstrzykiwanie poleceń, liczy kod–pisze model, pakiety a rachunek, szkic zamiast wysyłki, obsługa błędów), pokaz symulatora i cztery zadania na 150 minut; agent w Antigravity jako zadanie dla szybszych.
- Autozapis obszaru roboczego wspólny dla symulatorów (`components/sim/useSimWorkspace.ts`); ocena w oknie raportu z opisem właściwym dla symulatora.

## [0.64.0] - 2026-11-29

### Added
- Symulator Menedżera tagów po ukraińsku i rosyjsku: przełącznik PL / UA / RU w pasku gry i piaskownicy, cały interfejs (edytory, Tag Assistant, odbiorniki, wersje, administracja), briefy, plany pomiaru, kroki, podpowiedzi, ocena i komunikaty serwera. Etykiety jak w prawdziwym GTM w danym języku. Sklepy Szprycha i Lumi zostają po polsku (ich teksty są w regułach i ocenie). Punkty nie zależą od języka; ocena w bazie po polsku, uczeń widzi ją w swoim języku.
- Zadanie „Piksel Meta dla Szprychy” zaczyna się od osadzenia kontenera: widok „Kod strony” (szablon sklepu), kod z Administracja → Zainstaluj Menedżera tagów z przyciskami „Kopiuj kod”, status na żywo (head / noscript). Bez kodu w sekcji head Tag Assistant pokazuje „Nie znaleziono kontenera”, tagi nic nie wysyłają, a ocena ma za instalację 10 pkt. Zakomentowany kod i cudzy identyfikator się nie liczą.
- Kroki zadania (po 7 w każdym scenariuszu): „Krok po kroku” w briefie, karta „Następny krok” na przeglądzie i panel „Kroki i podpowiedzi” z przyciskiem „Sprawdź postęp” (bez publikacji i punktów, maks. 10 razy na minutę, tylko w trakcie zajęć), „Co poprawić” przy niezrobionym kroku i podpowiedzią na żądanie.
- Ocena pogrupowana krokami: przy każdym kroku ✓ / ◐ / ✗ i punkty, pod nim pozycje z „Jak poprawić”.

### Fixed
- Szkice zadania z pikselem Meta zapisane przed tą wersją dostają szablon strony przy otwarciu.
- Licznik zmian w obszarze roboczym uwzględnia kod strony; zmiana języka nie pokazuje fałszywych zmian.

## [0.63.1] - 2026-11-27

### Security
- Symulator Menedżera tagów: wyrażenia regularne studentów sprawdzane przed oceną na serwerze (bez zagnieżdżonych kwantyfikatorów i odwołań wstecznych, maks. 200 znaków), wartości zmiennych ucinane do 2000 znaków, obszar roboczy maks. 200 KB i 10 wersji. Ocena kontenera, którego nie da się przejść, daje 0 zamiast błędu.
- CSV wyników: escapowanie wartości zaczynających się od tabulatora i CR.

### Fixed
- Silnik zgodny z GTM: warstwa danych łączy tablice po indeksach i zagnieżdża klucze z kropką; zmienne Click/Form trzymają ostatni element; selektor CSS tylko dla Click Element / Form Element; zmienna URL ze źródłem bez wartości daje undefined; tag łączący konwersje zapisuje gclid dopiero po zgodzie ad_storage.
- Walidacja przy „Prześlij”: błędne i niebezpieczne wyrażenia regularne, „Niektóre…” bez warunków, nieznane zmienne w zmiennych, usunięte reguły w grupie.
- Ocena: social_click na „Kliknięcie – wszystkie elementy” z warunkiem jest poprawny; generate_lead na wszystkich formularzach traci punkty; UTM wpisane od razu w adres i ukośnik na końcu są akceptowane; InitiateCheckout sprawdza wartość; kanały GA4 w kolejności reguł GA4 (Paid Other, formy domenowe).
- „Napraw GA4” bez ukrytego szóstego błędu; TikTok: zdarzenie Purchase (dawniej CompletePayment) i Lead na liście.
- Panel, rzutnik i CSV nie pobierają szkiców i wersji; publikacja z blokadą optymistyczną; kopia lokalna szkicu z kodem gry i nickiem.
- Decki sma-cw-6 i asm-cw-1: TikTok Purchase, Consent Mode (tryb zaawansowany i podstawowy), kanał przy `tiktok_ads`, reguła Paid Social, bilans czasu do 90 minut, drobne poprawki językowe. Raport: `AUDYT-gtm-2026-11-27.md`.

## [0.63.0] - 2026-11-27

### Added
- Prezentacja „Social media Ads · Ćw. 6 · Piksele i konwersje w Tag Managerze” (`/s/sma-cw-6`, 24 slajdy, 90 min): droga danych od kliknięcia do zakupu, zdarzenia Meta/TikTok/GA4, tag–reguła–zmienna, warstwa danych, piksel Meta w pięciu tagach, wartość z warstwy danych, deduplikacja piksel + Conversions API, zgoda (ad_storage), tryb podglądu, sześć typowych błędów, pokaz i trzy zadania w symulatorze.
- Nowy folder „Analityka social media” i prezentacja „Ćw. 1 · Pomiar: tagi, zdarzenia i UTM” (`/s/asm-cw-1`, 26 slajdów, 90 min, od zera): trzy źródła danych, metryki próżności i biznesu, źródło/medium/kanał, UTM i kanały GA4 dla social mediów, słownik UTM, zdarzenia i parametry, Tag Manager, tag Google, kliknięcia w linki do social mediów, generate_lead, lejek e-commerce, podgląd i DebugView, pokaz i cztery zadania w symulatorze.
- Najczęstsze błędy w panelu gry „Menedżer tagów” linkują do slajdów tych prezentacji.

### Changed
- Kreator UTM w symulatorze: neutralne podpowiedzi w polach (nie zdradzają odpowiedzi).

## [0.62.0] - 2026-11-27

### Added
- Gra „Menedżer tagów” (zakładka „Gra” → Nowa gra): studenci wchodzą kodem na `/gra`, każdy pracuje we własnym kontenerze, publikacja daje ocenę i punkty. Panel: presety („Social media Ads: piksele i konwersje”, „Analityka social media: UTM, GA4…”), wybór zadań, postępy studentów z podglądem kontenera, najczęstsze błędy z linkiem do slajdu, rzutnik bez rankingu, CSV z procentem, punktami i liczbą publikacji za każde zadanie.
- Migracja `0016_gtm`: tabele `gtm_workspaces` i `gtm_session_config`, gra „gtm” w `game_sessions`.

## [0.61.0] - 2026-11-27

### Added
- Symulator Menedżera tagów Google (piaskownica prowadzącego: `/symulator/tagi`, link w symulatorze kampanii). Wygląd zbliżony do GTM, bez logotypów:
  - obszar roboczy: tagi, reguły (z wbudowanymi „Wszystkie strony”, „Zdarzenie inicjujące”, „Inicjacja zgody”), zmienne wbudowane i użytkownika (warstwa danych, stała, URL ze źródłem, tabela przeglądowa), wstawianie {{zmiennych}}, przesyłanie wersji, wersje, administracja z kodem instalacji;
  - typy tagów: tag Google, zdarzenie GA4 (z danymi e-commerce), konwersja Google Ads, tag łączący konwersje, Facebook Pixel i TikTok Pixel (szablony z galerii), własny HTML (niewykonywany);
  - podgląd z Tag Assistantem: strona demo w przeglądarce (sklep rowerowy Szprycha, marka świec Lumi z blogiem i linkiem w bio, baner zgód), oś zdarzeń, tagi uruchomione i nie, sprawdzenie warunków reguł, zmienne, warstwa danych, zgoda, błędy oraz odbiorniki: GA4 DebugView ze źródłem i kanałem, Meta „Testuj zdarzenia” z deduplikacją piksel + Conversions API, TikTok, Google Ads;
  - 7 zadań: piksel Meta, napraw kontener, trzy platformy (Social media Ads) oraz linki UTM, GA4 od zera, zakup w GA4, napraw GA4 (Analityka social media). Ocena po zachowaniu kontenera na kilku ścieżkach (dwa zamówienia z różną kwotą, odmowa zgody, wejście z gclid).
- Etykiety do potwierdzenia na koncie prowadzącego (tłumaczenia, nie ze zrzutów): „Kliknięcie – wszystkie elementy / tylko linki”, „Przesłanie formularza”, „Głębokość przewijania”, operatory poza „równa się / zawiera / jest mniejsze niż / pasuje do wyrażenia regularnego”, „Raz na zdarzenie / Raz na stronę / Bez ograniczeń”, nazwy pól tagu GA4 i Google Ads, zakładki Tag Assistanta.

## [0.60.0] - 2026-11-25

### Added
- Prezentacja „Marka od zera: Ideogram i Recraft” (`/s/ai-marka-od-zera`, folder AI w marketingu): zajęcia na 2 × 90 minut, 31 slajdów.
  - Wykład około 20 minut: sześć elementów marki, rodzaje nazw i logo, łańcuch narzędzi, Ideogram i Recraft z darmowymi planami, polecenie na logo, pułapki AI, prawo autorskie a znak towarowy.
  - Zadanie w siedmiu etapach: produkt i pozycjonowanie, nazwa sprawdzona w TMview i domenie, logo w Ideogram z wektorem SVG w Recraft, mini brand book, opakowanie z mockupami i zdjęciami w Nano Bananie, wideo produktowe we Flow, premiera i pitch dla inwestora.
  - Losowanie kategorii z klientem, test pięciu sekund, głosowanie sali, kryteria oceny na 10 punktów.

## [0.59.0] - 2026-11-25

### Changed
- Prezentacja „Agencja w jeden dzień: Pomelli” (`/s/ai-pomelli`) rozbudowana na 2 × 90 minut, 30 slajdów. Zadanie ma teraz siedem etapów.
  - Blok 1: brief i DNA marki z personą i celem, strategia z Gemini jako adwokatem diabła, 6 postów.
  - Blok 2: „Mail od klienta”, czyli 6 kart ze zmianą do wprowadzenia; wideo, zdjęcia i grafika w Recraft; wersja polska; reklama z testem A/B i kalendarz publikacji w Arkuszach Google; prezentacje.
  - Nowe slajdy: role w agencji i wspólny folder, kontrola przed przerwą, kryteria oceny w 8 punktach.

## [0.58.0] - 2026-11-25

### Added
- Prezentacja „Agencja w jeden dzień: Pomelli” (`/s/ai-pomelli`, folder AI w marketingu): zajęcia na około 3 godziny, 23 slajdy.
  - Wykład około 30 minut: Google Pomelli, Business DNA, kampanie, Animate i Photoshoot, granice AI, prawo i etyka.
  - Narzędzia pomocnicze: Gemini, Nano Banana, Recraft (z ograniczeniami darmowego planu), Google Flow, Prezentacje Google.
  - Pokaz na żywo i zadanie w czterech etapach: DNA marki, kampania, wersja polska, prezentacja dla klienta.
  - Kryteria oceny na 10 punktów.

## [0.57.0] - 2026-11-23

### Added
- Dostęp do gier i symulatora dla innych kont: w panelu → „Konta” przycisk „Daj gry i symulator” (i „Zabierz…”). Konto z dostępem widzi zakładki „Gra” i „Symulator”: wszystkie gry (Bitwa o <body>, Bitwa o TOP 1, Symulator kampanii, Wojna agencji) i piaskownicę konfiguratorów reklam.

### Changed
- Gry należą do konta, które je założyło: lista gier, strona gry, rzutnik, podgląd kampanii i eksport CSV pokazują tylko własne gry; cudza gra daje 404. Grupę przy zakładaniu gry można wybrać tylko spośród własnych. Migracja `0015_game_owners`: `game_sessions.owner_id` (istniejące gry → właściciel aplikacji) i `users.can_games`.

## [0.56.0] - 2026-11-23

### Added
- Prezentacja „Obraz, wideo i muzyka z AI: Google Flow i Flow Music” (`/s/ai-obraz-wideo-muzyka`, folder AI w marketingu): wykład na 30–45 minut, 25 slajdów, z dwoma pokazami na żywo.
  - Jak działają modele dyfuzyjne i trzy media.
  - Ekosystem Google: Nano Banana, Veo, Lyria.
  - Polecenie obrazowe, generowanie a edycja, Nano Banana Pro.
  - Flow: tryby, polecenie ujęcia, kredyty, droga od pomysłu do spotu, ograniczenia.
  - Flow Music: możliwości, polecenie muzyczne, muzyka w marketingu.
  - Prawa, oznaczanie i SynthID.

## [0.55.0] - 2026-11-21

### Changed
- „Reklama w sieci · Wykład rozszerzony” (`/s/reklama-wyklad`) ma nowy storytelling i 101 slajdów zamiast 75.
  - Przez cały wykład przewija się sklep Kaptur z budżetem 10 tys. zł miesięcznie, a każda część zaczyna się pytaniem właściciela.
  - Doszło 13 slajdów z przykładem Kaptura:
    - modele rozliczeń;
    - poprawa wyniku jakości (pierwsza pozycja i kliknięcie tańsze o 2,50 zł);
    - porządek w danych;
    - podział budżetu na markę i sprzedaż;
    - konto Google Ads;
    - kampanie Meta;
    - wybór kanałów;
    - cztery koncepcje kreacji;
    - raport po miesiącu, w którym panele przypisują sobie więcej, niż sklep sprzedał;
    - test geograficzny;
    - plan na kwartał.
  - Po każdej części jest „Mapa reklamy” z jednym nowym punktem. Na koniec cała mapa zastąpiła „Siedem zasad”.

## [0.54.0] - 2026-11-21

### Added
- Prezentacja „HTML i CSS · Finał · Kreatywna powtórka” (`/s/html-final`, folder Podstawy HTML i CSS): ostatnie zajęcia na 45 minut, 21 slajdów.
  - Pięć rund w drużynach:
    - Tabu z ośmioma pojęciami;
    - „Ile pikseli?”;
    - „Kto wygra?” (specyficzność);
    - „Znajdź błąd” w piaskownicy;
    - speedrun z kartą.
  - Na koniec podsumowanie semestru i miejsca do dalszej nauki.

## [0.53.1] - 2026-11-19

### Changed
- Deck `nowoczesna-administracja-2` według nowej wersji Mateusza („styl PDF”): materiał uzupełniający jest wpleciony w główny tok (71 slajdów, bez slajdu sekcji „Materiał uzupełniający”), notatki mają jego dodatkowe wskazówki dla prowadzącego (29 slajdów; wskazówki z jego slajdów 13–20 przypięte do slajdów, których dotyczą). Notatka na pierwszym slajdzie ostrzega, że czasy z notatek dają ok. 190 minut materiału przy 135 w planie, i wskazuje slajdy rozszerzające do skrócenia.

## [0.53.0] - 2026-11-19

### Added
- Deck `nowoczesna-administracja-2` (Nowoczesna administracja, blok 1: „Zmieniający się urząd: organizacja i sposób zarządzania”, 72 slajdy) przeniesiony z PowerPointa na nasz projekt slajdów: część merytoryczna (struktura i procesy, zarządzanie przez cele, strategia, kultura i przywództwo, zmiana, polityka kadrowa i wynagrodzenia, dialog społeczny), studium przypadku z Wodzisławia Śląskiego, ćwiczenie w parach i materiał uzupełniający. Notatki prelegenta rozwijają pojęcia (RACI, kontrola zarządcza, wartościowanie stanowisk, spór zbiorowy i in.). Należy do konta mateusz@kozielski.it.

## [0.52.0] - 2026-11-18

### Added
- Przełącznik motywu panelu: jasny, ciemny albo jak w systemie (pod menu bocznym, na telefonie w górnym pasku). Wybór zostaje w przeglądarce i działa od pierwszego malowania strony, bez mignięcia.
- Prezentacje do PDF: w „Prezentacjach” przy każdym przedmiocie (i „bez przedmiotu”) jest przycisk „PDF”. Otwiera prezentację w wybranej skórce, czeka na kroje i obrazki i sama otwiera okno druku; „Zapisz jako PDF” daje plik 1 slajd = 1 strona 16:9.

## [0.51.0] - 2026-11-18

### Added
- Losowacz grup (panel → „Losowacz”, dla wszystkich kont). Wklejasz listę osób (kolumna z Excela, numerowana lista albo nazwiska po przecinku), wybierasz liczbę grup albo liczbę osób w grupie (z wyborem, co zrobić z resztą: dołożyć do grup albo utworzyć mniejszą grupę) i losujesz. Wynik można skopiować jako tekst albo pokazać na rzutniku (pełny ekran, Esc zamyka). Losowanie i lista zostają w przeglądarce (localStorage), nic nie trafia na serwer.

## [0.50.0] - 2026-11-18

### Added
- Prezentacje przypisane do kont: frontmatter `owner: e-mail` daje prezentację temu kontu. Każde konto widzi w „Prezentacjach”, w notatkach i przy wyborze slajdów do tematu tylko swoje (bez `owner` = właściciel aplikacji). Zakładka „Prezentacje” jest teraz widoczna dla wszystkich kont. Link `/s/<slug>` pozostaje publiczny jak dotąd.
- Deck `nowoczesna-administracja-1` (Nowoczesna administracja, ćwiczenia 1: wprowadzenie do przedmiotu) przeniesiony z PowerPointa na nasz projekt slajdów, z notatkami prelegenta; należy do konta mateusz@kozielski.it.

## [0.49.0] - 2026-11-18

### Added
- Konta prowadzących. Logowanie e-mailem i hasłem; właściciel zakłada konta w panelu → „Konta” (hasło startowe pokazane raz, reset hasła, wyłączanie konta). Każde konto jest „czyste”: własne przedmioty, grupy, zajęcia, stawki i zarobki, bez prezentacji, gier i symulatora właściciela. „Moje konto”: zmiana hasła dla kont członków.
- Migracja `0014_accounts`: tabela `users` (konto właściciela id 1), kolumna `owner_id` na `courses`, `groups` i `rates` (istniejące dane przypisane właścicielowi), unikalność stawki per konto.

### Changed
- Konto właściciela bierze e-mail z nowej zmiennej `ADMIN_EMAIL` (hasło jak dotąd z `ADMIN_PASSWORD_HASH`); synchronizowane przy starcie serwera.

### Security
- Token sesji zawiera id użytkownika (`<userId>.<wygasa>.<hmac>`); stare sesje wygasają, trzeba zalogować się ponownie. Każde żądanie panelu sprawdza, czy konto istnieje i jest aktywne. Wszystkie akcje panelu (przedmioty, tematy, grupy, zajęcia, stawki, import planu, CSV zarobków) działają tylko na rekordach zalogowanego konta; gry, prezentacje i symulator wymagają roli właściciela.

## [0.48.1] - 2026-11-16

### Fixed
- Dołączanie do gry i zakładanie drużyn nie ma już limitu na sieć („Za dużo prób z tej sieci”). Cała sala na jednym Wi-Fi uczelni ma jeden adres IP, więc limit 10 nowych drużyn na 15 minut blokował studentów. Liczbę drużyn dalej ogranicza ustawienie gry (maks. drużyn), a próby PIN-u nadal mają limit na nick.

## [0.48.0] - 2026-11-15

### Added
- „Wojna agencji” w całości po ukraińsku i rosyjsku: briefy klientów (także finału „Zamknięci”), ocena kampanii z „Jak poprawić”, komunikaty moderacji, opisy kreacji, lokalizacje i zainteresowania oraz menedżer Reddita (podpowiedzi i walidacja; etykiety pól Reddita zostają po angielsku jak w oryginale). Ocena jest liczona w języku gracza przy każdym odczycie, a punkty pochodzą z zapisu, więc gracz po polsku i po ukraińsku widzi ten sam wynik. Odmiana miast po ukraińsku i rosyjsku w `lib/ads/scenarios/cities.ts`.
- Test `lib/ads/scenario-lang.test.ts`: w każdym wariancie scenariusza wersje uk/ru mają te same liczby, prawdę briefu, wzorzec, kampanię startową i punkty oceny co polska.

### Changed
- Wspólny brief finału w grze agencji pochodzi z `bossSharedBrief(lang)` (bez akapitu tylko o pikselu Meta).
- Dane rynku zostają po polsku (frazy wyszukiwania, słowa kluczowe, teksty reklam we wzorcach, adresy), a cytowane polskie teksty reklam w objaśnieniach mają krótkie tłumaczenie w nawiasie.

## [0.47.0] - 2026-11-15

### Added
- Reddit Ads jako czwarta platforma symulatora: menedżer (tabela kampanii, wybór celu, edytor kampania → grupa reklam → reklama, panel wielkości odbiorców, podgląd posta w feedzie i w wątku z komentarzami), kierowanie na społeczności, zainteresowania i słowa kluczowe, posty tekstowe, komentarze pod reklamą, Reddit Pixel. Ocena: trafność społeczności, autentyczny ton, decyzja o komentarzach; polityki Reddita (prośby o upvote, udawanie, że reklama nie jest reklamą). Scenariusze: „KlawiszLab” (brief, 25 min), „Filamentownia” (napraw konto, 6 błędów, 20 min) i „Smocza Kość” (krótki brief, 10 min); zestaw „Reddit Ads: brief + napraw konto”. Działa w grze „ads”, w piaskownicy `/symulator` i w podglądzie kampanii w panelu. Deck `sma-cw-5` (Reddit Ads w symulatorze).
- „Wojna agencji”: klient Reddit „Smocza Kość” na mapie (honorarium 1000 zł).
- Menedżery Meta, TikTok i Google po ukraińsku i rosyjsku w grze agencji: etykiety, podpowiedzi, okna, komunikaty walidacji, raport i podgląd kampanii. Nazwy produktów (Advantage+, Spark Ads, Reddit Pixel) i waluta „zł” bez zmian. Briefy klientów i ocena są jeszcze po polsku.

### Changed
- Polska odmiana liczebników w symulatorze: „1 błąd / 2 błędy”, „1 dzień”, „1 słowo kluczowe”.
- Deck `gra-agencje`: Reddit wśród platform, notatka o językach gry.

### Note
- Etykiety Reddit Ads Managera (nazwy celów, „Expand targeting”, „Automatic placement”, lista CTA, minimum 20 zł) są z opisów w sieci, bez dostępu do konta: do potwierdzenia na prawdziwym koncie. Wielkości społeczności i wskaźniki to przybliżenia do nauki.

## [0.46.0] - 2026-11-15

### Added
- „Wojna agencji” po ukraińsku i rosyjsku: przełącznik PL/UA/RU w pasku gry. Przetłumaczone lobby i zasady, mapa, karta klienta, zlecenia, stery, usługi agencji, podział budżetu w finale, gala, rundy, wydarzenia rynkowe, nagrody i komunikaty serwera. Zasady mówią wprost, że kampanie są na polski rynek (teksty reklam po polsku). Rzutnik i panel prowadzącego zostają po polsku.
- Warstwa tłumaczeń symulatora (`lib/ads/i18n`: `tx`, `plural`, `zl`; `useTx`/`useFmt` w interfejsie) ze słownikami per obszar i testem kompletności UA/RU. Ocena kampanii zapisuje numer próby i w grze agencji jest pokazywana w języku gracza.
- Deck „Konfiguratory reklam: struktura, różnice, pułapki” (`konfiguratory-reklam`, 26 slajdów): wspólny szkielet kampania → grupa → reklama, Meta, TikTok, Google (sieć wyszukiwania) i Reddit, porównania w tabelach, pułapki z oceny symulatora, quiz i lista kontrolna przed publikacją.

## [0.45.0] - 2026-11-15

### Changed
- „Wojna agencji”: wszyscy klienci są na mapie od startu gry (także w lobby) i można ich brać przez całą grę, również w finale. Rundy niosą wydarzenia rynkowe (2: Black Friday, 3: kryzys) i otwierają finał. Finał „Zamknięci” widać od początku, ale zlecenie przyjmuje się dopiero w rundzie 4.
- Karta klienta ma rozwijany „Brief klienta” (akapity i fakty, w wariancie drużyny; w finale wspólny brief), więc drużyny czytają briefy, zanim wezmą zlecenie, już w lobby. Nowy układ mapy: trzy rzędy, finał w środku, piny nie nachodzą na siebie.

## [0.44.1] - 2026-11-15

Poprawki ze zgłoszeń studentów po grze „Wojna agencji”.

### Fixed
- Lokalizacja z promieniem większym niż miasto liczy okolice: „Poznań +15 km” to teraz więcej odbiorców niż sam Poznań (wcześniej wynik był identyczny jak „całe miasto”). Okolice mają ok. 1/5 gęstości miasta; promienie w granicach miasta liczą się jak dotąd. „Bukiecik”: dostawa „Poznań i okolice do 15 km” jest prawdą briefu i wzorcem; cały Poznań też jest dobrą odpowiedzią.
- Adresy firm ze scenariuszy (np. „ul. Ruska 12, Wrocław”, „ul. Ruska 46”, „ul. Półwiejska 20, Poznań”) można wyszukać w lokalizacjach Meta i Google i ustawić wokół nich promień, jak pinezkę w prawdziwym menedżerze. TikTok, jak w oryginale, kieruje tylko na miasta i regiony.
- Szacunek zasięgu w Meta i TikToku przy budżecie całkowitym na poziomie kampanii (Advantage+ / optymalizacja budżetu kampanii) pokazywał 0 zł dziennie; teraz dzieli budżet na dni kampanii i zestawy.
- TikTok: pole „Języki” działa (wszystkie, polski, angielski, ukraiński, niemiecki). Wybór się zapisuje, a język inny niż polski zawęża grupę odbiorców w szacunkach i symulacji.

### Changed
- Test „każde zadanie da się rozwiązać” (`lib/ads/solvable.test.ts`): kampania startowa i wzorcowa każdego wariantu każdego scenariusza przechodzą przez schemat autozapisu, a wzorzec używa tylko wartości dostępnych w interfejsie (lokalizacje i promienie, zainteresowania, kreacje z biblioteki klienta, cele, zdarzenia, CTA, umiejscowienia). Opcje promienia są wspólne dla interfejsu i testu (`lib/ads/ui-options.ts`).
- Wzorzec wyników symulatora (`market-baseline`) przeliczony po zmianie modelu promienia: różnice tylko w „Bukieciku” i rundach „Szprychy” (Wrocław +10 km).

## [0.44.0] - 2026-11-15

### Added
- „Wojna agencji”: limity przetargu jako ustawienie gry. W panelu (karta „Wojna agencji”, „Przetarg”) prowadzący zmienia na żywo, ile agencji może obsłużyć jednego klienta (1–8, domyślnie 2) i ile otwartych zleceń prowadzi agencja (1–4, domyślnie 2). Zmiana działa od razu, bez restartu gry; już przyjęte zlecenia zostają, a feed ogłasza nowe zasady. Mapa, karta klienta („wolne: N miejsc”) i zasady w lobby pokazują aktualne limity.

### Fixed
- Autozapis kampanii (symulator, piaskownica, „Wojna agencji”) nie gubi zmian przy zerwanym połączeniu, np. podczas kilkunastosekundowego restartu serwera przy wdrożeniu. Wcześniej jeden nieudany zapis wyłączał autozapis w tej karcie do odświeżenia, a odświeżenie gubiło zmiany. Teraz zapis jest ponawiany co 4 s, z komunikatem „Zmiany są bezpieczne w tej przeglądarce”. Niezapisane zmiany są też kopiowane do pamięci przeglądarki i po odświeżeniu strony wracają i zapisują się same. Publikacja, decyzje w rundach i „Zacznij od nowa” przy braku połączenia pokazują komunikat zamiast się zawieszać.

### Changed
- Migracja `0013_agency_limits`: `agency_state.max_per_client` i `agency_state.max_active` (domyślnie 2). Tylko dodanie kolumn.

## [0.43.0] - 2026-11-15

### Added
- Gra „Wojna agencji” (Social media Ads, ok. 70 min, deck `gra-agencje`). Drużyny to agencje reklamowe, które studenci zakładają sami. Klienci pojawiają się na mapie miasta, a kampanie robi się w menedżerach reklam Meta, TikToka i Google z symulatora.
  - Przetarg: najwyżej 2 agencje na klienta i 2 otwarte zlecenia na agencję.
  - Przychód: honorarium × ocena + 10% zysku klienta. Premia „klient poleca” +20% dla lepszej z dwóch agencji.
  - Reputacja: gwiazdka za ocenę co najmniej 70%, klienci premium od dwóch gwiazdek.
  - Usługi za gotówkę: konsultacja stratega, druga szansa, badanie rynku.
  - Rundy z zegarem: Otwarcie, Gorący sezon (Black Friday), Kryzys (wojna stawek w Google, nalot moderacji albo moda na pion).
  - Finał „Zamknięci”: escape room z budżetem na trzy platformy. Drużyna raz zatwierdza podział, potem trzy osoby równolegle robią trzy kampanie; premia za podział bliski optimum.
  - Gala z podium i nagrodami.
- Stery: kampanię zlecenia edytuje jedna osoba, reszta drużyny widzi podgląd na żywo. Stery zwalniają się po minucie bez aktywności.
- Rzutnik „Wojny agencji”: mapa z flagami agencji, wyścig gotówki, baner wydarzenia, feed, gala. Panel prowadzącego: runda („Następna runda teraz”), wybór kryzysu, agencje ze zleceniami i podglądem kampanii; CSV z agencjami i zleceniami.
- Symulator: modyfikatory rynku (CPM, CPC, CTR, konwersja, pion/kwadrat, zaostrzona moderacja) i katalog wydarzeń (`lib/ads/market.ts`, `market-events.ts`). Bez wydarzenia wyniki są identyczne jak wcześniej (test zgodności).
- Symulator: krótkie scenariusze na ok. 10 min:
  - „Pazurek” (Meta, groomer);
  - „Knot” (TikTok, świece);
  - „Lekki Karton” (Google, przeprowadzki);
  - „Skarpetkowo: napraw konto” (TikTok);
  - finał „Zamknięci” na trzy platformy.
  Wszystkie są też w piaskownicy prowadzącego.

### Changed
- Tytuł karty przeglądarki w grze pokazuje nazwę gry i kod sesji.
- Migracje `0011_agency` (tabele `agency_state`, `agency_contracts`, `agency_purchases`; w `ad_campaigns` kolumny `contract_id`, `holder_player_id`, `holder_seen_at`; gra `agencje`) i `0012_campaign_market` (`ad_campaigns.market_event`). Tylko dodawanie; istniejące gry bez zmian.

## [0.42.0] - 2026-11-15

### Added
- Drużyny zakładane przez studentów we wszystkich grach. Przy zakładaniu gry prowadzący wybiera „Studenci zakładają własne” i limit drużyn (1–12); może też podać drużyny startowe. Student przy dołączaniu wybiera drużynę z listy albo „Załóż drużynę” (nazwa i wolne emoji), a w lobby może przejść do innej albo założyć nową. Pusta drużyna założona przez studenta znika.
- Panel gry: przełącznik „Studenci mogą zakładać drużyny” z limitem, dodawanie drużyny, zmiana nazwy, usuwanie pustej drużyny.
- Feed: „… zakłada drużynę …”, „… przechodzi do drużyny …” (z przekładem UA/RU).

### Changed
- Puste drużyny nie pojawiają się w rankingu gry, na podium rzutnika ani wśród celów kart chaosu (w lobby rzutnik nadal pokazuje wszystkie).
- Migracja `0010_team_mode`: `game_sessions.team_mode` (`fixed`/`open`, domyślnie `fixed`), `game_sessions.max_teams` (1–12, domyślnie 8), `game_teams.self_made`. Tylko dodanie kolumn; istniejące gry działają jak dotąd.

### Security
- Nazwy drużyn i nicki z przekleństwami są odrzucane (ten sam filtr co na czacie, wcześniej nicki nie były sprawdzane). Zakładanie drużyn ma osobny limit prób (10 na 15 min z jednej sieci), a limit liczby drużyn i unikalność nazwy są sprawdzane pod blokadą sesji.

## [0.41.0] - 2026-11-15

Przegląd wszystkich konfiguratorów: każdy element, który wygląda na klikalny, coś robi albo jasno mówi, czemu jest niedostępny w symulatorze. Bez migracji.

### Added
- Tabele kampanii (Meta, TikTok, Google): sortowanie kolumn, wyszukiwanie po nazwie, zakres dat po dniach symulacji, przełączniki włącz/wyłącz w wersji roboczej, linki z nazwy wprost do zestawu/grupy lub reklamy w edytorze.
- TikTok: menu „Filtry” i wybór kolumn, zaznaczanie wierszy z akcjami zbiorczymi (włącz, wyłącz, edytuj, duplikuj, usuń), „Wyświetl dane” z wynikami dziennymi, harmonogram godzinowy obsługiwany klawiaturą i dotykiem.
- Google: wyszukiwarka w górnym pasku (strony, grupy reklam, kroki kreatora, brief), zmiana typu dopasowania i usuwanie słów kluczowych, dodawanie wykluczeń w tabeli, przełącznik „Stan kampanii” w podsumowaniu.
- Meta i TikTok: przełącznik włączenia całej kampanii w edytorze.
- Elementy poza zakresem symulatora (Grupy odbiorców, Ustawienia, Pulpit, Zasoby, Raporty, Płatności, inne cele i typy kampanii Google) po kliknięciu pokazują krótkie wyjaśnienie zamiast nie reagować.

### Fixed
- „Przejdź” przy błędzie publikacji przewija do pola z błędem i ustawia na nim kursor; błędy bez pola (np. „Nic się nie wyświetli”) mają swoje miejsce w formularzu.
- Google: zaznaczenie kilku wyszukiwanych haseł naraz dodaje wszystkie (wcześniej zostawało tylko ostatnie), także w rundach.
- Wyczyszczenie daty, kwota spoza zakresu albo zbyt długi tekst nie psują już autozapisu; kopia zestawu mieści się w limicie nazwy po wielokrotnym kopiowaniu.
- Google: budżet niestandardowy nie znika w trakcie wpisywania, słowa kluczowe zapisują się na bieżąco, menu przypinania nagłówków zamyka się kliknięciem obok i klawiszem Escape.
- Meta: własny plik po dodaniu widać w bibliotece, „Parametry adresu URL” nie gubią parametrów spoza UTM, „Konto na Instagramie” nie udaje wyboru, którego nie zapisuje; TikTok: pole „Języki” podobnie.
- Okna dialogowe zamykają się klawiszem Escape i dostają fokus po otwarciu; menu i listy podpowiedzi zamykają się kliknięciem obok.
- Otwarty brief klienta nie zasłania już przycisków „Opublikuj”/„Dalej” ani narzędzi piaskownicy (od 1280 px treść robi mu miejsce).
- Podpowiedzi „i” otwierają się na dotyk (wcześniej otwierały się i od razu zamykały).
- Zamknięcie karty tuż po zmianie zapisuje szkic (w grze przeglądarka pyta przed wyjściem); jedno uszkodzone pole w piaskownicy nie kasuje już publikacji ani decyzji.
- Piaskownica: rundy optymalizacji z postępem mają status „W trakcie”, a nie „Opublikowane”.

## [0.40.1] - 2026-11-14

Poprawki po audycie symulatora kampanii (pełny raport: `AUDYT-symulatora-2026-11-13.md` w głównym katalogu, poza repo).

### Fixed
- Kampanii, w której nic się nie wyświetla (wyłączona kampania, wszystkie zestawy/grupy albo wszystkie reklamy), nie da się opublikować, a ocena takiej kampanii to 0%. Wcześniej wyłączenie zepsutego zestawu w „napraw konto” zaliczało większość błędów, a wyłączona kampania mogła dostać 100%.
- Google: wykluczające słowa kluczowe działają jak w Google, bez odmian (`hydraulika` nie blokuje już „hydraulik wrocław”, a `darmo` nie blokuje „darmowa”). Dopasowanie słów kluczowych nie łączy już różnych wyrazów o wspólnym początku (`"serwis agd"` nie łapie „serwisant agd praca”).
- Google, „AGD Medyk”: zepsute konto ma cel „Potencjalni klienci” (celu nie da się zmienić w kreatorze, więc ta pozycja zawsze przepadała); błędem zostaje strategia „Kliknięcia” bez celów konwersji. Wskazówka do wykluczeń wymienia „darmo” i „darmowa”.
- TikTok, „Sznurówka”: błąd „za wąskie targetowanie” ma ten sam próg co etykieta „Wąska” w panelu (200 tys.), więc poprawka według wskazówki go usuwa. Przy automatycznym targetowaniu system operacyjny nie zawęża już grupy w symulacji (pole jest wtedy ukryte).
- Meta, „Szprycha”: brief mówi o 8 dniach akcji, a przy budżecie całkowitym ocena porównuje sumę w okresie akcji (rozłożenie kwoty na 7 dni albo budżet dzienny na 8 dni to dobra odpowiedź).
- Meta, „Ziarno”: klient ma piksel na stronie (cel „Wyświetlenia strony docelowej” wymaga piksela), wzorzec go używa; bez piksela przy tym celu jest ostrzeżenie.
- Meta, „Bukiecik”: wskazówki do błędów „relacje” i „6 zestawów” prowadzą do poprawki, która faktycznie usuwa błąd (podmiana kwadratu na 9:16, jeden zestaw z budżetem 50 zł).
- Teksty oceny: cel skuteczności/optymalizacji podpowiada cele pasujące do briefu i platformy, kategoria specjalna nie wspomina promienia poza Meta, rundy Google mówią o wyszukiwanych hasłach i grupach reklam (slajd o budżecie z rec-2). Poprawna odmiana: „6 zestawów reklam dzieli”, „żadna grupa”, „5 błędów blokuje”, „Wyniki z 1 elementu”, „Trafność reklamy: Średnia”.

## [0.40.0] - 2026-11-13

### Added
- Piaskownica symulatora dla prowadzącego: zakładka „Symulator” w panelu otwiera `/symulator` z wszystkimi konfiguratorami (Meta, TikTok, Google Ads) i zadaniami do samodzielnego przejrzenia, bez zakładania gry i bez punktów. Można budować i publikować kampanie, przechodzić rundy optymalizacji, wczytać wzorcowe rozwiązanie scenariusza i wyczyścić scenariusz albo całą piaskownicę. Stan zostaje w przeglądarce prowadzącego; strona wymaga zalogowania.

### Changed
- Wyniki kampanii (brief, napraw konto, rundy) liczy jedna funkcja `lib/ads/results.ts`, wspólna dla gry i piaskownicy; workspace platform rozmawia z serwerem przez wymienny „backend” (`components/ads/backend.ts`). Bez zmian w zachowaniu gry i bez migracji.

## [0.39.0] - 2026-11-13

### Added
- Symulator kampanii: trzecia platforma, Google Ads, kampania w sieci wyszukiwania (po polsku, bez logotypów, z paskiem „Symulator do nauki”). Wygląd Material: lewa szyna z „Utwórz”, menu strony (Przegląd, Kampanie, Grupy reklam, Reklamy, Słowa kluczowe do wyszukiwania, Wyszukiwane hasła, Wykluczające słowa kluczowe), okno „Jaki jest cel Twojej kampanii?” (Sprzedaż, Potencjalni klienci, Ruch w witrynie, bez wskazówek) z typem „Sieć wyszukiwania” i kreator krokowy z listą kroków po lewej: Stawki („Na czym chcesz się skupić?”, docelowy CPA lub ROAS, limit maks. CPC, cele konwersji), Ustawienia kampanii (partnerzy wyszukiwania, sieć reklamowa, lokalizacje z opcją „obecność” lub „obecność lub zainteresowanie”, języki, segmenty odbiorców w trybie obserwacji lub kierowania, harmonogram, daty, opcje adresu URL z automatycznym tagowaniem), AI Max, Słowa kluczowe i reklamy (grupy reklam, słowa jako `słowo`, `"słowo"`, `[słowo]`, pomysły na słowa ze strony klienta, reklama elastyczna RSA do 15 nagłówków po 30 znaków i 4 tekstów po 90 znaków, ścieżki wyświetlanego URL, przypinanie, „Siła reklamy” z podpowiedziami, podgląd w wynikach wyszukiwania na telefonie i komputerze z kolejnymi kombinacjami, wykluczające słowa kluczowe, zasoby: linki do podstron, objaśnienia, rozszerzenie informacji, połączenie), Budżet (karty z kwotami i budżet niestandardowy) i Sprawdź („Kampania gotowa do publikacji”).
- Silnik wyszukiwarki (`lib/ads/search.ts`, `lib/ads/keywords.ts`): pula zapytań z wolumenem, intencją i kosztem; dopasowanie przybliżone, do wyrażenia i ścisłe; wykluczenia; aukcja „Ranking reklamy = stawka × Wynik jakości (+ zasoby)”; Wynik jakości z oczekiwanego CTR, trafności reklamy i jakości strony docelowej; koszt kliknięcia jak w aukcji drugiej ceny; udział w wyświetleniach utracony z powodu rankingu i budżetu; ruch od partnerów wyszukiwania, banery w sieci reklamowej i ludzie spoza obszaru przy opcji „zainteresowanie”. Po publikacji: tabela słów z kolumną „Wynik jakości” i składowymi w podpowiedzi oraz raport wyszukiwanych haseł z akcjami „Dodaj jako słowo kluczowe” i „Dodaj jako wykluczające słowo kluczowe”.
- Rubryka Google (`lib/ads/grade-google.ts`): cel, stawki pod konwersje i cele konwersji, typy dopasowania i wykluczenia, grupy reklam według usług, słowa kluczowe w nagłówkach, różne nagłówki, przypinanie, zasoby, lokalizacja „obecność”, sieci, budżet a stawka, strona docelowa i śledzenie; linki do slajdów w `rec-2` i `paid-ads`.
- Zadania Google: brief „Szybki Kran: hydraulik w wyszukiwarce” (3 warianty: Wrocław, Poznań, Gdańsk, różne budżety), „AGD Medyk: napraw konto Google Ads” (9 błędów: same dopasowania przybliżone bez wykluczeń, sieć reklamowa, „obecność lub zainteresowanie”, powtórzony nagłówek, brak słowa kluczowego w nagłówkach, wszystkie nagłówki przypięte, brak zasobów, budżet za niski na stawkę, strona docelowa /kariera) i rundy „Szybki Kran: raport wyszukiwanych haseł” (decyzje co 3 dni: wykluczenia, słowa kluczowe, budżet, docelowy CPA). Presety „Zajęcia 10.01.2027: Google Ads” i „Google Ads: rundy optymalizacji”.
- Prezentacja „Social media Ads · Ćw. 4” (`/s/sma-cw-4`): Google Ads w symulatorze, jak dołączyć, kroki kreatora, zadania, co oceniamy i omówienie, z notatkami prowadzącego.

### Changed
- Model kampanii: opcjonalne pola Google (`Campaign.google`, `AdSet.keywords`, `Ad.rsa`) i nowe decyzje w rundach (`negative`, `keyword`, `bid`). Meta i TikTok działają bez zmian, szkice są zgodne, bez migracji bazy.
- Rundy: porównanie z punktami odniesienia może używać silnika wyszukiwarki; dodawanie słów i wykluczeń nie liczy się jako „nerwowe klikanie”.
- Panel prowadzącego pokazuje dla zadań Google tabelę kampanii, udział w wyświetleniach, słowa z Wynikiem jakości, wyszukiwane hasła i streszczenie ustawień.
- „Dane od klienta”: ostrzeżenie o braku śledzenia nie odwołuje się już tylko do piksela.

### Do potwierdzenia (Google Ads)
- Etykiety z oficjalnego polskiego interfejsu, których pisownię warto sprawdzić na koncie prowadzącego: „Na czym chcesz się skupić?”, „Udział w wyświetleniach”, „Ustaw docelowy koszt działania (opcjonalnie)”, „Ustaw limit maksymalnej stawki CPC”, „Sieć partnerów wyszukiwania Google”, „Sieć reklamowa Google”, pełne opisy opcji lokalizacji („Obecność: osoby przebywające…”, „Obecność lub zainteresowanie: …”), „Ustawienie kierowania”, „Obserwacja (zalecane)”, „Optymalizuj kampanię za pomocą AI Max”, „Dopasowanie do wyszukiwanego hasła”, „Ścieżka wyświetlana”, „Rozszerzenie informacji”, „Przesłanie formularza potencjalnego klienta”, „Wyświetlaj tylko na pozycji 1”, „Stan dodania/wykluczenia”, „Kwalifikuje się”, „Rzadko wyświetlane (niski Wynik jakości)”, nagłówki kolumn („Wyśw.”, „Śr. CPC”, „Koszt/konw.”, „Udział w wyśw. w sieci wyszuk.”), karta „Kampania gotowa do publikacji”.
- Uproszczenia modelu: polska odmiana jest przybliżona porównaniem początków wyrazów; wykluczenia też działają na odmianach; powtórzony nagłówek to ostrzeżenie, a nie błąd blokujący; sieć reklamowa zabiera stałe 30% budżetu; AI Max zamienia słowa na dopasowanie przybliżone. Google nie ostrzega przed siecią reklamową, „zainteresowaniem” i dopasowaniem przybliżonym bez wykluczeń, więc symulator też nie (wyłapuje je ocena).
- Brakujące polskie zrzuty (lista w `Prezki/symulator/RAPORT.md`): lista kampanii, krok „Słowa kluczowe i reklamy”, pełny edytor RSA, zasoby, budżet, podsumowanie, tabela słów z Wynikiem jakości, raport wyszukiwanych haseł, listy wykluczeń.

## [0.38.0] - 2026-11-13

### Added
- Symulator kampanii: druga platforma, TikTok Ads Manager (po polsku, bez logotypów, z paskiem „Symulator do nauki”). Czarny pasek nawigacji, tabela kampanii z zakładkami Kampania / Grupa reklam / Reklama, stanem z fazą nauki (postęp „x/50”), kosztem całkowitym, CPC, CPM, CTR, wynikami i ROAS. Kreator jak w TikToku: cel reklamowy w grupach Świadomość / Rozważanie / Konwersja (Zasięg, Ruch, Wyświetlenia wideo, Interakcje z kontem, Generowanie kontaktów, Sprzedaż), kampania (kategorie specjalne, optymalizacja budżetu kampanii), grupa reklam (lokalizacja optymalizacji, umiejscowienia TikTok / Global App Bundle / Pangle z automatycznym umiejscowieniem, automatyczne albo własne targetowanie: lokalizacja, pasma wieku, płeć, zainteresowania i zachowania, system operacyjny; budżet, harmonogram i dayparting na siatce 7 × 24; cel optymalizacji, piksel TikTok, zdarzenie, strategia stawek), reklama (tożsamość z przełącznikiem Spark Ads i postami konta marki lub twórcy, pojedyncze wideo albo karuzela, tekst do 100 znaków, wezwanie do działania, URL i parametry UTM) oraz podgląd in-feed w ramce telefonu (pasy przy kreacji innej niż 9:16, widok aplikacji partnerskiej).
- Model TikToka w symulacji: niższy CPM niż w Meta, większa waga i kara za brak hooka w pierwszych 2 s, kara za „spot” zamiast natywnej treści, ostrzejsza kara za kreacje niepionowe w kanale, szybsze zmęczenie kreacji, premia Spark Ads dla natywnych filmów, dayparting (mniej ruchu, drożej, słabsza noc), filtr systemu operacyjnego. Nowe pozycje oceny tylko dla TikToka: hook w 2 sekundy, Spark Ads z postem twórcy, umiejscowienia przy sprzedaży (Pangle), godziny emisji.
- Zadania TikToka: brief „Kropka: premiera na TikToku” (marka etui dla 18–34, Spark Ads z postem twórczyni, 3 warianty budżetu i kodu) i „Sznurówka: napraw konto TikTok” (9 ukrytych błędów: film 16:9, intro z logo bez hooka, Pangle przy sprzedaży, za wąskie targetowanie, budżet poniżej minimum, optymalizacja pod kliknięcia bez piksela, brak UTM, za długi tekst łamiący zasady, emisja tylko w nocy). 11 nowych kreacji (9:16, 1:1, 16:9) z ukrytymi cechami. Preset „Zajęcia 10.01.2027: TikTok”.
- Prezentacja „Social media Ads · Ćw. 3” (`/s/sma-cw-3`): TikTok Ads Manager w symulatorze, z notatkami prowadzącego; slajdy są podpięte pod pozycje oceny zadań TikToka.

### Changed
- Wspólny stan konta reklamowego (autozapis, publikacja, rundy) wydzielony do `components/ads/useWorkspace.ts`; menedżer Meta działa bez zmian.
- Model kampanii: proporcje 16:9 oraz opcjonalne pola TikToka (`spark`, `devices`, `dayparting`). Szkice Meta pozostają zgodne, bez migracji bazy.
- Ocena używa nazw z platformy (zestaw/grupa reklam, Advantage+/automatyczne), a slajdy z wyjaśnieniami mogą być osobne dla każdej platformy. Teksty weryfikacji reklam nie odwołują się już tylko do Meta.
- Podgląd kampanii w panelu prowadzącego pokazuje tabelę i ustawienia TikToka dla zadań TikToka.

### Fixed
- Ocena: maksimum punktów z częścią ułamkową wyświetla się z przecinkiem („7,8/7,8” zamiast „7,8/7.8”).

### Do potwierdzenia (TikTok)
- Polskie etykiety TikTok Ads Manager to tłumaczenia z angielskiego interfejsu (zrzuty z 2024–2025); prowadzący nie ma konta, więc nazwy wymagają sprawdzenia na polskiej wersji panelu, m.in.: „Cel reklamowy”, „Lokalizacja optymalizacji”, „Cel optymalizacji”, „Automatyczne umiejscowienie”, „Automatyczne targetowanie”, „Optymalizacja budżetu kampanii”, „Dayparting”, „Maksymalne dostarczanie”, „Limit kosztów”, „Ukończona płatność”, „Użyj konta TikTok do wyświetlania reklam Spark Ads”, „Ustaw własną tożsamość”, stany „W fazie nauki” i „Ograniczona faza nauki”.
- Minimalne budżety (80 zł dziennie na grupę reklam, 200 zł na kampanię z optymalizacją budżetu) to przeliczenie 20 i 50 USD; do sprawdzenia na koncie rozliczanym w złotych.
- Nie odtworzono: sekcji „Optimization & bidding” w wersji z 2026 r., nowego przepływu „udoskonalonego Smart+” (2026) ani autoryzacji Spark Ads kodem; rund optymalizacji na TikToku.

## [0.37.0] - 2026-11-13

### Added
- Symulator kampanii (Social media Ads): nowa „gra” w panelu, w której studenci konfigurują kampanie w odtworzonym menedżerze reklam Meta (po polsku, bez karty płatniczej). Pełna ścieżka: okno wyboru celu, kampania (kategorie specjalne, budżet kampanii Advantage+, strategia stawek), zestaw reklam (lokalizacja konwersji, cel skuteczności, piksel i zdarzenie, budżet i daty, odbiorcy z Advantage+, wskaźnik wielkości grupy, umiejscowienia) i reklama (biblioteka kreacji albo własny plik, tekst z licznikami, przycisk, adres i parametry UTM, podgląd w kanale, relacjach i rolkach). Autozapis szkicu.
- Po publikacji: weryfikacja reklam (odrzucenia za obietnice zdrowotne, cechy osobiste, złą domenę), wyniki z 7 dni jak w tabeli menedżera (dostarczanie z fazą nauki, wyniki, koszt na wynik, zasięg, częstotliwość, CPM, CTR, ROAS), „Dane od klienta” z prawdziwą sprzedażą i zyskiem po marży oraz ocena z wyjaśnieniem każdej pozycji i linkiem do slajdu.
- Trzy rodzaje zadań: brief → kampania („Szprycha: Black Friday”, „Ziarno: kawiarnia w okolicy”), napraw konto („Bukiecik”, 10 ukrytych błędów) i rundy optymalizacji („Szprycha na święta”: decyzje co kilka dni, czas przewija prowadzący albo każdy sam). Każdy student dostaje wariant briefu (inny budżet albo miasto).
- Panel prowadzącego dla symulatora: presety „Zajęcia 1/2”, wybór zadań, tempo rund i „Przewiń +1/+3 dni”, postępy studentów, podgląd kampanii każdej osoby, najczęstsze błędy z linkami do slajdów, CSV z wynikami za każde zadanie. Rzutnik symulatora pokazuje kod i najczęstsze błędy, bez rankingu.
- Wygląd i układ kreatora odwzorowane na podstawie zrzutów Meta z 2025–2026 (znaczniki ukończenia sekcji, „Wynik kampanii”, strategia budżetu, „Kontrola grupy odbiorców” i „Grupa odbiorców Advantage+” z sugestią, nowe grupy umiejscowień z komunikatem o wycofaniu wykluczeń, „Skonfiguruj kreację”, postęp fazy nauki w tabeli). Polskie etykiety to tłumaczenia z angielskiego interfejsu do sprawdzenia na prawdziwym koncie.
- Prezentacja „Social media Ads · Ćw. 2” (`/s/sma-cw-2`): instrukcja do zajęć z symulatorem.

### Changed
- Migracja `0009_ads_sim`: tabele `ad_session_config`, `ad_campaigns`, `ad_decisions` i nowa wartość `ads` w `game_sessions.game`. Tylko dodanie tabel i poszerzenie warunku.
- Paczki gier mają rodzaj (`quest` albo `sim`); testy banku zadań i map sprawdzają tylko gry z zadaniami.

## [0.36.0] - 2026-11-08

### Added
- Gra SEO po ukraińsku i rosyjsku: każdy gracz wybiera język (PL / UA / RU) przy dołączaniu i może go zmienić w trakcie. Przetłumaczone są interfejs, zadania z wyjaśnieniami i podpowiedziami, questy, dialogi NPC, potwory, przypominajki i feed. Kod stron i terminy SEO zostają w oryginale, rzutnik i panel prowadzącego są po polsku. Odpowiedzi są sprawdzane tak samo w każdym języku.
- Gra SEO: 19 nowych zadań (razem 57 głównych, ok. 75 minut; domyślny czas gry 75 min), w tym 4 nowe zadania z kodem (linkowanie klastra, obrazy i lazy loading, hreflang) oraz nowe questy, NPC i potwory na mapach.
- Nowa grafika mapy w obu grach: rysowane drzewa, kamienie, płoty i budynki (wyglądają tak samo na Windowsie i Macu), brzegi wody i ścieżek, motyw kolorystyczny dla każdego regionu (wioska, bagna, kuchnia, kopalnia, miasto, wieża i in.), minimapa w kolorach regionu. Mgła przyciemnia teren zamiast zakrywać go na czarno.
- Cenzura czatu rozpoznaje też ukraiński i rosyjski mat.

### Fixed
- Mapa znikała części graczy: tryb listy zapamiętany z wcześniejszej gry na tym samym komputerze włączał się w nowej grze. Teraz wybór trybu jest zapamiętywany osobno dla każdej gry.
- Po wdrożeniu nowej wersji otwarte karty przeładowują się same (identyfikator wdrożenia w buildzie), a błąd w grze pokazuje ekran z przyciskiem „Odśwież” zamiast pustej strony.
- Rewanże („Zemsta Buga”) pojawiają się także wtedy, gdy w świecie skończyły się zadania główne (wcześniej w krótkim świecie bossa nie pojawiały się nigdy).
- Komunikat o pokonaniu bossa pojawia się od razu, niezależnie od kolejności zadań w świecie bossa.
- Odpytywanie stanu mapy nie blokuje już wysyłania odpowiedzi (osobna trasa GET, wstrzymane w ukrytej karcie).
- Klik w link w podglądzie zadania z kodem nie psuje sprawdzania.
- Wiadomość ukryta przez prowadzącego znika z czatu także u graczy, którzy już ją pobrali.
- „Fakt czy fejk” nie zawiesza się po nieudanej wysyłce (np. w pauzie). Wynik liczbowy można wpisać z jednostką („15%”, „1 000”).
- Gra SEO: poprawki merytoryczne z audytu (m.in. FAQ rich results wycofane dla wszystkich od maja 2026, niejednoznaczne opcje, nazwy mechanik bez odniesień do CSS, teksty neutralne płciowo).

### Changed
- Migracja `0008_game_player_lang`: kolumna `game_players.lang` (domyślnie `pl`). Tylko dodanie kolumny.

## [0.35.0] - 2026-11-08

### Added
- Prezentacja „SEO krok po kroku” (`/s/seo-krok-po-kroku`, folder Marketing internetowy): wykład na 90 minut, 52 slajdy, prowadzony na przykładzie jednej firmy (serwis rowerowy Szprycha).
  - Osiem pytań właściciela po kolei:
    - czym jest SEO;
    - czego szukają klienci;
    - czy Google zna stronę;
    - dlaczego konkurencja jest wyżej (trafność, autorytet, jakość);
    - co poprawić na stronie;
    - technika;
    - linki i profil firmy;
    - AI.
  - Do tego pomiar i plan na trzy miesiące.
  - Po każdym kroku slajd „Mapa SEO” dopisuje kolejny punkt, a na końcu jest całe SEO w dziewięciu punktach.
  - Każda notatka zaczyna się od „W skrócie”.

## [0.34.0] - 2026-11-08

### Added
- Gra „Bitwa o TOP 1” (SEO) na podstawie wykładu `seo-wyklad`: tryb przygodowy z 5 regionami i bossem (Wioska Robotów, Bagna Intencji, Kuchnia On-page, Kopalnia Techniczna, Miasto Linków i Map, Wieża AI), 38 zadań głównych na ok. 45 minut, rewanże dla każdego pojęcia, 5 zadań z kodem w `head` i HTML.
- Paczki gier: jeden silnik obsługuje kilka gier. W panelu „Nowa gra” wybierasz grę (HTML/CSS albo SEO), domyślny tytuł i czas zależą od gry. Rzutnik, CSV, mapa i „Sprawdź bank zadań” biorą paczkę sesji.
- Czat w obu grach: zakładki „Drużyna” i „Wszyscy”, limit 200 znaków i 5 wiadomości na 15 s. Przekleństwa i wyzwiska zamieniają się (z odmianą i wielkością liter) na słowa z gry albo komplementy, np. „z tą kurwą” → „z tą kaskadą”, „debilu” → „geniuszu”. Prowadzący widzi oba kanały, ukrywa wiadomości, wycisza gracza i wyłącza czat. Rzutnik nie pokazuje czatu.
- Zadania liczbowe mogą mieć własną tolerancję odpowiedzi.

### Fixed
- Zadania „Audyt” (klikanie elementów w makiecie) działają w Safari. Wcześniej ramka bez skryptów blokowała w WebKit wszystkie kliknięcia.

### Changed
- Migracja `0007_game_packs_chat`: `game_sessions.game` (domyślnie `html`), `game_sessions.chat_enabled`, `game_players.muted`, nowa tabela `game_messages` (kasowana razem z grą). Tylko dodawanie kolumn i tabel.

## [0.33.0] - 2026-11-08

### Added
- Wykład „HTML i CSS · Wykład · Powtórka po grze” (`/s/html-w-powtorka`, folder Podstawy HTML i CSS), 40 slajdów na 90 minut.
  - Powtarza tematy, które w grze „Bitwa o <body>” z 7.11 poszły najsłabiej (zbiorcze wyniki 26 graczy):
    - flexbox;
    - pudełka;
    - kaskada i selektory;
    - tekst i kolory;
    - semantyka i dostępność;
    - ścieżki i title.
  - 14 pokazów w piaskownicy i przełączniki FlexLab.

## [0.32.0] - 2026-11-07

### Added
- Prezentacja „Reklama w sieci · Wykład rozszerzony” (`/s/reklama-wyklad`, folder Marketing internetowy): wykład na około 3 godziny w dwóch blokach, z trzema pokazami na żywo. Ma 75 slajdów i notatki ze źródłami.
  - **Blok 1:**
    - historia reklamy online;
    - ekonomia uwagi, formaty, modele rozliczeń i eCPM;
    - teoria aukcji: Vickrey, GSP z rachunkiem, wynik jakości, aukcja Meta, pierwsza cena w programmatic;
    - programmatic (RTB, uczestnicy i opłaty pośredników, PMP, fraud i widoczność, proces Google o ad tech);
    - dane i kierowanie: cookies, ATT, koniec Privacy Sandbox, Consent Mode, API konwersji;
    - skuteczność: zasięg i częstotliwość, Binet i Field, Byron Sharp, badanie Nielsena o kreacji.
  - **Blok 2:**
    - Google Ads (kampanie, struktura, dopasowania, RSA, strategie stawek, PMax i AI Max);
    - Meta (cele, Advantage+ i Andromeda, piksel i CAPI);
    - inne platformy i retail media;
    - kreacja;
    - pomiar (wzory, ROAS a zysk, atrybucja, przyrostowość, MMM, budżet);
    - AI i reklamy w czatach;
    - prawo: DSA, reklama polityczna, UOKiK, RODO, AI Act;
    - etyka.

## [0.31.0] - 2026-11-07

### Added
- Prezentacja „SEO · Wykład rozszerzony” (`/s/seo-wyklad`, folder Marketing internetowy), wykład na około 3 godziny w dwóch blokach, z czterema pokazami na żywo. Ma 107 slajdów i notatki ze źródłami.
  - **Blok 1:**
    - historia wyszukiwania;
    - pięć etapów od robota do wyniku (indeks odwrócony, kanonikalizacja, systemy rankingowe, Navboost);
    - teoria trafności: TF-IDF i BM25, encje, wektory znaczenia, BERT;
    - PageRank z rachunkiem na trzech stronach;
    - E-E-A-T, YMYL i wytyczne dla oceniających;
    - strona wyników i CTR przy AI Overviews;
    - intencje, długi ogon, klastry, messy middle.
  - **Blok 2:**
    - SEO na stronie;
    - SEO techniczne (robots.txt a noindex, kody, migracje, canonical, hreflang, renderowanie, Core Web Vitals, sklepy);
    - linki i SEO lokalne;
    - treści z AI i polityki spamu;
    - SEO w czasach AI (query fan-out, GEO, llms.txt, pomiar);
    - Search Console, KPI, audyt, priorytety, mity.

## [0.30.1] - 2026-11-07

### Fixed
- Gra: przyjęcie questa i inne wybory w dialogu działają z klawiatury (Enter/Spacja).
- Gra: podczas pauzy prowadzącego mapa stoi (bez chodzenia i rozmów).
- Gra: jeśli zapamiętana pozycja nie pasuje do mapy po zmianie, gracz wraca na start regionu zamiast utknąć w ścianie.
- Gra: koledzy z drużyny są widoczni na mapie od razu po wejściu i nie znikają, gdy stoją w miejscu.
- Gra: limit osób w drużynie i limit kart drużyny działają także przy równoczesnych kliknięciach. Pomijanie zadania podlega pauzie i odblokowaniu świata.

### Security
- Eksport wyników CSV: nicki zaczynające się od `=`, `+`, `-` albo `@` nie są traktowane w arkuszu jak formuły.

## [0.30.0] - 2026-11-07

### Added
- Gra „Bitwa o `<body>`”: tryb przygodowy obejmuje całą grę. Doszły regiony 2–6 i zamek bossa, każdy z własną mapą, questami, potworami dla wszystkich zadań świata, tabliczkami, strażnikiem bramy i ukrytą skrzynią:
  - **Las Linków** (świat 2): Zbłądzisław od ścieżek względnych, Alticja od `alt`, Janusz Tabelka, Kapitan Kotwica.
  - **Kolorowe Bagna CSS** (świat 3): Ropuch Sigma, Grażyna Gradient, streamer xX_Selektor_Xx, Inspektor Zbadajski.
  - **Góry Pudełkowe** (świat 4): kurier Paczkomaciej, Seba Grindset, Janusz Importański, Kodziulo w schronisku.
  - **Port Flex** (świat 5): Flexata (unboxing flexboxa), Bosman Napinacz, Dziadek Zoomek, nocny streamer Gridek.
  - **Biblioteka Dostępności** (świat 6): Sentag, Pani Aria (szepcze jak czytnik ekranu), robot Guglarz, Dziadek Opengraf.
  - **Zamek Zupy z Divów** (boss): Wielka Zupa z Divów z fazą „Skibidi Zupa”, hymn Skrolima przed walką.
- Brama prowadzi do następnego regionu po zaliczeniu 67% poprzedniego. Mapa świata (M) teleportuje do odblokowanych regionów i pokazuje ich nazwy.

### Changed
- Mgła i pozycja są zapamiętywane osobno dla każdego regionu, rozmowy z NPC liczą się per region, a wskazówka na mapie pochodzi z bieżącego regionu.
- W zamku bossa karty chaosu nie działają także w trybie przygodowym.

## [0.29.0] - 2026-11-06

### Added
- Gra „Bitwa o `<body>`”: tryb przygodowy, na razie region 1 (Wioska Szkieletów, świat 1).
  - Ludzik chodzi po mapie z kafelków: strzałki/WASD, klik w kafelek (sam dochodzi najkrótszą drogą), na telefonie krzyżyk i przycisk A. Mgła odsłania mapę podczas chodzenia, w rogu jest minimapa.
  - NPC dają questy. Postacie to parodie z przerobionymi imionami: Kodziulo, Skrolim, Sentag, Babcia Kaskada, Janek Inline i świadomy siebie NPC.
  - Każde zadanie główne to potwór-bug (Hydra Trzech Plików, Skibidi Div, Niezamknięty Tag i inne), który wychodzi z krzaków po przyjęciu questa.
  - Starcie to dotychczasowe zadanie z całą informacją zwrotną. Przegrany potwór ucieka i wraca jako Zemsta Buga (rewanż) blisko gracza.
  - Tabliczki z „lore”, ukryta polana ze skrzynią, czapki-nagrody nad ludzikiem.
  - Osiągnięcia w feedzie: Touch grass, Six seven, kod Konami, Speedrun any% i inne.
  - Koledzy z drużyny widoczni na mapie, z dymkiem 🆘 po prośbie o pomoc. Na rzutniku widać, ilu graczy jest w którym regionie.
  - Przełącznik „📋 Tryb listy” zostawia dotychczasową kolejkę zadań; światy 2–7 grają się na razie w trybie listy.
  - Nowe teksty reakcji z polskim slangiem (essa, aura, skill issue, sześć siedem).

### Changed
- Następny świat odblokowuje się po zaliczeniu 67% poprzedniego (wcześniej 70%), pod mem „six seven”.
- Propozycje nazw drużyn: Skibidi Divy, Six Seven Squad, Sigma Selektory i inne.

## [0.28.0] - 2026-11-06

### Added
- Gra „Bitwa o `<body>`” dla przedmiotu „Podstawy HTML i CSS”. Studenci wchodzą na `/gra` z kodem z rzutnika, a prowadzący zarządza grą w panelu → **Gra**.
  - Treść: 6 światów (decki `html-cw-1`, `html-cw-2`, `html-w-1`, `html-cw-5`, `html-cw-6`, `html-w-3`) i boss „Zupa z divów”. Razem 86 zadań głównych (ok. 117 minut dla przeciętnego studenta) i 64 rewanże.
  - 16 mechanik: pytanie, fakt czy fejk, pary, ułóż kod, luka, złap buga, kalkulator pudełka, wojna selektorów, emoji-rebus, zgadnij kolor, audyt, snajper selektorów, napraw stronę, odwzoruj, ustaw pudełka i telefon.
  - Rywalizacja drużyn: każdy gra na swoim komputerze, a wynik drużyny to średnia punktów plus bonusy. Są serie (×1,2 i ×1,5), łagodne karty chaosu (Comic Sans, tryb 1999, `row-reverse`, baner cookies, `!important`, tarcza) i ranking na żywo.
  - Rzutnik: kod do dołączenia, wyścig drużyn, top 10, feed, a na koniec podium i nagrody (MVP, Najdłuższa seria, Snajper, Pixel-perfect, Comeback, Kamikaze).
  - Nauka: po każdej odpowiedzi gracz widzi, dlaczego jego odpowiedź jest zła i dlaczego poprawna jest poprawna, podgląd na żywo i link do slajdu. Inne elementy:
    - rewanże na pojęcia, w których był błąd;
    - drabinka podpowiedzi w zadaniach z kodem i wzorzec z różnicami;
    - przypominajka przed światem i ściąga;
    - „Zapytaj drużynę”;
    - mapa opanowania pojęć i lista do powtórki.
  - Panel: zakładanie gry, start, pauza, +10 min i koniec, zarządzanie graczami, mapa ciepła pojęć dla grupy, najtrudniejsze zadania, wyniki CSV.
  - Strona „Sprawdź bank zadań” uruchamia każde zadanie z kodem w przeglądarce. Kod startowy ma nie przechodzić reguł, a wzorzec ma przechodzić wszystkie.
- Grafiki zastępcze do makiet w grze (`public/materialy/html-css/demo/`: scena, bluzy, baner, fala).

### Changed
- Migracje `0005_game` (tabele gry) i `0006_game_fk_on_delete` (usuwanie gry razem z kartami i graczami).

## [0.27.0] - 2026-11-04

### Added
- „AI w marketingu” zaj. 5 (`/s/ai-5`): slajd o Higgsfield jako platformie zbiorczej (modele wielu firm, ruchy kamery, szablony UGC, ceny i ograniczenia) i slajd o awatarach i reklamach UGC z AI (gdzie się sprawdzają, granice: fałszywe opinie, wizerunek, oznaczanie).
- 2 nowe pytania do puli egzaminacyjnej (razem 70).

### Changed
- Zaj. 5:
  - limity Flow przeliczone na Google AI Pro (1000 kredytów miesięcznie; Lite około 10, Fast około 20, Quality około 100);
  - zadanie 1 działa bez kreacji z zajęć 4, bo obrazy startowe można wygenerować w Gemini;
  - uwagi do CapCut: darmowe konto bez karty, znak wodny tylko przy elementach Pro, nie włączać okresu próbnego.

## [0.26.0] - 2026-10-28

### Added
- „AI w marketingu” zaj. 3 (`/s/ai-3`) rozbudowane z 21 do 29 slajdów:
  - przykłady w poleceniu (few-shot);
  - narzędzia modelu: wykonywanie kodu, kontekst z URL, wywoływanie funkcji;
  - długi kontekst;
  - „Get code”, czyli polecenie jako kod w Pythonie;
  - nowa część „AI Studio w pracy marketera”: zadania i ustawienia, pięć pytań przed publikacją, typowe błędy.
  - Wykład trwa teraz około 40 minut. Notatki podpowiadają, jak skrócić go do 30.
- 4 nowe pytania do puli egzaminacyjnej (razem 68).

## [0.25.0] - 2026-10-28

### Added
- „AI w marketingu” zajęcia 4–8 (`/s/ai-4` … `/s/ai-8`), każde z około 30 minutami wykładu, pokazem narzędzia i zadaniami na około 120 minut:
  - Zaj. 4 · Obraz w marketingu: generowanie a edycja, polecenie obrazowe, spójność produktu i postaci, packshot, formaty reklamowe, tekst na grafice, Gemini a ComfyUI, prawa i oznaczanie. Zadania: seria 4 spójnych kreacji, zdjęcie z telefonu do reklamy w trzech formatach.
  - Zaj. 5 · Wideo z AI: modele wideo, tekst i obraz do wideo, polecenie wideo, ograniczenia, Google Flow i Veo, koszty, montaż, oznaczanie. Zadania: scenariusz i storyboard, ujęcia w Flow, montaż w CapCut.
  - Zaj. 6 · Muzyka i dźwięk: sonic branding, Google Flow Music (Lyria), polecenie muzyczne, lektor AI, klonowanie głosu, prawa, miks. Zadania: jingle w trzech nastrojach, lektor, udźwiękowiony spot.
  - Zaj. 7 · Automatyzacje i agenci: model jako usługa, AI w scenariuszach Make, n8n i Zapier, człowiek w pętli, agent, narzędzia i MCP, ryzyka (wstrzykiwanie poleceń). Zadania: obsługa zgłoszeń w Make z Gemini, agent w Antigravity robi raport z danych kampanii (`materialy/ai-w-marketingu/kampania.csv`).
  - Zaj. 8 · Reklama, wyszukiwanie, prawo: AI w Advantage+, Performance Max i AI Max, AI Overviews i widoczność w czatach, AI Act (poziomy ryzyka, oznaczanie od sierpnia 2026), prawa autorskie, RODO, uprzedzenia, polityka AI w firmie. Zadanie: co AI mówi o marce. Próbny egzamin (8 pytań) i podsumowanie przedmiotu.
- Pula 64 pytań egzaminacyjnych z kluczem w `rozwiazania/ai-w-marketingu/` (tylko lokalnie).

### Security
- Wdrożenie pomija pliki CSV bez względu na wielkość liter w rozszerzeniu (wcześniej prywatny `Plany.Csv` trafiał do `/opt/study`, poza kontener i bez dostępu z sieci). Wyjątek: publiczne materiały w `public/materialy/`.
- Przedmiot „AI w marketingu”: prezentacja „Zaj. 3 · Google AI Studio” (`/s/ai-3`, 21 slajdów, 3 h). Około 30 minut wykładu: aplikacja Gemini, AI Studio i API, części AI Studio, wybór modelu, parametry (temperatura, poziom myślenia, długość, Top-P), instrukcja systemowa, wynik w JSON, odpowiedzi oparte na wyszukiwarce, multimodalność, generowanie i edycja obrazów, tryb Build, limity, klucz API i dane. Pokaz „jedno polecenie od pierwszej wersji do aplikacji” i trzy zadania po 40 minut: asystent kampanii w JSON, analiza reklamy konkurencji z nową grafiką, mini aplikacja w trybie Build.

## [0.24.0] - 2026-10-25

### Changed
- „Reklama w erze cyfrowej · Zaj. 2” (`/s/rec-2`) napisane od nowa jako „Reklama w sieci i Google Ads” (42 slajdy): rynek i formaty, trzy rodzaje aukcji, programmatic (RTB, DSP, SSP, PMP i umowy, kierowanie bez ciasteczek zewnętrznych, bezpieczeństwo marki i fałszywy ruch), Google Ads od środka (sieci, rodzaje kampanii, struktura konta, ustawienia kampanii i budżet), ranking reklamy i pięć jego elementów, wynik jakości szczegółowo (składniki, przykład, kolumny w panelu, jak poprawić, mity, wynik optymalizacji), kampania w wyszukiwarce (dopasowania, wykluczenia, raport wyszukiwanych haseł, RSA, siła reklamy, zasoby, strategie stawek, faza nauki), Performance Max, Zakupy, YouTube, AI Max, konwersje. Dwa slajdy „Pokaz na żywo” z trasą po panelu Google Ads w notatkach. Około 60 minut treści, bez zadań, briefu, pytań kontrolnych i „Zapasu”.
- Dotychczasowe zajęcia 4 (wyszukiwarka i e-commerce) połączone z zajęciami 2 i przeniesione do folderu „Reklama w erze cyfrowej · archiwum”.

## [0.23.0] - 2026-10-24

### Added
- Przedmiot „Reklama w erze cyfrowej”: cztery prezentacje na pozostałe zajęcia (laboratoria po 90 minut, około 20 minut wprowadzenia i 60–65 minut pracy studentów), zbudowane wokół jednej kampanii na grupę, której stroną docelową jest landing z zajęć 1:
  - „Zaj. 2 · Jak działa reklama w internecie” (`/s/rec-2`): rynek reklamy online w Polsce według IAB/PwC AdEx 2025, formaty i modele rozliczeń, aukcja, programmatic, lejek, brief. Zadania: odczyt raportu, polowanie na reklamy, policz aukcję, reklamy konkurencji w bibliotekach Meta i Google, brief kampanii.
  - „Zaj. 3 · Social media i twórcy” (`/s/rec-3`): struktura i cele w Meta, sygnały, Advantage+, kreacja i hook, AI w kreacji i jej oznaczanie, scenariusz wideo 15 s, oznaczanie współprac według UOKiK. Zadania: dopasuj cel, odbiorcy i budżet, trzy kreacje z AI, scenariusz wideo, ocena postów twórców.
  - „Zaj. 4 · Wyszukiwarka i e-commerce” (`/s/rec-4`): typy dopasowania i wykluczenia, RSA i zasoby, wynik jakości, zgodność reklamy i strony docelowej, Google Zakupy, Allegro Ads i retail media. Zadania: słowa kluczowe, reklama w arkuszu, audyt landingu w PageSpeed z poprawkami w Antigravity, Google Zakupy a Allegro, konkurencja w Centrum przejrzystości.
  - „Zaj. 5 · Pomiar, prywatność, AI i pitch” (`/s/rec-5`): rachunek od budżetu do zysku, piksel, Conversions API, UTM, przyrostowość, testy kreacji, DSA, Advantage+, Performance Max i AI Max, remarketing. Zadania: policz kampanię, plan pomiaru i UTM, test kreacji, algorytm czy człowiek, pitch kampanii.
- Każde z czterech zajęć ma quiz w części głównej, slajd „Pytania kontrolne” przed egzaminem z odpowiedziami w notatkach i punkty kontrolne czasu w notatkach każdego zadania. Zajęcia 3 mają slajd o platformach (Meta, TikTok, YouTube, LinkedIn) przed podziałem budżetu i zadanie „Który twórca?” w „Zapasie”. Zajęcia 5 mają w „Zapasie” zadanie z GA4 na koncie demo (analityka z karty przedmiotu).
- Rubryka zadań grupowych i indywidualnych według karty przedmiotu oraz wzorcowe odpowiedzi w `rozwiazania/reklama-cyfrowa/` (tylko lokalnie).

## [0.22.0] - 2026-10-23

### Added
- Nowy folder „Marketing internetowy” (bez przypisanego przedmiotu) z dwiema prezentacjami, każda na 90 minut wykładu i około 45 minut ćwiczeń na komputerach:
  - „SEO · Wykład i ćwiczenia” (`/s/seo`, 48 slajdów): jak działa wyszukiwarka i strona wyników z AI Overviews, wyszukiwania bez kliknięcia, intencja i długi ogon, źródła słów kluczowych i mapa słów kluczowych, title, opis, nagłówki, treść, adresy, linki wewnętrzne, obrazy, dane strukturalne, Core Web Vitals, indeksowanie mobilne, robots.txt i mapa witryny, canonical i przekierowania, JavaScript, linki zwrotne, E-E-A-T, SEO lokalne, AI Overviews i tryb AI, widoczność w czatach AI, treści z AI według zasad Google, Search Console. Ćwiczenia: anatomia wyników, audyt w PageSpeed Insights i źródle strony, słowa kluczowe z podpowiedzi i Google Trends, własny wynik w Google; „Zapas”: Rich Results Test i wizytówka w Mapach.
  - „Reklamy płatne · Wykład i ćwiczenia” (`/s/paid-ads`, 49 slajdów): media płatne, własne i pozyskane, modele rozliczeń, platformy, aukcja i ranking reklamy w Google, wynik jakości z przykładem liczbowym, aukcja w Meta, rodzaje kampanii Google Ads, typy dopasowania i słowa wykluczające, RSA i zasoby, struktura konta i inteligentne stawki, Meta (struktura, cele, odbiorcy, kreacja), Advantage+, TikTok i LinkedIn, metryki, rachunek od budżetu do zysku, piksel, Conversions API i Consent Mode, UTM, atrybucja, przyrostowość, budżet i faza nauki, DSA i oznaczanie reklam. Ćwiczenia: Biblioteka reklam Meta, Centrum przejrzystości reklam Google, kampania w arkuszu, rachunek kampanii; „Zapas”: Planer słów kluczowych i pytanie o dwie kampanie.
- Część slajdów pochodzi z „Podstaw HTML i CSS” (W3, W4), „Social media Ads · Ćw. 1” i prezentacji o GA4, z dopasowanymi notatkami.

## [0.21.0] - 2026-10-17

### Added
- Prezentacja „Testy A/B · Wykład” (`/s/testy-ab`, folder i przedmiot „Optymalizacja konwersji”): wykład na 90 minut rozbudowany z 16-slajdowej prezentacji Keynote. Cztery obrazki z przykładami testów z oryginału (OptiMonk: opinie na karcie produktu, nagłówek i korzyści, licznik czasu, okienko z pytaniem) w `public/decks/testy-ab/`. Doszły: współczynnik konwersji i CRO, hipoteza, priorytety ICE, metryka główna i ochronne, podział ruchu, SRM i test A/A, statystyka bez wzorów (wartość p, istotność, przedział ufności, moc, MDE, tabela wielkości próby, czas trwania, podglądanie), trzy możliwe wyniki, pułapki (efekt nowości, sezon, mieszanie grup), ciemne wzorce, A/B/n, MVT, split URL i bandyci, narzędzia po Google Optimize, testy w Meta, Google Ads i e-mailach. Case study z oryginału jest pytaniem kontrolnym. 43 slajdy, notatki z etykietami na każdym.

## [0.20.0] - 2026-10-17

### Added
- Prezentacja „Analityka internetowa i GA4 · Wykład” (`/s/analityka-internetowa`, folder „Google Analytics”): alternatywna, rozszerzona wersja wykładu o Google Analytics, sam wykład na około 100 minut. Dochodzą: cykl od pytania do decyzji, cztery rodzaje analityki, metryka i wymiar, KPI a metryki próżności, plan pomiaru, metody zbierania danych, ciasteczka własne i zewnętrzne (stan Chrome po 2025), przyczyny braków w danych, jakość danych, struktura konta GA4 i retencja, warstwa danych i lejek e-commerce, domyślne grupy kanałów, porównania, kohorty, testy A/B, korelacja a przyczynowość, pułapki raportów (próbkowanie, progi, retencja), Search Console, Looker Studio, BigQuery i AI w analityce. Slajdy o samym GA4 są wspólne z wersją „Wykład i warsztat”. 59 slajdów, notatki z etykietami na każdym.

## [0.19.0] - 2026-10-17

### Added
- Prezentacja „Marketing automation · Wykład” (`/s/marketing-automation`, folder „Marketing automation”): wykład na 90 minut rozbudowany z 15-slajdowej prezentacji. Zawiera definicję i obszary automatyzacji, ścieżkę klienta, regułę wyzwalacz-warunek-akcja, dane, segmenty, lead scoring i personalizację, pięć scenariuszy z miarami (powitanie, porzucony koszyk, po zakupie, reaktywacja, lead nurturing), platformy MA a iPaaS, Make z dwoma przykładami, porównanie Make, Zapier i n8n, AI, zgody według Prawa komunikacji elektronicznej, dostarczalność (SPF, DKIM, DMARC, wypisanie jednym kliknięciem), metryki i pułapki. „Zapas”: projekt automatyzacji na kartce i pytanie o zgody. 42 slajdy, notatki z etykietami na każdym.

## [0.18.0] - 2026-10-16

### Added
- Prezentacja „Google Analytics · Wykład i warsztat GA4” (`/s/google-analytics`, folder „Google Analytics”, bez przypisanego przedmiotu), przebudowana z prezentacji „Google Analytics” 2024/2025 i poprawiona do stanu GA4 z 2026: kluczowe zdarzenia zamiast konwersji, dwa modele atrybucji (oparty na danych i ostatnie kliknięcie), ciasteczka `_ga` i `_ga_<id>` zamiast `_gid`/`_gat`, Consent Mode v2, aktualna definicja sesji z zaangażowaniem i ścieżki raportów. Wykład 45 minut, plan pokazu interfejsu na koncie demo Google Merchandise Store, cztery zadania dla studentów i „Zapas” z lejkiem w eksploracjach. 41 slajdów, notatki z etykietami na każdym.

## [0.17.0] - 2026-10-16

### Added
- „Podstawy HTML i CSS”, zjazd 2 z AI: „Ćw. 3 · Agent pisze, Wy oceniacie” (IDE, pięć poziomów pomocy AI, Antigravity, Cursor, Copilot, Claude Code i Codex, pokaz jednego polecenia w dwóch agentach, landing z agentem, pięć zmian CSS ręcznie), „Ćw. 4 · API i automatyzacje” (zapytania do API NBP i Open-Meteo w przeglądarce, JSON, widżet z kursem albo pogodą zrobiony z agentem, klucze API, iPaaS: Make, Zapier, n8n, formularz zapisujący zgłoszenia w Arkuszu Google przez webhook w Make) i „W2 · Jak programy rozmawiają ze sobą” (URL, DNS, HTTP i kody odpowiedzi, GET i POST, API i REST, API w marketingu, webhooki i iPaaS, AI przez API, agent z narzędziami, MCP).
- Paczka `materialy/html-css/api-start.zip`: działające widżety `api/kurs.html` (API NBP) i `api/pogoda.html` (Open-Meteo) oraz formularz do podpięcia pod webhook.
- Frontmatter `order`: kolejność prezentacji w folderze. Folder „Podstawy HTML i CSS” pokazuje zajęcia w kolejności semestru.
- Rozwiązania ćw. 3 i 4 oraz osiem pytań o API, automatyzacje i AI w puli testowej (38 pytań).

### Changed
- Nowa kolejność semestru „Podstaw HTML i CSS” po pierwszym zjeździe: W1 to „Pierwszy CSS” (dotychczasowe ćw. 3, tak jak odbył się wykład), pudełka i karty przechodzą na ćw. 5 (z „wojną selektorów” z dawnego W3), flexbox i strona na telefonie łączą się w ćw. 6, W3 to HTML dla ludzi, Google i czytników ekranu razem z HTML a XHTML, ćw. 7 to szlify, audyt i publikacja, ćw. 8 pokaz projektów i powtórka, W4 ma krótszą część o AI i powtórkę dopasowaną do nowych wykładów. Kamienie milowe projektu przenumerowane.
- Dawne wykłady „Jak działa WWW” i „CSS: kaskada, pudełka i układ” przeniesione do folderu „Podstawy HTML i CSS · archiwum” (`/s/html-arch-www`, `/s/html-arch-css`); ich slajdy są w nowych prezentacjach.

## [0.16.0] - 2026-10-09

### Added
- Prezentacja „Social media Ads · Ćw. 1” (`/s/sma-cw-1`, folder „Social media Ads”): powitanie przeniesione z pierwszych zajęć i dopasowane do przedmiotu (kim jestem, pomysł na zajęcia, materiały, zasady, projekt semestralny), potem część merytoryczna na ok. 40 minut: post a reklama, aukcja reklamowa, struktura konta, cele, platformy, metryki, targetowanie, kreacja, ćwiczenie w Bibliotece Reklam, quiz o ROAS. Na końcu sekcja „Zapas” (budżet i faza nauki, zmęczenie reklamą, odrzucenia). 28 slajdów, notatki z etykietami na każdym.

## [0.15.0] - 2026-10-02

### Changed
- Notatki prelegenta we wszystkich 12 prezentacjach „Podstaw HTML i CSS” napisane od nowa (391 slajdów, średnio około 125 słów na slajd). Każda notatka mówi, o czym jest slajd, rozwija skróty i wyjaśnia pojęcia, opisuje kod, tabelę albo schemat element po elemencie, podaje typowe błędy studentów i odpowiedzi do quizów z uzasadnieniem. Wskazówki organizacyjne (czas, co pominąć, plan B) są na końcu notatki.
- Notatki mają etykiety (`**O czym mówisz:**`, `**Pojęcia:**`, `**Co widać:**`, `**Pułapki:**`, `**Czas:**`), pogrubione na stronie notatek w panelu i w oknie prelegenta. Kod w odwrotnych apostrofach jest wyróżniony w obu miejscach.
- Okno prelegenta (klawisz P): notatki mają własną kolumnę na całą wysokość okna, z akapitami, zamiast wąskiego pola pod podglądem następnego slajdu. Podgląd następnego slajdu jest mniejszy i stoi pod bieżącym. Po zmianie slajdu notatki zaczynają się od góry.

## [0.14.0] - 2026-10-02

### Added
- Biblioteka prezentacji w panelu: wyszukiwarka nad listą (tytuł, opis, folder; bez rozróżniania polskich znaków) i foldery zwijane jednym kliknięciem. Folder ustawia się we frontmatterze prezentacji: `folder: Nazwa`.
- Folder „Podstawy HTML i CSS” z 12 prezentacjami przedmiotu.
- Przycisk „Notatki” przy każdej prezentacji i strona `/panel/decks/<slug>/notes`: notatki prelegenta slajd po slajdzie jako scenariusz zajęć, z linkami do slajdów i układem do druku. Strona jest za logowaniem, bo notatki zawierają klucze do zadań.
- Na karcie prezentacji liczba slajdów i informacja, ile z nich ma notatki.

### Changed
- „Ćw. 1” z Podstaw HTML i CSS zaczyna się slajdami powitalnymi z „Prezentacji 1” (kim jestem, czym się zajmuję, pomysł na zajęcia, obecność, co czytać, zasady zaliczenia). Slajd o pomyśle na zajęcia dopasowany do przedmiotu. Start zajęć ma teraz 20 minut, zadanie „O mnie” 10 minut.
- Lista prezentacji sortuje liczby w tytułach numerycznie („Prezentacja 10” po „Prezentacja 9”).

## [0.13.0] - 2026-10-02

### Added
- „Podstawy HTML i CSS”, etap 4, komplet 12 prezentacji: „Ćw. 7 · Budujemy z AI” (`/s/html-cw-7`), „Ćw. 8 · Publikacja i oddanie projektu” (`/s/html-cw-8`), „W4 · Jak dziś powstają strony” z powtórką i próbnym testem (`/s/html-w-4`).
- Materiały prowadzącego w `rozwiazania/html-css/` (poza serwerem): pula 30 pytań testowych z kluczem, rubryka oceny projektu, polecenia do pokazów agenta, rozwiązania wszystkich zadań.

## [0.12.0] - 2026-10-02

### Added
- „Podstawy HTML i CSS”, etap 3: „Ćw. 5 · Układ strony na flexboksie” (`/s/html-cw-5`), „Ćw. 6 · Strona na telefonie i formularz” (`/s/html-cw-6`), „W3 · CSS: kaskada, pudełka i układ” (`/s/html-w-3`, z quizem „wojna selektorów”).
- `FlexLab`: przełączniki `flex-direction`, `justify-content`, `align-items` i `gap` z podglądem i kodem CSS; `only="…"` ogranicza zestaw przełączników.
- `Browser phone` (ramka telefonu, 375 px) i `nomedia` (arkusz bez reguł `@media`): ta sama strona przed i po dopasowaniu do telefonu.
- `CodeDemo small`: mniejszy kod, gdy przykład ma kilkanaście linii.

## [0.11.0] - 2026-10-02

### Added
- „Podstawy HTML i CSS”, etap 2: „Ćw. 3 · Pierwszy CSS” (`/s/html-cw-3`), „Ćw. 4 · Box model” (`/s/html-cw-4`), „W2 · HTML dla ludzi, Google i czytników ekranu” (`/s/html-w-2`).
- `Quiz`: pytanie z odpowiedziami do kliknięcia, wyjaśnieniem i poprawną odpowiedzią w wydruku.
- `BoxModel`: suwaki margin, border i padding z przełącznikiem `box-sizing`, rysunkiem pudełka i kodem CSS.
- `Row` (elementy obok siebie) i `Browser css="…"` (ta sama strona z innym arkuszem): slajd „ten sam HTML, trzy arkusze”.
- Zabawa „Odwzoruj obrazek” (trzy poziomy), ściąga CSS, strona `wizytowka.html` z trzema arkuszami.

### Changed
- Kliknięcie w pole, suwak lub etykietę na slajdzie nie przełącza slajdu, a strzałki w polu należą do pola.
- Stan quizu i suwaków jest wspólny dla okna prezentacji i okna prelegenta (`useSyncedState`).

## [0.10.0] - 2026-10-02

### Added
- Przedmiot „Podstawy HTML i CSS”, etap 1: „Ćw. 1 · Jak działa strona i pierwszy HTML” (`/s/html-cw-1`), „Ćw. 2 · Linki, obrazy, tabele i struktura strony” (`/s/html-cw-2`), „W1 · Jak działa WWW” (`/s/html-w-1`). Każdy slajd ma notatki prelegenta, każda sekcja punkt kontrolny czasu, każdy deck sekcję „Zapas” z dodatkowymi zadaniami.
- Kolorowanie HTML i CSS w blokach kodu (`lib/highlight.ts`); nazwa pliku nad blokiem z meta ` ```html title="index.html" `; blok ` ```text ` bez kolorowania.
- Komponenty `CodeDemo` (kod obok wyniku w odizolowanej ramce), `Browser` (strona z `public/materialy` w oknie przeglądarki, także bez CSS), `Anatomy` (kod rozłożony na podpisane części), `Download` (plik dla studentów).
- Piaskownica: `/piaskownica/<prezentacja>/<demo>` otwiera kod ze slajdu w edytorze z podglądem na żywo, `/piaskownica` to pusta piaskownica. Szkic w `localStorage`, reset, pobranie jako `index.html`. Bez konta, bez zapisu na serwerze.
- Materiały dla studentów w `public/materialy/html-css/`: strona przykładowa „Kawiarnia BREW” (wzór projektu zaliczeniowego), ściąga HTML, paczka zdjęć (`npm run materials:pack`).
- Testy: każdy slajd każdej prezentacji się kompiluje, identyfikatory dem są unikalne, linki do materiałów wskazują istniejące pliki, archiwa zip zgadzają się ze źródłami.

### Changed
- Kolory składni kodu przez tokeny `--uni-code-*` zamiast wartości wpisanych na sztywno.
- Linki w treści slajdów są widoczne (kolor uczelni, podkreślenie); wcześniej nie różniły się od tekstu.

### Security
- Podgląd kodu działa w ramce `sandbox` bez skryptów i bez dostępu do aplikacji; kod startowy piaskownicy jest czytany na serwerze z pliku prezentacji, nigdy z adresu.
- Katalog `rozwiazania/` (klucze do zadań) jest wykluczony z obrazu Dockera i z synchronizacji na serwer.

## [0.9.0] - 2026-09-19

### Added
- „Prezentacja 3” (`/s/prezentacja-3`): od pomysłu do aplikacji z AI — Google Stitch i Claude Design, czym jest IDE, iPaaS (n8n, Make), vibe coding, agenci do kodu (Antigravity, Claude Code, Codex), darmowy rok Google AI Plus dla studentów w Polsce (do 31.12.2026). Stan: wrzesień 2026.
- Komponent `IdeMock`: schematyczne okno IDE (pliki, edytor, terminal, agent AI) z wersją na telefon.

## [0.8.0] - 2026-09-19

### Added
- „Prezentacja 2” (`/s/prezentacja-2`): narzędzia AI w praktyce — Suno, Nano Banana 2/Pro, Midjourney, Veo 3.1, Gemini Omni, Seedance 2.5 (i koniec Sory), Google Labs (Flow, Pomelli, Stitch, Opal, Mixboard, Gemini Notebook), Project Genie, LM Studio, ComfyUI. Stan narzędzi: wrzesień 2026. Wątek przewodni: kampania jednej marki budowana w parach.
- Komponenty warsztatowe: `Tools`/`Tool`, `PromptParts`, `Exercise`, `NodeFlow` (z wersją na telefon).
- Test: każda prezentacja ma tytuł z frontmattera (błąd YAML nie przejdzie po cichu).

## [0.7.0] - 2026-09-19

### Added
- Prezentacja 1: slajd o skrzywieniach modelu (tłumaczenie „the doctor / the nurse…” — kogo model wybiera) i slajd „Tak wygląda halucynacja” (zmyślony wyrok z pieczątką, sprawa Mata v. Avianca). Komponenty `BiasGrid`/`BiasBars` i `Hallucination`.

### Changed
- Telefon: animacje startują dopiero, gdy slajd wjedzie na ekran (wcześniej wszystkie kończyły się zaraz po wczytaniu strony).
- Telefon: drzewo budowania zdania jako trzy animowane ścieżki jedna pod drugą (zamiast statycznej listy).
- Uwaga (self-attention): kolumny proporcjonalne do długości słów — na telefonie słowa nie są ucinane.

## [0.6.1] - 2026-09-19

### Changed
- Prezentacja ćw. 1 nazywa się „Prezentacja 1” (`/s/prezentacja-1`), bez nazwy przedmiotu e-marketing; stary adres przekierowuje na nowy.

### Removed
- Prezentacja demonstracyjna „Analityka internetowa”.

## [0.6.0] - 2026-09-19

### Added
- Wybór przedmiotu przy otwieraniu prezentacji (Prezentacje → uczelnia → przedmiot): nazwa przedmiotu na slajdzie tytułowym i w stopce (`?course=`). Linki z grup, pulpitu i stron dla studentów otwierają prezentację z przedmiotem grupy.
- Przedmioty przypisane do uczelni (migracje `0003`, `0004` z uzupełnieniem na podstawie grup); przedmiot bez uczelni = wspólny.
- Słowniczek na slajdach (`Explain`/`Term`): trudne pojęcia wyjaśnione w kontekście; oś czasu z objaśnieniami teorii.
- Ćw. 1: pełniejsza część o AI na podstawie opowieści FT — embeddingi krok po kroku, uwaga z zaimkami, greedy vs beam search; aktualne narzędzia (Nano Banana Pro, Veo 3, Sora 2, Suno, ElevenLabs, Claude Code, AlphaFold).

### Fixed
- PDF: animowane elementy drukowały się puste. Telefon: drzewo zdania jako lista. Przesunięcia elementów po animacji. Zob. `AUDIT.md` (P1–P7).

## [0.5.0] - 2026-09-19

### Added
- Prezentacja „E-marketing & automation marketing — ćwiczenia 1” (WSB) przeniesiona z .pptx do nowego formatu: 48 slajdów, 4 sekcje, notatki prelegenta, zoptymalizowane obrazy (3,7 → 2,1 MB). Dane logowania do stron testowych celowo pominięte (prezentacje są publiczne).
- Logo uczelni (WSB Merito, DSW Ideis, PWr) w stopce i na slajdzie tytułowym, przełączane razem ze skórką; w trybie ciemnym na jasnej podkładce.

## [0.4.0] - 2026-09-19

Audyt całej aplikacji — szczegóły w `AUDIT.md`.

### Added
- Osobne okno prelegenta (P): bieżący i następny slajd, notatki, zegar; synchronizacja z oknem prezentacji. N — notatki na slajdzie.
- Archiwum grup i przedmiotów z przywracaniem; potwierdzenie przed archiwizacją i usunięciem tematu.
- Skrypt wdrożenia `deploy/deploy.sh` (backup, obraz z tagiem commita, healthcheck, automatyczny powrót), healthcheck aplikacji w compose.
- CI (GitHub Actions) i testy integracyjne na Postgresie (`npm run test:db`).
- Migracja `0002`: unikalność zajęć (grupa, termin).

### Fixed
- Zajęcia zarchiwizowanych grup nie pojawiają się już na pulpicie ani w „Czy te zajęcia się odbyły?”.
- Import planu: pliki w Windows-1250, nagłówek „Data Zajęć”, powtórzone wiersze pomijane.
- Edycja nieistniejącego tematu/zajęć zwraca 404 zamiast błędu serwera; walidacja stawki w polu formularza.

### Security
- Limit prób logowania liczony po prawdziwym IP klienta za Cloudflare (`CF-Connecting-IP`) + globalny limit.
- Nagłówki: HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, CSP frame-ancestors; bez `X-Powered-By`.
- Kopie bazy dostępne tylko dla roota (700/600).

### Removed
- Prezentacja demo (wzorcem jest „Analityka internetowa”), nieużywane stałe i helpery.

## [0.3.0] - 2026-09-18

### Added
- Import planu zajęć z eksportu „Plan dla prowadzącego” (CSV, format DSW): podgląd zmian, tworzenie przedmiotów, grup (tryb z CwS/CwN) i zajęć, aktualizacja sal i godzin przy ponownym imporcie, lista zajęć usuniętych z planu (bez kasowania). Panel → Grupy → „Importuj plan z uczelni”.

## [0.2.1] - 2026-09-18

### Added
- Tryb czytania na telefonie (pion, ≤700 px): slajdy jeden pod drugim, czytelna typografia, kolumny w jednej, kotwice `#numer`.

### Fixed
- Eksport PDF drukował tylko 1 slajd (preflight Tailwind ukrywa `[hidden]` z `!important`); teraz wszystkie, 1920×1080.
- `---` wewnątrz bloku kodu nie dzieli już slajdu.
- Notatki prelegenta przed layoutem nie psują rozpoznania slajdu tytułowego/sekcji.
- Kolorowanie składni z zestawem słów kluczowych per język (JS/Python/SQL).
- Importer: obrazy stron i zrzuty jako `FullImage fit` (bez przycinania).

### Performance
- Kroje slajdów ładowane tylko na trasie `/s/`; panel i logowanie nie pobierają ich (było 32 preloady fontów na każdej stronie).

## [0.2.0] - 2026-09-18

### Added
- Wygląd slajdów z projektu Claude Design: tokeny i kroje per uczelnia (WSB niebieski/Figtree, DSW amarant/Figtree, PWr ceglany/Lato), scena 1920×1080, tryb ciemny (klawisz D, `?theme=dark`).
- Nowe layouty: Head z kickerem, Agenda, Stat (duża liczba), Ask (pytanie do sali), Contact, Panel, Caption, Mark, Badge; stopka z paskiem postępu sekcji.
- Automatyczne klasy projektu dla list, tabel (kolumny liczbowe) i kodu z kolorowaniem składni.
- Automatyczne dopasowanie za wysokiej treści slajdu (min. 70%).
- Wzorcowy wykład „Analityka internetowa” (14 slajdów).

### Changed
- Kolory znaczków uczelni w panelu zgodne z nowymi tokenami.

## [0.1.1] - 2026-09-18

### Fixed
- Odstępy między polami i przyciskami (program przedmiotu, publiczna strona grupy); zmierzone automatycznie na 375/768/1024/1440 px.
- Układ programu przedmiotu na telefonie, bocznych kart grupy na średnich ekranach, pole notatek zajęć (teraz wieloliniowe).
- Oś wykresu zarobków na okrągłych kwotach; jednoliterowe miesiące na telefonie.

### Changed
- Spójna hierarchia przycisków (główny / drugorzędny / obrys / ikona), własny znacznik sekcji rozwijanych.

## [0.1.0] - 2026-09-18

### Added
- Silnik slajdów MDX z trzema skórkami uczelni (WSB, DSW, PWr), trybem prelegenta, pełnym ekranem i eksportem PDF.
- Panel wykładowcy za logowaniem: pulpit, grupy, przedmioty i programy, stawki z historią, zarobki z wykresem i eksportem CSV.
- Publiczna strona grupy `/g/<kod>` z programem i slajdami w barwach uczelni.
- Importery szkiców prezentacji z `.pptx` i PDF.
- Baza Postgres 16 (Drizzle), migracje przy starcie kontenera, codzienny backup z rotacją 14 dni.
- Wdrożenie na Hetzner (docker compose, nginx, Let's Encrypt) pod study.growthhacking.pl.

### Security
- Logowanie hasłem (scrypt), podpisana sesja HttpOnly, limit prób logowania, autoryzacja w każdej akcji serwera.
