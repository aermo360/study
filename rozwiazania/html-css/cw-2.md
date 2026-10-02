# Ćwiczenia 2: rozwiązania

## Rozgrzewka

1. Serwer wysyła pliki, przeglądarka składa z nich stronę.
2. `index.html`.
3. Ukośnikiem przed nazwą: `</p>`.
4. `head`: informacje o stronie (tytuł, kodowanie). `body`: wszystko, co widać.
5. `ol`, bo kolejność kroków ma znaczenie.

## „Zepsuta strona”: siedem błędów

| # | Linia | Błąd | Poprawka | Widzi walidator? |
|---|-------|------|----------|------------------|
| 1 | `<title>Kawiarnia BREW<title>` | zamknięcie bez ukośnika, cała strona staje się tytułem i podgląd jest pusty | `</title>` | tak |
| 2 | `<h1>Kawiarnia BREW</h2>` | nagłówek zamknięty innym znacznikiem | `</h1>` | tak |
| 3 | `<strong>lokalnej palarni</p></strong>` | zamknięcia w złej kolejności | `</strong></p>` | tak |
| 4 | `<img scr="img/kawa.jpg" …>` | literówka w nazwie atrybutu, obrazu nie ma | `src` | tak |
| 5 | `<p>Sernik z wiśniami</p>` w `ul` | w liście bezpośrednio może być tylko `li` | `<li>Sernik z wiśniami</li>` | tak |
| 6 | `<img src="img/sernik.jpg" width="300">` | brak `alt` | dodać `alt="Kawałek sernika z wiśniami"` | tak |
| 7 | `href="kontakt.htm"` | zła nazwa pliku, link prowadzi donikąd | `kontakt.html` | nie: to poprawna składnia |

## Poprawiona strona

```html
<!DOCTYPE html>
<html lang="pl">
  <head>
    <meta charset="utf-8">
    <title>Kawiarnia BREW</title>
  </head>
  <body>
    <h1>Kawiarnia BREW</h1>
    <p>Kawa z <strong>lokalnej palarni</strong></p>
    <img src="img/kawa.jpg" alt="Filiżanka kawy z góry">

    <h2>Menu</h2>
    <ul>
      <li>Espresso</li>
      <li>Flat white</li>
      <li>Sernik z wiśniami</li>
    </ul>
    <img src="img/sernik.jpg" alt="Kawałek sernika z wiśniami" width="300">

    <h2>Kontakt</h2>
    <p>Napisz do nas przez <a href="kontakt.html">formularz</a>.</p>
  </body>
</html>
```

## Kamień milowy 1: lista do odhaczenia

- Trzy podstrony, każda ze szkieletem dokumentu i własnym `title`.
- To samo `nav` na każdej, wszystkie linki działają w obie strony.
- Co najmniej dwa obrazy z sensownym `alt`, pliki w folderze `img`, nazwy małymi literami.
- Jedna lista i jedna tabela z wierszem nagłówków.
- `header`, `nav`, `main`, `footer` na każdej podstronie; jedno `h1`.
- Walidator W3C: zero błędów.
