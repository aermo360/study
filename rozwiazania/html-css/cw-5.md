# Ćwiczenia 5 (dawne ćwiczenia 4): rozwiązania

Rozgrzewka w nowej wersji: 1. Dane w formacie JSON. 2. Atrybutu `name`. 3. Linki wewnątrz `nav`. Wojna selektorów: 1 czerwony, 2 zielony, 3 biały, 4 czerwony (atrybut style).
Karta ma teraz 15 minut, a zabawa „Odwzoruj obrazek” jest cała w „Zapasie”. Poniżej rozgrzewka z dawnej wersji.

## Rozgrzewka

1. `.cena`. 2. `color`. 3. Linki wewnątrz `nav`.

## „Odwzoruj pudełko”

```css
* {
  box-sizing: border-box;
}

.pudelko {
  width: 300px;
  padding: 24px;
  border: 4px solid #1f6f5c;
  margin: 40px;
}
```

## „Karta”

```css
.karta {
  width: 280px;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.15);
}

.karta img {
  width: 100%;
  border-radius: 10px;
}

.karta h3 {
  margin: 16px 0 8px;
}

.karta p {
  margin: 0 0 16px;
}
```

## „Przycisk, który reaguje”

```css
.przycisk {
  display: inline-block;
  padding: 12px 24px;
  background: #1f6f5c;
  color: white;
  border-radius: 99px;
  text-decoration: none;
  transition: background 0.2s;
}

.przycisk:hover {
  background: #17544a;
}

.przycisk-obrys {
  background: transparent;
  border: 2px solid #1f6f5c;
  color: #1f6f5c;
}
```

## „Kontener w projekcie”

```css
body {
  margin: 0;
}

.kontener {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 24px;
}
```

## „Odwzoruj obrazek”

Pełne rozwiązania trzech poziomów: `cele/poziom-1.html`, `cele/poziom-2.html`, `cele/poziom-3.html`.
Obrazki celów w `public/materialy/html-css/cele/` powstały ze zrzutów tych plików (600 × 400 px).
Po zmianie rozwiązania trzeba zrobić zrzut od nowa.
