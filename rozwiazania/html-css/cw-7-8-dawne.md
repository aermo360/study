# Dawne ćwiczenia 7 i 8, wykład 4: notatki prowadzącego

Dawne ćwiczenia 7 (agent) są teraz w ćwiczeniach 3, publikacja i pokaz w ćwiczeniach 7 i 8. Rubryka oceny i polecenia do pokazów nadal obowiązują.

## Ćwiczenia 7

Rozgrzewka: 1. `meta viewport`. 2. `for` i `id`. 3. Opisuje obraz czytnikowi ekranu i wyszukiwarce.

Polecenie do pokazu na żywo:

> Zbuduj w tym folderze stronę główną kawiarni BREW we Wrocławiu. Czysty HTML i jeden plik style.css,
> bez frameworków i bez JavaScriptu. Sekcje: nagłówek z menu, hero, trzy karty z ofertą, formularz
> kontaktowy, stopka. Jasna, dużo bieli, jeden kolor akcentu. Semantyczne znaczniki, opisy alt,
> wersja na telefon. Najpierw pokaż plan.

Na co patrzeć w kodzie od agenta (lista ze slajdu): struktura, nagłówki, obrazy, CSS, układ, telefon.
Typowe znaleziska: obrazy z nieistniejących plików albo z zewnętrznego serwisu, style wpisane w znaczniki,
kilka `h1`, ogólnikowe `alt`, kolor akcentu powtórzony w wielu regułach zamiast zmiennej.

Kamień milowy 6: jedna nowa sekcja w projekcie zrobiona z AI, z komentarzem w HTML, co poprawiono ręcznie.

## Ćwiczenia 8

Publikacja przez Netlify Drop (stan: jesień 2026, sprawdzić przed zajęciami):

1. `index.html` bezpośrednio w folderze projektu.
2. app.netlify.com/drop, przeciągnąć cały folder.
3. Bez konta strona znika po godzinie. Darmowe konto ją zatrzymuje.
4. Zmiana nazwy w ustawieniach strony. Aktualizacja: przeciągnięcie nowej wersji folderu w panelu.

Alternatywa: GitHub Pages (publiczne repozytorium, wgranie plików przez przeglądarkę, Settings → Pages).

Rubryka oceny projektu (każdy punkt: tak / częściowo / nie):

1. Walidator W3C bez błędów na każdej podstronie.
2. Struktura: `header`, `nav`, `main`, `footer`, jeden `h1`, nagłówki po kolei.
3. Jeden zewnętrzny arkusz CSS podpięty do wszystkich podstron, bez stylów w znacznikach.
4. Układ: nawigacja i karty na flexboksie, treść w kontenerze.
5. Telefon: jedna kolumna, brak poziomego przewijania, formularz z etykietami.
6. Dostępność: opisy `alt`, czytelny kontrast, widoczny fokus.
7. Rozmowa: student wyjaśnia dwa wskazane fragmenty własnego kodu.

Quiz z zapasu: 1. Pod tym adresem nie ma pliku. 2. `<nav>`. 3. Czerwony. 4. Do 700 pikseli.

## Wykład 4

Próbny test na slajdach: 1. Zamienia nazwę domeny na adres IP. 2. Każdy znacznik musi być zamknięty.
3. Na karcie przeglądarki i w wynikach wyszukiwania. 4. padding. 5. `#promo`. 6. Prawdziwa szerokość ekranu telefonu.

Pula pytań na właściwy test: [test-pula.md](test-pula.md).
