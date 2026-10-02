# Ćwiczenia 3: rozwiązania

## Rozgrzewka

1. `alt`. 2. `<main>`. 3. `href="kontakt.html"`.

## „Paleta i typografia”: wzorcowy arkusz

```css
body {
  background: #f6f3ee;
  color: #1f1a17;
  font-family: Arial, sans-serif;
  line-height: 1.6;
}

h1,
h2 {
  color: #1f6f5c;
}

h1 {
  font-size: 40px;
}

a {
  color: #1f6f5c;
}

footer {
  color: #6b625b;
  font-size: 14px;
}
```

## Quiz o kaskadzie

Akapit z klasą `wazne`, reguły po kolei: `p` szary, `.wazne` czerwony, `p` granatowy. Wynik: czerwony.
Klasa jest dokładniejsza niż znacznik, więc kolejność w pliku nie ma tu znaczenia.

## CSS Diner, poziomy 1–10

1. `plate` 2. `bento` 3. `#fancy` 4. `plate apple` 5. `#fancy pickle`
6. `.small` 7. `orange.small` 8. `bento orange.small` 9. `plate, bento` 10. `*`

Gra bywa aktualizowana. Przejdź poziomy przed zajęciami i popraw listę, jeśli się zmieniła.

## „Menu i stopka” (zapas)

```css
nav a {
  color: #6b625b;
  font-weight: bold;
  text-decoration: none;
}

nav a:hover,
nav a.aktywny {
  color: #1f6f5c;
}
```

## Kamień milowy 2: lista do odhaczenia

- `style.css` podpięty w `head` każdej podstrony.
- Trzy kolory: tło, tekst, akcent. Tekst czytelny z dwóch metrów.
- `font-family` i `line-height` dla `body`.
- Nagłówki z własnym rozmiarem i kolorem, linki w kolorze z palety.
- Co najmniej jedna własna klasa użyta w HTML i w CSS.
