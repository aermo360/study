@AGENTS.md

# Study: slajdy + panel wykładowcy

Plan: `/Users/arek/.claude/plans/jestem-wyk-adowc-chcia-bym-zbudowa-kind-milner.md`.
Reguły z `../CLAUDE.md` (projekt agro/WF-MAG) tu NIE obowiązują.

- Prezentacje: `content/decks/<slug>.mdx`, slajdy oddzielone linią `---`. Layouty w `components/slides/layouts.tsx`.
- Notatki (`<Notes>`) mają uczyć prowadzącego: co powiedzieć, co widać na slajdzie, rozwinięte skróty i pojęcia, pułapki. Nigdy same wskazówki sceniczne. Format etykiet w `README.md`.
- Kolory tylko przez tokeny `--uni-*` z `app/uni-slides.css`. Nigdy nie wpisuj kolorów na sztywno w slajdach.
- Przedmiot „Podstawy HTML i CSS”: decki `html-cw-N` i `html-w-N`. Kod na slajdach przez `CodeDemo` (zasady w README, sekcja „Kod na slajdach i piaskownica”); wygląd sprawdzaj w Chrome, nie w panelu podglądu.
- Logika domenowa (zarobki, następny temat) w `lib/teaching.ts`: czyste funkcje z testami. Czas w UTC.
- Przed zakończeniem zadania: `npm run check`.
- Hosting: własny Hetzner 157.180.18.130, `/opt/study` (docker compose: app + postgres), nginx + certbot. Żadnych Vercel/Supabase. Na serwerze nie ruszamy innych aplikacji i niczego nie usuwamy.
