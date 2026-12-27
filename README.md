# Study

Prezentacje w czterech skórkach uczelni (WSB / DSW / PWr / UO) + panel grup i zarobków.

```bash
npm install
npm run db:start     # lokalny Postgres 16 (Homebrew) w .pgdata, port 54329
npm run db:migrate   # migracje (migrations/)
npm run db:seed      # dane demo (tylko lokalna baza)
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + testy jednostkowe
npm run test:db      # testy integracyjne na bazie study_test (createdb -h 127.0.0.1 -p 54329 -U study study_test)
```

CI (GitHub Actions, `.github/workflows/ci.yml`): lint, typy, testy z Postgres, build — na każdy push do `master`.

Pierwsze uruchomienie lokalnej bazy: `LC_ALL=C initdb -D .pgdata -U study --auth=trust -E UTF8 --locale=C`, potem
`npm run db:start` i `createdb -h 127.0.0.1 -p 54329 -U study study`. `.env.local` wg `.env.example`.

Nowa migracja: zmień `db/schema.ts`, potem `npm run db:generate`. Nie edytuj migracji już zastosowanych.

## Import starych prezentacji

```bash
npm run import:setup                          # raz: venv z python-pptx i PyMuPDF
npm run import:pptx -- ~/Downloads/wyklad.pptx
npm run import:pdf -- ~/Downloads/wyklad.pdf --slug analityka-3
```

Powstaje szkic `content/decks/<slug>.mdx` (status: draft) i obrazy w `public/decks/<slug>/`. Szkic trzeba
zredagować: dobrać layouty, poprawić podział na slajdy, usunąć `status: draft`.

Prezentacja: `/s/<slug>?uni=wsb|dsw|pwr|uo` (opcjonalnie `&theme=dark`; bez `uni` obowiązuje `uni:` z frontmattera, a potem `wsb`). Klawisze: ←/→ nawigacja, T uczelnia, D tryb ciemny,
P okno prelegenta (bieżący i następny slajd, notatki, zegar; synchronizuje się z prezentacją), N notatki na slajdzie, F pełny ekran. Ctrl/Cmd+P eksportuje PDF (1 slajd = 1 strona 1920×1080). W panelu (Prezentacje → uczelnia) przy każdym przedmiocie jest „PDF”: otwiera prezentację z `?print=1`, która po wczytaniu krojów i obrazków sama otwiera okno druku (wybierz „Zapisz jako PDF”).

Wygląd slajdów pochodzi z projektu Claude Design (`app/uni-slides.css`, scena 1920×1080). Layouty MDX
(`components/slides/layouts.tsx`): `TitleSlide`, `Section`, `Topic` (okładka tematu w środku bloku, nie dzieli paska postępu), `Head`, `TwoCol`/`Col`, `Agenda`/`AgendaItem`, `Stat`,
`Quote`, `Ask`, `FullImage`, `Contact`/`ContactColumn`/`ContactItem`, `Panel`, `Caption`, `Mark`, `Badge`, `Notes`.
Opowieść i animacje (`story.tsx`): `Timeline`, `Explain`/`Term` (słowniczek), `Tokens`, `Attention`, `NextToken`,
`EmbeddingBars`, `SentenceTree`, `BiasGrid`/`BiasBars`, `Hallucination` i inne. Warsztaty (`practice.tsx`):
`Tools`/`Tool` (karty narzędzi), `PromptParts` (anatomia promptu), `Exercise` (ćwiczenie z czasem), `NodeFlow`, `IdeMock` (schemat okna IDE).
Strony WWW (`web.tsx`): `CodeDemo` (kod obok wyniku), `Browser` (strona z `public/materialy` w oknie przeglądarki), `Row` (elementy obok siebie), `Anatomy` (kod rozłożony na podpisane części), `Download` (plik dla studentów), `Quiz` (pytanie z odpowiedziami do kliknięcia), `BoxModel` (box model na suwakach), `FlexLab` (flexbox na przełącznikach).
Zwykłe listy, tabele i bloki kodu z Markdownu dostają style projektu automatycznie (`lib/rehype-uni.ts`); bloki `html`, `css`, `js`, `python`, `sql` są kolorowane (`lib/highlight.ts`), `text` nie.
Za wysoka treść slajdu jest proporcjonalnie pomniejszana (min. 70%). Przykład: `content/decks/prezentacja-1.mdx`.

Nowa prezentacja: dodaj `content/decks/<slug>.mdx` (wzór: `prezentacja-1.mdx`, warsztat: `prezentacja-2.mdx`).
Wartości z dwukropkiem we frontmatterze (np. `description`) bierz w cudzysłów — test `lib/decks.test.ts` to sprawdza.
Frontmatter `owner: e-mail` przypisuje prezentację kontu (panel → Konta); bez niego należy do właściciela aplikacji. Każde konto widzi w panelu tylko swoje prezentacje.
Frontmatter `folder: Nazwa` grupuje prezentacje w folder w panelu (Prezentacje); bez niego prezentacja trafia do „Bez folderu”. `order: N` ustawia miejsce w folderze (np. kolejność zajęć w semestrze); prezentacje bez `order` idą na koniec, alfabetycznie po tytule.
Notatki prelegenta (`<Notes>`) widać w oknie prelegenta (P), na slajdzie (N) oraz jako scenariusz w panelu: Prezentacje → „Notatki” (`/panel/decks/<slug>/notes`, do druku przez Ctrl/Cmd+P). Notatki i klucze quizów dostaje tylko zalogowany właściciel prezentacji: na rzutniku zaloguj się przed zajęciami. Bez logowania quiz działa, ale odpowiedź sprawdza serwer (`components/slides/SealedQuiz.tsx`).

Jak pisać notatki: akapity oddzielone pustą linią, każdy zaczyna się pogrubioną etykietą. Kolejność: `**O czym mówisz:**` (treść do powiedzenia), `**Co widać:**` (kod, tabela albo schemat element po elemencie), `**Pojęcia:**` (każdy termin i skrót ze slajdu rozwinięty i wyjaśniony), `**Pułapki:**` (typowe błędy i pytania), na końcu `**Czas:**` i wskazówki organizacyjne. Znaczniki i kod w odwrotnych apostrofach. Notatka ma wystarczyć prowadzącemu, który nie zna tematu.

### Kod na slajdach i piaskownica

```mdx
<CodeDemo id="naglowki" title="Nagłówki">

```html title="index.html"
<h1>Cześć</h1>
```

```css
h1 { color: tomato; }
```

</CodeDemo>
```

- Puste linie wokół bloków kodu są obowiązkowe. Kod HTML i CSS tylko w blokach albo w `odwrotnych apostrofach`: goły `<znacznik>` lub `{` w tekście MDX to błąd składni (wyłapie go `npm test`).
- `id` (małe litery, cyfry, myślniki; unikalne w prezentacji) dodaje link „Otwórz w piaskownicy” → `/piaskownica/<slug>/<id>`. Zmiana `id` osieroca szkice zapisane u studentów.
- Obok siebie mieści się około 45 znaków w linii i 15 linii. Dłuższy kod: `stack` (kod nad wynikiem). `zoom="1.2"` zmienia skalę podglądu, `interactive` włącza mysz w podglądzie (`:hover`, formularze), `compact` zostawia sam przycisk do piaskownicy.
- Podgląd nie dokłada własnych stylów: wygląda jak ten sam kod w przeglądarce. Adresy względne (`img/gory.jpg`, `kontakt.html`) trafiają do `public/materialy/html-css/demo/`.
- `<Browser src="/materialy/html-css/demo/index.html" url="kawiarnia-brew.pl" zoom="1.3" />` pokazuje gotową stronę; `nocss` usuwa z niej style.
- `<Anatomy parts='<a:znacznik|href:atrybut|=:|"x.html":wartość' />`: części rozdziela `|`, etykieta stoi po ostatnim dwukropku, pusta etykieta = fragment bez podpisu.
- `<Quiz question="…" answers="A|B|C" correct="2" why="…" />`: `correct` liczone od 1, fragmenty w odwrotnych apostrofach stają się kodem; cudzysłów w odpowiedzi wymaga `answers='…'`.
- Demo z dwoma blokami kodu obok podglądu mieści razem około 10 linii (bez słowniczka pod spodem). Dłuższy kod jest przycinany, nie pomniejszany; `small` mieści około 14 linii.
- `<Browser … phone />` to ramka telefonu; z `css="…/style.css" nomedia` pokazuje stronę bez reguł `@media`.
- Wbudowany podgląd w aplikacji Claude nie wczytuje obrazów i arkuszy w ramkach `sandbox`; w Chrome, Edge i Firefoksie działa.

Materiały dla studentów leżą w `public/materialy/` (serwowane publicznie). Po zmianie plików źródłowych paczek: `npm run materials:pack`.
Rozwiązania zadań: `rozwiazania/` (poza obrazem Dockera i serwerem). Ilustracje strony przykładowej: `python3 scripts/materials/make-demo-images.py` (macOS).

## Gry drużynowe: „Bitwa o <body>” (HTML i CSS) i „Bitwa o TOP 1” (SEO)

Jeden silnik, dwie paczki gier (`lib/game/packs/`): `html` i `seo`. Gra HTML: 6 światów (decki `html-cw-1`, `html-cw-2`, `html-w-1`, `html-cw-5`, `html-cw-6`, `html-w-3`) i boss, 16 mechanik zadań, ok. 100 minut dla przeciętnego studenta.

**Jak poprowadzić:**
1. Panel → **Gra** → „Nowa gra”: wybór gry (HTML/CSS albo SEO), czat włączony lub nie, maks. osób w drużynie, nazwy drużyn, karty chaosu.
2. „Otwórz rzutnik ↗” na projektor: duży kod, potem wyścig drużyn, top 10 i feed, na koniec podium i nagrody.
3. Studenci wchodzą na `/gra`, wpisują kod, nick, emoji i wybierają drużynę. Dostają 4-cyfrowy PIN do powrotu po zamknięciu przeglądarki (nick + PIN).
   - **Drużyny zakładane przez studentów** (każda gra): w „Nowa gra” wybierz „Studenci zakładają własne” i limit drużyn. Przy dołączaniu jest „Załóż drużynę” (nazwa 2–24 znaki, wolne emoji), w lobby „Zmień drużynę”. Pusta drużyna założona przez studenta znika. Nazwy i nicki z przekleństwami są odrzucane (`isOffensive` w `lib/game/censor.ts`), reguły w `lib/game/teams.ts`. Na stronie gry przełącznik trybu, dodawanie, zmiana nazwy i usuwanie pustych drużyn.
4. „▶ Start”, w razie potrzeby „⏸ Pauza” (odpowiedzi są wtedy odrzucane), „🏁 Koniec”. **Gry nie kończą się same** (od 0.87.0, `lib/game/clock.ts`): każda nowa gra jest bez limitu czasu, studenci grają, ile chcą; kończy ją tylko „🏁 Koniec”, a „↺ Otwórz grę ponownie” przywraca grę. Wyjątek: „Wojna agencji” ma pole „Tempo rund” (rundy zmieniają się z zegarem, „+10 min” przesuwa finał), a po czasie rund zostaje w finale bez odliczania.
5. Po grze: „Co sprawia problem” (pojęcia z największym odsetkiem błędów, 5 najtrudniejszych zadań) i „Wyniki CSV”.

**Zasady:** wynik drużyny to średnia punktów członków plus bonusy (+300 za pierwszą drużynę z ukończonym światem, +1000 za bossa pokonanego przez co najmniej połowę drużyny). Seria 3 poprawnych daje ×1,2, seria 5 daje ×1,5 i kartę chaosu dla drużyny. Karty są wyłącznie kosmetyczne (Comic Sans, tryb 1999, odwrócone odpowiedzi, baner cookies) albo dają ×2 za następne zadanie i tarczę; nikt nie traci punktów. Każde zadanie ma informację zwrotną: dlaczego wybrana odpowiedź jest zła, wyjaśnienie, podgląd na żywo i link do slajdu. Po nieczystym rozwiązaniu wraca rewanż na to samo pojęcie (za 50% punktów). Zadania z kodem mają drabinkę podpowiedzi (−25%, −50%) i po 5 nieudanych próbach wzorzec z różnicami.

**Treść:** `lib/game/tasks/world-*.ts` i `boss.ts` (typy w `lib/game/types.ts`, przypominajki w `lib/game/primers.ts`). `npm test` pilnuje różnorodności, rewanżu dla każdego pojęcia, slajdów i sumy minut (≥ 90). Po zmianie zadań z kodem otwórz **Panel → Gra → Sprawdź bank zadań**: kod startowy ma nie przechodzić reguł, rozwiązanie wzorcowe ma przechodzić wszystkie. Pytań z `rozwiazania/html-css/test-pula.md` w grze nie ma (test to sprawdza).

**Tryb przygodowy** (domyślny): ludzik chodzi po mapie regionu (strzałki/WASD, klik, krzyżyk na telefonie), NPC dają questy, zadania to potwory odsłaniane z mgły. Mapy i questy: `lib/game/adventure/regions/*.ts` (mapa ASCII, encje, questy), testy w `lib/game/adventure/adventure.test.ts` pilnują, żeby każde zadanie główne świata miało potwora i quest, a każda encja była osiągalna. Pozycja, mgła i czapki są w `localStorage` gracza; punkty liczy serwer jak w trybie listy. Każdy świat ma swój region (zamek bossa to region 7); tryb listy zostaje jako przełącznik.

**Gra SEO** („Bitwa o TOP 1”, deck `seo-wyklad`): 5 regionów i boss (Wieża AI), 57 zadań głównych, ok. 75 minut. Metadane paczki (światy, regiony, przypominajki, nazwy drużyn, teksty) są w `lib/game/packs/seo.ts`, zadania w `lib/game/seo/tasks/`, mapy w `lib/game/seo/regions/`. Zadania obu gier ładuje tylko serwer (`lib/game/packs/tasks.ts`), więc klucze odpowiedzi nie trafiają do przeglądarki. Testy banku i trybu przygodowego uruchamiają się dla każdej paczki z jej zasadami (minimum minut, zadanie z kodem co N, liczba mechanik).

**Języki (gra SEO: PL / UA / RU):** gracz wybiera język przy dołączaniu (przełącznik nad formularzem, domyślnie język przeglądarki) i może go zmienić w nagłówku gry; wybór jest w `game_players.lang`. Rzutnik i panel są zawsze po polsku. Interfejs: polski tekst jest kluczem (`t("…")` w komponentach, `tr(ctx.lang, "…")` na serwerze), przekłady w `lib/game/i18n/ui-uk.ts` i `ui-ru.ts`; test `lib/game/i18n/ui.test.ts` wymaga przekładu każdego takiego tekstu. Treść: nakładki w `lib/game/seo/i18n/<język>/` (zadania per świat, mapy, przypominajki, teksty wspólne), zasady w `lib/game/i18n/content.ts`: przekład zmienia tylko tekst, listy mają tę samą długość i kolejność co po polsku (odpowiedzi są sprawdzane po pozycji), kod stron w zadaniach z kodem zostaje po polsku. Test `lib/game/i18n/content.test.ts` pilnuje kompletności, więc nowe zadanie bez przekładu UA/RU = czerwony test. Feed jest zapisywany po polsku i tłumaczony u gracza (`lib/game/i18n/feed.ts`). Gra HTML ma tylko polski (`languages: ["pl"]` w paczce).

**Czat:** zakładki „Drużyna” i „Wszyscy” (na telefonie przycisk 💬). Do 200 znaków, maks. 5 wiadomości na 15 s, tekst bez formatowania. Na stronie gry prowadzący widzi log obu kanałów, ukrywa wiadomości, wycisza gracza („wyciszony” w tabeli graczy) i wyłącza czat przyciskiem. Rzutnik czatu nie pokazuje. Cenzura (`lib/game/censor.ts`, testy w `censor.test.ts`) zamienia przekleństwa na słowa z gry, a wyzwiska na komplementy, z zachowaniem przypadka, liczby, osoby i wielkości liter. Rozpoznaje też leetspeak, powtórzone litery i gwiazdki. Formę spoza słownika ze znanym rdzeniem zamienia na 🥙. Nowe słowo dopisujesz jako pełny paradygmat z równoległymi formami zamiennika dla motywów `html` i `seo`.

**Technicznie:** stan na żywo przez odpytywanie co 2–3 s (`/api/gra/<kod>/stan`, `/api/gra/<kod>/ekran`), bez WebSocketów, więc działa za Cloudflare i nginx bez zmian. Limity zapytań liczone na gracza, bo cała pracownia wychodzi zwykle z jednego IP. Kod studenta sprawdza przeglądarka w ramce `sandbox="allow-same-origin"` bez skryptów. Safari nie uruchamia w takiej ramce nawet nasłuchu podpiętego z zewnątrz, więc klikalne elementy (audyt) to przezroczyste przyciski rodzica nałożone na ramkę.

## Symulator kampanii (paczka `ads`, Social media Ads)

Odtworzone panele reklamowe Meta, TikTok, Google Ads (kampania w sieci wyszukiwania) i Reddit Ads do ćwiczeń bez karty płatniczej. Technicznie to paczka gry `ads` (`lib/game/packs/ads.ts`, `kind: "sim"`): korzysta z sesji, kodu, PIN-u, zegara i panelu gier, ale uczeń dostaje własnego klienta (`components/ads/AdsClient.tsx`) zamiast mapy.

- Logika w `lib/ads/` (czyste funkcje z testami w `lib/ads/ads.test.ts`): model kampanii wspólny dla platform (`model.ts`; zestaw reklam = grupa reklam w TikToku i Google, pola tylko jednej platformy są opcjonalne: TikTok `spark`, `devices`, `dayparting`; Google `Campaign.google`, `AdSet.keywords`, `Ad.rsa`; Reddit `AdSet.communities`, `AdSet.keywords` jako zwykłe frazy, `Ad.body`, `Ad.allowComments` i format `text` dla posta tekstowego), definicja platformy z polskimi etykietami, walidacją, stawkami referencyjnymi, wagami kreacji, słownictwem do oceny i slajdami (`platforms/meta.ts`, `platforms/tiktok.ts`, `platforms/google.ts`, `platforms/reddit.ts`, rejestr w `platforms/index.ts`; zmiana nazw w menedżerze = zmiana tylko pliku platformy), szacowanie odbiorców (`estimate.ts`, dane rynku w `geo.ts`), symulacja dzień po dniu (`simulate.ts`, czynniki w `factors.ts`, deterministyczna), weryfikacja reklam (`policy.ts`), ocena (`grade.ts`, rubryka Google w `grade-google.ts`, rundy w `rounds.ts`). Ocena liczy się wyłącznie z konfiguracji, nie z losowych wyników.
- **Reddit** (`platforms/reddit.ts`, dane i wzory w `communities.ts`): etykiety pól po angielsku jak w Ads Manager (Reddit nie ma polskiego panelu), wyjaśnienia po polsku. Reddit liczy się w tym samym silniku feedu co Meta i TikTok, przez opcjonalne haki definicji platformy (`audienceUsers`, `targetingFit`, `adCtr`, `adCvr`, `textPost` w `platforms/types.ts`; bez haka silnik liczy jak wcześniej, co pilnuje `market-baseline.test.ts`). Grupa odbiorców to użytkownicy Reddita w lokalizacji (`REDDIT_SHARE`) zawężeni do społeczności (lista subredditów z liczbą członków i szacunkiem użytkowników w Polsce), zainteresowań z `only: "reddit"` i słów kluczowych (LUB). Trafność społeczności wobec `truth.communities` / `truth.topics` mnoży dopasowanie odbiorców; ton posta (`redditTone`: słowa jak z ulotki, WIELKIE LITERY, głos człowieka z firmy) i „Allow comments” zmieniają CTR i konwersję. Pozycje oceny tylko dla Reddita: społeczności, ton posta, komentarze (wobec `truth.comments`). Zasady reklamowe Reddita w `policy.ts` (prośba o upvote, udawanie zwykłego użytkownika, „Reddit poleca”) działają tylko w scenariuszach z `platform: "reddit"`.
- Scenariusze w `lib/ads/scenarios/` (tylko serwer: zawierają wzorcowe rozwiązania, ukryte błędy i decyzje wzorcowe). Nowy scenariusz: plik z funkcją `(wariant) => Scenario`, wpis w `scenarios/registry.ts`, flaga `ready`. Testy wymagają, żeby wzorzec przechodził walidację i dostawał ≥ 90%, a w „napraw konto” każdy błąd był wykrywany w zepsutym koncie i nieobecny we wzorcu.
- Kreacje: `lib/ads/creatives/library.ts` (widoczne cechy, rysunek SVG w `components/ads/creative/CreativeArt.tsx`) i `hidden.ts` (siła hooka, natywność: tylko serwer). Platforma waży te cechy po swojemu (`bench.creative` w definicji platformy, `creativeQualityFor` w `factors.ts`): TikTok mocniej karze brak hooka i „spot”, męczy kreacje szybciej (`bench.fatigue`) i daje premię Spark Ads natywnym filmom. Własny plik studenta nie trafia na serwer: zapisujemy miniaturę (data URL, do ~120 KB) i jego deklaracje.
- Zapis: `ad_session_config` (scenariusze, tempo, dzień rund, `rev`), `ad_campaigns` (szkic z autozapisem i blokadą rewizji, opublikowana wersja, ocena), `ad_decisions` (decyzje w rundach, tylko dopisywane). Punkty trafiają do `game_answers` jako `ads:<scenariusz>`, więc działają panel i CSV.
- Akcje ucznia: `app/gra/ads-actions.ts` (bez `t("…")`: symulator jest tylko po polsku, a test przekładów gry sprawdza literały w `app/gra`). Lekki stan: `GET /api/gra/[code]/reklamy` co 5 s.
- **Silnik wyszukiwarki (Google)** to inny mechanizm niż feed. W Meta i TikToku kupujemy wyświetlenia w grupie odbiorców (`simulate.ts`). W Google scenariusz ma pulę zapytań (`Scenario.search`: tekst, dzienny wolumen w obszarze klienta, intencja `buy/price/research/diy/job/free/shop/elsewhere`, typowy CPC konkurencji, temat usługi), a `search.ts` na każdy dzień i każde zapytanie: (1) sprawdza wykluczenia kampanii, (2) szuka słowa kluczowego, które je dopasowuje (`keywords.ts`: ścisłe = te same wyrazy w dowolnej kolejności, do wyrażenia = wyrazy słowa w tej kolejności, przybliżone = wspólny wyraz albo powiązanie znaczeniowe z puli; odmiana przybliżona porównaniem pierwszych 4 liter; wygrywa słowo identyczne z zapytaniem, potem wyższy Wynik jakości), (3) liczy wolumen z lokalizacji („obecność” kontra „zainteresowanie”, obszar za szeroki lub za wąski), języka, harmonogramu i kierowania na segmenty, (4) robi aukcję: stawka ze strategii („Konwersje” licytują wg przewidywanej konwersji zapytania, „Kliknięcia” podbijają stawkę przy słabym Wyniku jakości), ranking = stawka × Wynik jakości × (1 + premia za zasoby), udział w wyświetleniach rośnie z rankingiem względem konkurencji (CPC × 7), a CPC = ranking konkurencji ÷ nasz Wynik jakości, (5) liczy kliknięcia (CTR z intencji, pozycji, oczekiwanego CTR, siły reklamy i zasobów) i konwersje (intencja, strona docelowa, zasób „Połączenie”), (6) przycina wszystko budżetem dziennym (udział utracony z powodu budżetu). Wynik jakości (1–10) liczy `keywordInfo` ze składowych: oczekiwany CTR (jaka część zapytań, które słowo łapie, ma wartość), trafność reklamy (słowo w nagłówkach grupy) i jakość strony docelowej (podstrona tematu > strona główna > /kariera, /blog, obca domena). Partnerzy wyszukiwania to tańszy i słabszy ruch, sieć reklamowa zabiera 30% budżetu na banery. Wynik symulacji ma te same wiersze dzienne co feed, plus `SimResult.search` (słowa z Wynikiem jakości, wyszukiwane hasła, udział w wyświetleniach).
- Interfejs ucznia: `components/ads/AdsClient.tsx` wybiera workspace po `scenario.platform`: `components/ads/meta/*`, `components/ads/tiktok/*` `components/ads/reddit/*` (tabela, wybór celu, kreator z kartami, panel „Audience size”, podgląd posta w kanale i w wątku z przykładowymi komentarzami) albo `components/ads/google/*` (szyna i menu strony, kreator krokowy `Wizard.tsx` z krokami w `steps.tsx` i `AdsStep.tsx`, podgląd w wynikach wyszukiwania `AdPreview.tsx`, tabele i raport wyszukiwanych haseł `Tables.tsx`). Wspólny stan (autozapis, publikacja, rundy) jest w `components/ads/useWorkspace.ts`, wspólne kontrolki w `components/ads/ui.tsx`, raporty i ocena w `components/ads/Report.tsx`. TikTok i Reddit nie mają jeszcze widoku rund optymalizacji. W rundach Google decyzje to wykluczenia i słowa kluczowe z raportu wyszukiwanych haseł, budżet i docelowy CPA.
- Nowa platforma: plik w `lib/ads/platforms/` (cele, umiejscowienia, CTA, zdarzenia, `validate`, `bench`, `terms`, `slides`), wpis w `platforms/index.ts`, workspace w `components/ads/<platforma>/`, scenariusze z `platform: "<id>"`. Pozycje oceny tylko dla jednej platformy mają w `grade.ts` pole `only`.
- **Piaskownica prowadzącego** (`/symulator`, zakładka „Symulator” w panelu, za logowaniem jak `/panel`): wszystkie gotowe scenariusze wszystkich platform bez sesji gry i bez punktów, w pierwszym wariancie. Workspace dostaje „backend” (`components/ads/backend.ts`): w grze akcje sesji (`gameBackend`), w piaskownicy `components/ads/sandbox/sandboxBackend.ts` — stan każdego scenariusza w `localStorage` tej przeglądarki, a sprawdzenie, ocena i symulacja bezstanowo w `app/symulator/actions.ts` (scenariusze i ukryte cechy zostają na serwerze). Wyniki dla gry i piaskownicy liczy wspólne `lib/ads/results.ts`. Przycisk „Wzorcowe rozwiązanie” wczytuje `Scenario.reference` (tylko po zalogowaniu; uczniom nigdy nie trafia do przeglądarki).
- Panel: `components/ads/panel/*`, akcje `app/panel/gra/ads-actions.ts`, podgląd kampanii `/panel/gra/[id]/kampania/[campaignId]`. Style: `app/gra/ads.css` (zakres `.ads-root`, tokeny `--ads-*`; TikTok w zakresie `.ads-tt` z tokenami `--ads-tiktok-*`, Google w `.ads-gg` z tokenami `--ads-google-*`, Reddit w `.ads-rd` z tokenami `--ads-reddit-*`, na które przemapowane są ogólne `--ads-*`).
- Presety zajęć: `presets` w `lib/ads/scenarios/registry.ts` (Zajęcia 1 i 2: Meta; „Zajęcia 10.01.2027”: TikTok; „Zajęcia 10.01.2027: Google Ads”: brief i napraw konto; „Google Ads: rundy optymalizacji”; „Reddit Ads”: brief „KlawiszLab” i napraw konto „Filamentownia”). Krótki brief Reddit „Smocza Kość” (`reddit-brief-kosc`, ok. 10 min) jest poza presetami, jako klient do „Wojny agencji”. Prezentacje do zajęć: `sma-cw-2` (Meta), `sma-cw-3` (TikTok), `sma-cw-4` (Google Ads), `sma-cw-5` (Reddit).

## Gra „Wojna agencji” (paczka `agencje`, Social media Ads)

Drużynowa gra na ok. 70 minut zbudowana na symulatorze kampanii. Drużyny to agencje reklamowe (domyślnie zakładane przez studentów), wszyscy klienci są na mapie miasta od startu (brief do przeczytania w karcie klienta, także w lobby), a kampanie robi się w tych samych menedżerach Meta, TikToka i Google co w symulatorze. Deck z zasadami: `gra-agencje`.

**Jak poprowadzić:** Panel → Gra → „Wojna agencji” (70 min, do 4 osób w agencji) → „Otwórz rzutnik” → po zasadach „▶ Start”. Rundy przełączają się same z zegarem (26%, 52%, 76% czasu); w karcie „Wojna agencji” na stronie gry jest „Następna runda teraz”, wybór wydarzenia kryzysu w rundzie 3, tabela agencji ze zleceniami i podglądem kampanii. „Wyniki CSV” daje agencje i zlecenia.

**Zasady (`lib/agency/rules.ts`, testy obok):** klient przyjmuje najwyżej 2 agencje (przetarg), agencja prowadzi najwyżej 2 otwarte zlecenia; oba limity to ustawienia gry (`agency_state.max_per_client` 1–8, `max_active` 1–4), które prowadzący zmienia na żywo w panelu („Przetarg”). Przychód = honorarium × ocena kampanii + 10% dodatniego zysku klienta liczonego w ramach budżetu z briefu (`profitInBrief`); lepsza ocena u klienta obsługiwanego przez dwie agencje daje +20% honorarium („klient poleca”). Gwiazdka reputacji za zlecenie z oceną ≥ 70%, klienci premium wymagają dwóch. Usługi za gotówkę: konsultacja stratega (pierwszy błąd z oceny szkicu), druga szansa (publikacja bez kary), badanie rynku (najlepsze materiały klienta). Rundy niosą wydarzenia (runda 2 Black Friday, runda 3 kryzys) i otwierają finał (runda 4); zwykłych klientów można brać przez całą grę. Finał: jeden klient na trzy platformy z podziałem budżetu (premia za bliskość ukrytego optimum). Ranking: gotówka, przy remisie gwiazdki; puste drużyny pomijane.

**Stery:** kampanię zlecenia edytuje jedna osoba (`ad_campaigns.holder_player_id`). Zapis i publikacja tylko ze sterami; reszta drużyny widzi podgląd na żywo (`CampaignReadonly`, odświeżany przy zmianie rewizji). Stery podtrzymuje odpytywanie stanu z otwartą kampanią (`?k=<id>`); bez sygnału przez 60 s są wolne.

**Języki (PL/UA/RU):** gracz przełącza język w pasku gry (`LangSwitch`, zapis w `game_players.lang`). Przekłady symulatora i gry agencji są w `lib/ads/i18n/`: `tx(lang, "polski tekst {x}", vars)` po stronie serwera, `useTx()`/`useFmt()` (`components/ads/i18n.tsx`) w interfejsie; polski tekst jest kluczem, słowniki UA/RU per obszar (`agency`, `common`, `meta`, `tiktok`, `google`, `reddit`, `content`, `grade`). Klucze z danych (rundy, usługi, klienci, wydarzenia) rejestruje `lib/ads/i18n/keys.ts`. Test `lib/ads/i18n/i18n.test.ts` wymaga przekładu UA i RU każdego klucza z tymi samymi `{zmiennymi}` i odrzuca martwe wpisy. Bez dostawcy języka (symulator, piaskownica) wszystko jest po polsku. Ocena zapisuje się po polsku z numerem próby (`grade.attempt`) i przy odczycie jest przeliczana w języku widza; punkty pochodzą z zapisu. Kampanie są na polski rynek: teksty reklam i słowa kluczowe wpisuje się po polsku.

**Kod:** klienci w `lib/agency/clients.ts` (scenariusz symulatora, runda, honorarium, miejsce na mapie), baza w `lib/agency/data.ts` (tabele `agency_state`, `agency_contracts`, `agency_purchases`; kampanie zleceń w `ad_campaigns` z `contract_id`), runda z zegara w `lib/agency/phase.ts`, ranking w `lib/agency/ranking.ts`. Akcje gracza `app/gra/agency-actions.ts` (komunikaty przez `tx(ctx.lang, …)`), stan co 3 s `GET /api/gra/[code]/agencje`, rzutnik `GET /api/gra/[code]/agencje/ekran`. Interfejs `components/agency/` (`AgencyClient`, `CityMap`, `AgencyProjector`, `AgencyPanel`, `teamBackend` dla workspace'ów symulatora), style `app/gra/agency.css` (zakres `.agency-root`, tokeny `--agency-*`). Wariant scenariusza i ziarno symulacji liczą się od drużyny, nie od gracza.

## Gra „Wyścig wariantów” (paczka `abtest`, Analityka social media)

Siedem rund testów A/B dla wymyślonej marki Lumi, do decku `asm-cw-3`. Własny klient (`components/abtest/AbClient.tsx`), akcje ucznia w `app/gra/abtest-actions.ts`, lekki stan `GET /api/gra/[code]/wyscig` co 5 s.

- **Silnik** (`lib/abtest`, czyste funkcje z testami): `rounds.ts` (rundy, ukryta prawda, klucz odpowiedzi, numery slajdów omówień), `sim.ts` (dane z ziarna sesja/gracz/runda: dzień po dniu, ruch dzielony dwumianowo), `stats.ts` (przedział Wilsona, szansa na wygraną, test SRM), `grade.ts` (punkty), `insights.ts` (analityka prowadzącego). Prawda nie trafia do przeglądarki; nazwa pułapki („SRM”, „interakcja segmentów”) pokazuje się uczniowi dopiero po decyzji.
- **Baza:** `abtest_plays` (stan rundy gracza; zapis z warunkiem na bieżący dzień, więc druga karta nie nadpisze), `abtest_session_config` (kolejność rund, ile otwartych, odsłona na rzutniku). Punkty do `game_answers` jako `ab:<runda>`, ranking jak w innych grach.
- **Jak poprowadzić:** Panel → Gra → „Wyścig wariantów” → Start. Na starcie otwarta jest runda 1; po każdej rundzie „Pokaż wyniki na rzutniku” (prawda, decyzje klasy, histogram dni zatrzymania), slajd omówienia z `asm-cw-3`, potem „Otwórz kolejną rundę”. Karta „Analityka decyzji” pokazuje na żywo trafność, fałszywych zwycięzców i punkty do omówienia.
- Nowa runda: wpis w `ROUNDS`, `TRUTH` i `TRUTH_LINE` w `lib/abtest/rounds.ts` i slajd „Runda N · omówienie” w `asm-cw-3` (test pilnuje odnośnika).

## Gra „Detektyw z mapą cieplną” (paczka `clarity`, Analityka social media)

Sześć spraw w symulowanym panelu zachowań (w stylu Microsoft Clarity) dla sklepu Lumi. W każdej sprawie gracz ogląda mapę kliknięć (filtry: wszystkie, martwe, wściekłe), mapę przewijania z linią zgięcia, pulpit sygnałów frustracji (telefon/komputer), 2–3 nagrania sesji i lejek, potem w trzech krokach: diagnoza (element + sygnał, 25 + 15 pkt), hipoteza (30 pkt, błędne nazwane jako pułapki: korelacja, mała próba, pominięty segment) i zmiana do testu A/B (30 pkt). Na końcu symulowany wynik testu (szum z ziarna gracza) i „co działo się naprawdę”. Własny klient (`components/clarity/ClarityClient.tsx`), akcje ucznia w `app/gra/clarity-actions.ts`, lekki stan `GET /api/gra/[code]/detektyw` co 5 s.

- **Silnik** (`lib/clarity`, czyste funkcje z testami): `rounds.ts` (sprawy, makiety stron, dowody, opcje; publiczne), `truth.ts` (klucz, efekty zmian, wyjaśnienia; tylko serwer), `sim.ts` (szum w dowodach i test A/B z ziarna sesja/gracz/sprawa), `grade.ts` (punkty), `insights.ts` (analityka prowadzącego). Lekcja i nazwy pułapek pokazują się uczniowi dopiero po ostatnim kroku.
- **Baza:** `clarity_plays` (stan sprawy gracza; zapis z warunkiem na bieżący krok, więc druga karta nie nadpisze), `clarity_session_config` (kolejność spraw, ile otwartych, odsłona na rzutniku). Migracja `0026_clarity`. Punkty do `game_answers` jako `cl:<sprawa>`, ranking jak w innych grach.
- **Jak poprowadzić:** Panel → Gra → „Detektyw z mapą cieplną” → Załóż grę → Start. Na starcie otwarta jest sprawa 1; gdy większość skończy, „Pokaż omówienie na rzutniku” (wybory klasy w czterech krokach i prawda), potem „Otwórz kolejną sprawę”. Karta „Analityka diagnoz” pokazuje na żywo trafność kroków, najczęstsze błędy, które zakładki panelu oglądano przed diagnozą i punkty do omówienia. Gra nie kończy się sama (🏁 Koniec).
- Nowa sprawa: wpis w `ROUNDS` (`lib/clarity/rounds.ts`) i `TRUTH` (`lib/clarity/truth.ts`); testy pilnują, że klucz, wyjaśnienia i mapy odnoszą się do istniejących opcji i bloków makiety, a najlepsza zmiana zwykle wygrywa test.

## Motyw panelu

Przełącznik w panelu (pod menu, na telefonie w górnym pasku): jasny, ciemny albo jak w systemie. Wybór jest w
`localStorage` (`study:color-mode`) i trafia na `<html data-color-mode>` skryptem w `<head>` przed pierwszym malowaniem
(`lib/color-mode.ts`, `app/layout.tsx`). Tokeny ciemne są w `app/globals.css`. Slajdy mają osobny motyw (klawisz D, `?theme=dark`).

## Losowacz grup

Panel → „Losowacz” (każde konto). Lista osób, jedna w wierszu (numeracja „1.”, tabulatory z arkusza i pojedyncza linia
z przecinkami są obsługiwane), podział na N grup albo po N osób (resztę dokłada do grup albo tworzy z niej mniejszą grupę).
Losowanie kryptograficznym Fisher–Yates w przeglądarce; logika w `lib/draw.ts` (testy `lib/draw.test.ts`).
Lista i ostatni wynik są tylko w `localStorage` (`study:losowacz:v1`), serwer nie widzi nazwisk.

## Wdrożenie (Hetzner 157.180.18.130)

Aplikacja: `/opt/study` (docker compose), kontener `study-app` na `127.0.0.1:4370`, przed nim nginx
(`/etc/nginx/sites-available/study.growthhacking.pl`) + certbot. `.env` istnieje tylko na serwerze.

```bash
sh deploy/deploy.sh
```

Skrypt: `npm run check` → rsync (bez `.env`, `*.csv`) → backup bazy → build obrazu `study-app:<commit>` → start →
healthcheck → przy błędzie powrót do poprzedniego obrazu. Zostają dwa ostatnie obrazy Study.
Backup: codziennie 03:17 (`/etc/cron.d/study-backup` → `deploy/backup.sh`), `/root/backups/study/` (700), rotacja 14 dni.
Migracje uruchamiają się same przy starcie kontenera (`RUN_MIGRATIONS=true`).

### Kopie bazy poza serwerem
`deploy/backup.sh` szyfruje kopię kluczem publicznym `deploy/backup-key.pub.asc` i wysyła ją na SEO-2 (`/opt/backups/study`, 30 dni).
Ustawienia: `/etc/study-backup.conf` na brandico (`OFFSITE_TARGET`, `OFFSITE_KEY`). Klucz SSH może tylko dopisywać do tego katalogu.
Nieudana kopia albo wysyłka daje wiadomość na Telegramie. Klucz prywatny jest wyłącznie u właściciela (`~/.config/study-backup/klucz-prywatny.asc`
i menedżer haseł). Bez niego kopii z SEO-2 nie da się odczytać.

Odtworzenie do pustej bazy (na Macu):
`GNUPGHOME=~/.config/study-backup/gnupg gpg -d study-….sql.gz.gpg | gunzip | psql <adres pustej bazy>`

### Dane studentów po 6 miesiącach
`lib/retention.ts` działa w aplikacji: minutę po starcie i potem co dobę. `RETENTION=on` w `/opt/study/.env` usuwa, `dry-run` (domyślnie)
tylko zapisuje liczby w logu. Gra liczy się od ostatniej aktywności, odpowiedź w teście od wysłania. Kopie sprzed usunięcia znikają po 14 i 30 dniach.

Zmiana hasła właściciela: `npm run hash-password`, podmień `ADMIN_PASSWORD_HASH` w `/opt/study/.env`, potem `docker compose up -d`.

### Konta

Logowanie e-mailem i hasłem. Konto właściciela (id 1) bierze e-mail i hasło z `ADMIN_EMAIL` i `ADMIN_PASSWORD_HASH`
(synchronizowane przy każdym starcie). Właściciel zakłada kolejne konta w panelu → „Konta”: hasło startowe pokazuje się
raz, można je zresetować („Nowe hasło”) albo wyłączyć konto (działa od razu, także dla zalogowanych sesji).
Każde konto ma własne przedmioty, grupy, zajęcia, stawki i zarobki (`owner_id` na `courses`, `groups`, `rates`; tematy
i zajęcia dziedziczą przez przedmiot i grupę). Gry i symulator ma właściciel i konta, którym włączysz je w „Konta” („Daj gry i symulator”, `users.can_games`, `requireGames`). Każda gra należy do konta, które ją założyło (`game_sessions.owner_id`): lista gier, strona gry, rzutnik i CSV pokazują tylko własne gry (`requireOwnGame`, reguły w `lib/access.ts`). Prezentacje każde konto swoje (frontmatter `owner`, `canSeeDeck`).
Członek zmienia swoje hasło w „Moje konto” (link z imieniem nad „Wyloguj się”).
Sieć compose ma jawną podsieć `172.31.250.0/24`, bo domyślne pule Dockera na serwerze są wyczerpane.
