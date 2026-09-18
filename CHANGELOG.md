# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), wersjonowanie: SemVer.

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
