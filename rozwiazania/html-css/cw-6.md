# Ćwiczenia 6 (dawne ćwiczenia 5, flexbox): rozwiązania

Rozgrzewka w nowej wersji: 1. `padding`. 2. `margin: 0 auto`. Część o telefonie: rozwiązania w [cw-6-dawne.md](cw-6-dawne.md), sekcja „Telefon”. Hero i grid są w „Zapasie”.

## Rozgrzewka

1. `padding`. 2. 200px. 3. `margin: 0 auto`.

## Flexbox Froggy, poziomy 1–13

1. `justify-content: flex-end;`
2. `justify-content: center;`
3. `justify-content: space-around;`
4. `justify-content: space-between;`
5. `align-items: flex-end;`
6. `justify-content: center; align-items: center;`
7. `justify-content: space-around; align-items: flex-end;`
8. `flex-direction: row-reverse;`
9. `flex-direction: column;`
10. `flex-direction: row-reverse; justify-content: flex-end;`
11. `flex-direction: column; justify-content: flex-end;`
12. `flex-direction: column-reverse; justify-content: space-between;`
13. `flex-direction: row-reverse; justify-content: center; align-items: flex-end;`

Gra bywa aktualizowana. Przejdź poziomy przed zajęciami i popraw listę, jeśli się zmieniła.

## Wzorce w projekcie

```css
.naglowek {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid #e6dfd6;
}

.naglowek h1 {
  margin: 0;
}

nav {
  display: flex;
  gap: 24px;
}

.karty {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
}

.karta {
  flex: 1 1 220px;
}

.hero {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 320px;
  text-align: center;
}
```

## Zapas

```css
.galeria {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.galeria img {
  width: 100%;
  height: 180px;
  object-fit: cover;
  border-radius: 12px;
}

.galeria img:first-child {
  grid-column: span 2;
}

.stopka-kolumny {
  display: flex;
  gap: 32px;
}

.stopka-kolumny > div {
  flex: 1;
}
```

## Kamień milowy 4: lista do odhaczenia

- Nagłówek: nazwa strony i `nav` w jednym rzędzie, na każdej podstronie.
- Hero z wyśrodkowaną treścią.
- Co najmniej trzy karty w rzędzie, równej szerokości (bez stałego `width`).
- Odstępy przez `gap`.
- Treść nadal w kontenerze o maksymalnej szerokości.
