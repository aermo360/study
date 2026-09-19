# Audyt aplikacji Study — 2026-09-19

Zakres: całe repozytorium i produkcja `/opt/study` (bez innych aplikacji na serwerze).
Metoda: przegląd kodu, testy przypadków brzegowych, pomiary na produkcji (TTFB, JS, nagłówki), odczyty stanu serwera.
Wagi: **K** krytyczne · **W** ważne · **D** drobne. Status: ✅ naprawione · ⏳ wymaga decyzji · — bez działania.

## Bezpieczeństwo

| # | Waga | Znalezisko | Dowód | Status |
|---|---|---|---|---|
| S1 | W | Limit prób logowania liczony per IP z `X-Real-IP`, a za Cloudflare to IP serwera CF. Wszyscy użytkownicy dzielą licznik (łatwe zablokowanie logowania), a limit nie chroni per atakujący. | nginx `X-Real-IP $remote_addr`, `app/login/actions.ts` | ✅ klucz z `CF-Connecting-IP` + globalny limit |
| S2 | W | Brak nagłówków bezpieczeństwa (HSTS, X-Frame-Options, nosniff, Referrer-Policy), jawne `X-Powered-By: Next.js`. | `curl -I` produkcji | ✅ `next.config.ts` |
| S3 | D | Kopie bazy (`/root/backups/study`, 755/644) czytelne dla innych kont; `/root` ma 755 (ustawienie serwera, poza zakresem). | `stat` | ✅ katalog 700, pliki 600 |
| S4 | D | `npm audit`: 4× moderate w `esbuild` — tylko narzędzie deweloperskie (drizzle-kit), nie trafia do obrazu. | `npm audit --omit=dev` = 0 | — |
| S5 | — | OK: sekrety tylko w `.env` (600), brak sekretów w historii gita, porty tylko na 127.0.0.1, Postgres bez portu, ciasteczko HttpOnly/Secure/SameSite, akcje z `requireAuth`, ochrona Origin w server actions, certbot timer aktywny. | | — |

## Poprawność i dane

| # | Waga | Znalezisko | Dowód | Status |
|---|---|---|---|---|
| D1 | W | Zajęcia zarchiwizowanej grupy dalej widoczne na pulpicie i w „Czy te zajęcia się odbyły?”. | `sessionsBetween`/`overdueSessions` bez `groups.isActive` | ✅ |
| D2 | W | Import CSV w Windows-1250 (polskie znaki) nie działa: 0 zajęć. | test z bajtami CP1250 | ✅ wykrywanie kodowania |
| D3 | W | Powtórzony wiersz w pliku planu tworzy duplikat zajęć; brak unikalności (grupa, termin) w bazie. | `diffPlan` → 2 nowe | ✅ deduplikacja + migracja `0002` |
| D4 | W | Archiwizacja grupy/przedmiotu/tematu jednym kliknięciem, bez potwierdzenia i bez możliwości przywrócenia z panelu. | `archive*` w stronach | ✅ potwierdzenie + „Archiwum” z przywracaniem |
| D5 | D | `updateTopic`/`updateSession` na nieistniejącym id → wyjątek (`[row]` = undefined). | `app/panel/actions.ts` | ✅ `notFound` |
| D6 | D | Błędna stawka (np. „abc”) → ogólny ekran błędu zamiast podpowiedzi w polu. | brak `pattern` | ✅ walidacja w polu |
| D7 | — | OK: czas nieistniejący przy zmianie czasu (28.03 02:30) → 03:30; dwuznaczny (25.10 02:30) → CET. Zarobki według stawki w dniu zajęć. | test | — |

## Kod i wydajność

| # | Waga | Znalezisko | Dowód | Status |
|---|---|---|---|---|
| C1 | D | Martwy kod: stałe `btnGhostCls`, `btnSecondaryCls`, `inputCls`, `linkCls` nieużywane; `demo.mdx` duplikuje wzorcowy wykład i widnieje na liście prezentacji. | grep | ✅ usunięte |
| C2 | — | Wydajność OK: prezentacja 77 ms TTFB z serwera (38 ms przez CF), HTML 55 KB; JS ~170 KB gzip (baza Next/React). Zapytania pełnotabelowe w panelu (`earningsInputs`) przy skali setek zajęć — pomijalne. | pomiar | — |

## UX

| # | Waga | Znalezisko | Status |
|---|---|---|---|
| U1 | W | Tryb prelegenta (P) pokazuje notatki na tym samym ekranie — przy lustrzanym rzutniku widzą je studenci. | ✅ osobne okno prelegenta (notatki, następny slajd, zegar), synchronizacja z prezentacją |

## Operacje

| # | Waga | Znalezisko | Status |
|---|---|---|---|
| O1 | K | Dysk serwera 97% (po wdrożeniu audytu 4,7 GB wolne). Cache budowania Dockera na serwerze: 53,7 GB (wspólny dla wszystkich projektów), każdy build Study dokłada ~1 GB. Zapełnienie dysku zatrzyma wszystkie aplikacje. | ⏳ decyzja użytkownika (sprzątanie cache / build poza serwerem) |
| O2 | W | Brak kopii zapasowej poza serwerem. Kopie lokalne działają (cron 03:17, odtworzenie przetestowane). | ⏳ potrzebny cel (np. Hetzner Storage Box) |
| O3 | W | Wdrożenie ręczne (rsync + build), brak healthchecku aplikacji. | ✅ `deploy/deploy.sh` + healthcheck w compose |
| O4 | W | Brak CI i testów integracyjnych warstwy danych/akcji. | ✅ testy integracyjne (`npm run test:db`); ⏳ workflow CI gotowy, ale GitHub nie uruchamia zadań: nieudana płatność / limit wydatków na koncie |

## Wdrożenie audytu (2026-09-19)
- Commit `4379d1a` wdrożony skryptem `deploy/deploy.sh`: backup przed wdrożeniem, healthcheck `healthy`, migracja `0002` (indeks `sessions_group_starts_uq`) zastosowana, 55 zajęć bez zmian.
- Nagłówki bezpieczeństwa potwierdzone przez Cloudflare; kopie bazy 700/600.
- Pomiar odstępów (11 ekranów × 375/768/1440 px): 0 zgłoszeń. Testy: 47 jednostkowych + 4 integracyjne.

## Audyt prezentacji i silnika slajdów (2026-09-19, po przeróbce ćw. 1)

| # | Waga | Znalezisko | Status |
|---|---|---|---|
| P1 | W | Eksport PDF: animowane elementy (chmura słów, drzewo zdania, tokeny…) drukowały się puste — druk łapał stan sprzed animacji. | ✅ w druku animacje od razu w stanie końcowym (sprawdzone: 34 strony PDF) |
| P2 | W | Tryb czytania na telefonie: drzewo zdania (pozycje w pikselach sceny) nachodziło na siebie. | ✅ na telefonie lista trzech zdań z wynikami |
| P3 | W | Po animacji wejścia elementy mapy słów, chmury i drzewa przesuwały się (animacja nadpisywała `transform`). | ✅ wyśrodkowanie przez osobną właściwość `translate` |
| P4 | D | Slajd tytułowy ćw. 1: nieaktualny podtytuł („…narzędzia no code”) i e-mail WSB — mylący przy użyciu w DSW/PWr. | ✅ podtytuł z nowej treści, sam podpis |
| P5 | D | „Analityka internetowa”, slajd z kodem: pomniejszenie 82% (kod ~23 px, poniżej 24 px). | ✅ podpis do notatek → 96% |
| P6 | D | Porównanie wektorów: „rower” miał podobieństwo −0,55 (mylące). | ✅ wektor poglądowy dobrany do ≈0,1 |
| P7 | D | Drzewo zdania bez opisu dla czytników ekranu. | ✅ `aria-label` z oboma zdaniami i wynikami |
| P8 | — | OK: wszystkie 34 slajdy mieszczą się ≥ 86% (min. 24 px tekstu), tryb ciemny, 3 skórki, logo, reduced-motion, brak błędów w konsoli, parametr `course` walidowany (nieprawidłowy → zwykły tytuł). | — |
| P9 | — | Treści: przykłady i animacje własne; FT podane jako źródło. Liczby poglądowe (wagi uwagi, prawdopodobieństwa, wektory) oznaczone w notatkach. Narzędzia AI zmieniają się szybko — lista do przejrzenia przed każdym semestrem. | — |
