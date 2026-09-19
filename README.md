# Study

Prezentacje w trzech skórkach uczelni (WSB / DSW / PWr) + panel grup i zarobków.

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

Prezentacja: `/s/<slug>?uni=wsb|dsw|pwr` (opcjonalnie `&theme=dark`). Klawisze: ←/→ nawigacja, T uczelnia, D tryb ciemny,
P okno prelegenta (bieżący i następny slajd, notatki, zegar; synchronizuje się z prezentacją), N notatki na slajdzie, F pełny ekran. Ctrl/Cmd+P eksportuje PDF (1 slajd = 1 strona 1920×1080).

Wygląd slajdów pochodzi z projektu Claude Design (`app/uni-slides.css`, scena 1920×1080). Layouty MDX
(`components/slides/layouts.tsx`): `TitleSlide`, `Section`, `Head`, `TwoCol`/`Col`, `Agenda`/`AgendaItem`, `Stat`,
`Quote`, `Ask`, `FullImage`, `Contact`/`ContactColumn`/`ContactItem`, `Panel`, `Caption`, `Mark`, `Badge`, `Notes`.
Opowieść i animacje (`story.tsx`): `Timeline`, `Explain`/`Term` (słowniczek), `Tokens`, `Attention`, `NextToken`,
`EmbeddingBars`, `SentenceTree`, `BiasGrid`/`BiasBars`, `Hallucination` i inne. Warsztaty (`practice.tsx`):
`Tools`/`Tool` (karty narzędzi), `PromptParts` (anatomia promptu), `Exercise` (ćwiczenie z czasem), `NodeFlow`, `IdeMock` (schemat okna IDE).
Zwykłe listy, tabele i bloki kodu z Markdownu dostają style projektu automatycznie (`lib/rehype-uni.ts`).
Za wysoka treść slajdu jest proporcjonalnie pomniejszana (min. 70%). Przykład: `content/decks/prezentacja-1.mdx`.

Nowa prezentacja: dodaj `content/decks/<slug>.mdx` (wzór: `prezentacja-1.mdx`, warsztat: `prezentacja-2.mdx`).
Wartości z dwukropkiem we frontmatterze (np. `description`) bierz w cudzysłów — test `lib/decks.test.ts` to sprawdza.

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

Zmiana hasła: `npm run hash-password`, podmień `ADMIN_PASSWORD_HASH` w `/opt/study/.env`, potem `docker compose up -d`.
Sieć compose ma jawną podsieć `172.31.250.0/24`, bo domyślne pule Dockera na serwerze są wyczerpane.
