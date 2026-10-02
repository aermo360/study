# Ćwiczenia 1: rozwiązania i wzorce

Budżet po dodaniu slajdów powitalnych: start 20 min (poznajmy się, obecność, zasady), potem 25 · 10 · 20 · 15.
Zadanie „O mnie” ma 10 minut i można je dokończyć na początku ćwiczeń 2.

## „O mnie”: wzorcowy wynik

```html
<!DOCTYPE html>
<html lang="pl">
  <head>
    <meta charset="utf-8">
    <title>Ola Nowak</title>
  </head>
  <body>
    <h1>Ola Nowak</h1>

    <h2>O mnie</h2>
    <p>Studiuję we Wrocławiu. <strong>Lubię uczyć się nowych rzeczy.</strong></p>
    <p>Po zajęciach pracuję w kawiarni.</p>

    <h2>Lubię</h2>
    <ul>
      <li>kawę</li>
      <li>góry</li>
      <li>dobre seriale</li>
    </ul>

    <h2>Mój plan na ten semestr</h2>
    <ol>
      <li>Zbudować własną stronę</li>
      <li>Zdać sesję
        <ul>
          <li>HTML i CSS</li>
          <li>Marketing</li>
        </ul>
      </li>
    </ol>
  </body>
</html>
```

## Na co patrzeć przy sprawdzaniu

- Jeden `h1`, niższe nagłówki jako `h2`.
- Każde `li` wewnątrz `ul` lub `ol`.
- Lista zagnieżdżona leży w środku `li`, a nie między `li`.
- Tekst tylko w `body`.

## „Dla szybszych” w zadaniu „Cześć, świecie”

Po usunięciu `</h1>` cała dalsza treść strony staje się nagłówkiem: duża i pogrubiona.
Przeglądarka nie zgłasza błędu. To dobry moment, żeby powiedzieć, że HTML wybacza, ale zgaduje.
