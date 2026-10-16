# Dawne ćwiczenia 6 (telefon i formularz): rozwiązania

Część „Telefon” należy teraz do ćwiczeń 6, formularz do ćwiczeń 4 (z wysyłką przez Make).

## Rozgrzewka

1. Rodzicowi kart. 2. `justify-content: space-between`. 3. Karty staną jedna pod drugą.

## „Telefon”

W `head` każdej podstrony:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

Na górze arkusza:

```css
img {
  max-width: 100%;
}
```

Na końcu arkusza:

```css
@media (max-width: 700px) {
  h1 {
    font-size: 32px;
  }

  .naglowek {
    flex-direction: column;
    gap: 12px;
  }

  .hero,
  .karty {
    flex-direction: column;
  }
}
```

## „Formularz kontaktowy” i „Formularz w stylu projektu”

```html
<form>
  <label for="imie">Imię</label>
  <input type="text" id="imie" name="imie" required>

  <label for="email">E-mail</label>
  <input type="email" id="email" name="email" required>

  <label for="tresc">Wiadomość</label>
  <textarea id="tresc" name="tresc" rows="5"></textarea>

  <button type="submit" class="przycisk">Wyślij</button>
</form>
```

```css
label {
  display: block;
  margin-top: 16px;
  font-weight: 600;
}

input,
textarea {
  display: block;
  width: 100%;
  padding: 12px;
  border: 1px solid #c9c2b8;
  border-radius: 10px;
  font: inherit;
}

input:focus,
textarea:focus {
  outline: 3px solid #cfe5df;
  border-color: #1f6f5c;
}

button.przycisk {
  margin-top: 16px;
  border: 0;
  cursor: pointer;
}
```

## Zapas

```css
@media (prefers-color-scheme: dark) {
  body {
    background: #14171c;
    color: #e8eaee;
  }

  a {
    color: #7ee0a1;
  }

  .karta,
  input,
  textarea {
    background: #1c2027;
    border-color: #2f3640;
    color: inherit;
  }
}

.przewijana {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px 8px;
  border-bottom: 1px solid #e6dfd6;
  text-align: left;
}

tr:nth-child(even) {
  background: #f6f3ee;
}
```

## Kamień milowy 5: lista do odhaczenia

- `meta viewport` na każdej podstronie.
- W trybie telefonu (ok. 375 px) żadna podstrona nie ma poziomego paska przewijania.
- Karty, hero i nagłówek w jednej kolumnie na wąskim ekranie.
- Formularz: trzy pola, każde z `label` połączonym przez `for` i `id`, przycisk.
- Pola ostylowane, fokus widoczny.
