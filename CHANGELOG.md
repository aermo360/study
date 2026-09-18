# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), wersjonowanie: SemVer.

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
