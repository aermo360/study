# Test z wykładów: pula 38 pytań z kluczem

Pytania zamknięte, cztery odpowiedzi, jedna poprawna. Na test wybierz 15–20 (np. po 5–7 z każdej części).
Poprawna odpowiedź jest pogrubiona. Przed drukiem przetasuj kolejność odpowiedzi, bo w tym pliku wzór bywa czytelny.
Plik jest tylko w repozytorium: katalog `rozwiazania/` nie trafia do obrazu Dockera ani na serwer.

## Część 1: jak działa WWW (wykład 2, ćwiczenia 1)

1. Czym jest WWW w stosunku do internetu?
   - A. To inna nazwa internetu
   - **B. To jedna z usług działających w internecie: strony połączone linkami**
   - C. To sieć kabli łącząca kontynenty
   - D. To program do przeglądania stron

2. Która część adresu `https://uczelnia.pl/plan.html` jest domeną?
   - A. `https://`
   - **B. `uczelnia.pl`**
   - C. `/plan.html`
   - D. `.html`

3. Do czego służy DNS?
   - A. Do szyfrowania połączenia
   - B. Do przechowywania plików strony
   - **C. Do zamiany nazwy domeny na adres IP serwera**
   - D. Do sprawdzania poprawności kodu

4. Co oznacza kod odpowiedzi 404?
   - A. Strona wczytała się poprawnie
   - B. Serwer ma awarię
   - C. Strona została przeniesiona na stałe
   - **D. Pod tym adresem nie ma pliku**

5. Który kod oznacza trwałe przekierowanie na nowy adres?
   - A. 200
   - **B. 301**
   - C. 404
   - D. 500

6. Co daje HTTPS w porównaniu z HTTP?
   - A. Szybsze wczytywanie obrazów
   - **B. Szyfrowanie danych między przeglądarką a serwerem**
   - C. Gwarancję, że strona jest uczciwa
   - D. Lepszą pozycję każdej strony w wynikach wyszukiwania

7. Czym różni się domena od hostingu?
   - **A. Domena to nazwa (adres), hosting to miejsce na serwerze na pliki strony**
   - B. Domena jest płatna, hosting zawsze darmowy
   - C. Domena to serwer, hosting to nazwa
   - D. Niczym, to dwa słowa na to samo

8. Które trzy języki tworzą stronę w przeglądarce i za co odpowiadają?
   - A. HTML wygląd, CSS treść, JavaScript adres
   - **B. HTML treść i struktura, CSS wygląd, JavaScript zachowanie**
   - C. HTML zachowanie, CSS struktura, JavaScript wygląd
   - D. HTTP treść, DNS wygląd, URL zachowanie

9. Co odróżnia XHTML od HTML?
   - A. XHTML ma zupełnie inne znaczniki
   - B. XHTML nie pozwala na obrazy
   - **C. XHTML wymaga ścisłego zapisu: zamkniętych znaczników, małych liter i cudzysłowów**
   - D. XHTML jest nowszy i zastąpił HTML

10. Jak nazywa się plik strony głównej, którego serwer szuka domyślnie?
    - A. `home.html`
    - B. `start.html`
    - **C. `index.html`**
    - D. `main.html`

## Część 2: HTML (wykład 3, ćwiczenia 1–2)

11. Co to jest DOM?
    - **A. Drzewo elementów, które przeglądarka buduje z kodu HTML**
    - B. Nazwa firmy hostingowej
    - C. Rodzaj arkusza stylów
    - D. Protokół przesyłania stron

12. Gdzie widać treść znacznika `title`?
    - A. Jako największy nagłówek na stronie
    - **B. Na karcie przeglądarki i w wynikach wyszukiwania**
    - C. W stopce strony
    - D. Nigdzie

13. Czym różni się `head` od `header`?
    - A. Niczym, to skrót i pełna nazwa
    - B. `head` to stopka, `header` to nagłówek
    - **C. `head` to niewidoczne informacje o dokumencie, `header` to widoczny nagłówek strony**
    - D. `head` jest w CSS, `header` w HTML

14. Który znacznik oznacza główną treść strony?
    - A. `<body>`
    - B. `<div>`
    - C. `<section>`
    - **D. `<main>`**

15. Ile nagłówków `h1` powinna mieć strona?
    - **A. Jeden: tytuł całej strony**
    - B. Tyle, ile jest akapitów
    - C. Żadnego, wystarczy `title`
    - D. Co najmniej trzy

16. Do czego służy atrybut `alt` obrazu?
    - A. Ustawia szerokość obrazu
    - **B. Opisuje obraz dla czytnika ekranu, wyszukiwarki i na wypadek, gdy obraz się nie wczyta**
    - C. Podaje adres pliku obrazu
    - D. Dodaje ramkę wokół obrazu

17. Który link jest zapisany ścieżką względną?
    - A. `href="https://uczelnia.pl/plan.html"`
    - B. `href="C:\strona\plan.html"`
    - **C. `href="plan.html"`**
    - D. `href="www.uczelnia.pl"`

18. Do czego służy tabela w HTML?
    - A. Do układania strony w kolumnach
    - **B. Do prezentowania danych w wierszach i kolumnach**
    - C. Do tworzenia menu
    - D. Do galerii zdjęć

19. Który tekst linku jest najlepszy?
    - A. „Kliknij tutaj”
    - B. „Więcej”
    - C. „Link”
    - **D. „Zobacz menu kawiarni”**

20. Co robi walidator W3C?
    - A. Publikuje stronę w internecie
    - B. Przyspiesza wczytywanie strony
    - **C. Sprawdza, czy kod HTML jest zgodny z regułami języka**
    - D. Projektuje wygląd strony

## Część 3: CSS (wykład 1, ćwiczenia 3, 5 i 6)

21. Jak podpina się zewnętrzny arkusz stylów?
    - **A. Znacznikiem `link` w `head`**
    - B. Znacznikiem `a` w `body`
    - C. Atrybutem `alt`
    - D. Znacznikiem `title`

22. Który selektor wybiera elementy z klasą `cena`?
    - A. `#cena`
    - **B. `.cena`**
    - C. `cena`
    - D. `*cena`

23. Która reguła wygra, gdy obie ustawiają kolor tego samego akapitu z klasą `wazne`: `p` czy `.wazne`?
    - A. `p`, bo jest krótsza
    - B. Ta, która jest wyżej w pliku
    - **C. `.wazne`, bo klasa jest dokładniejsza niż znacznik**
    - D. Żadna, kolory się zmieszają

24. Co rozstrzyga, gdy dwa selektory są równie dokładne?
    - A. Długość nazwy klasy
    - **B. Kolejność: wygrywa reguła zapisana niżej**
    - C. Kolejność alfabetyczna
    - D. Przeglądarka losuje

25. Wymień warstwy box modelu od środka na zewnątrz.
    - A. margin, border, padding, treść
    - B. treść, margin, border, padding
    - **C. treść, padding, border, margin**
    - D. treść, border, padding, margin

26. Czym różni się `padding` od `margin`?
    - **A. `padding` to odstęp wewnątrz pudełka, `margin` na zewnątrz**
    - B. `padding` to ramka, `margin` to tło
    - C. Niczym
    - D. `padding` działa w pionie, `margin` w poziomie

27. Na którym elemencie ustawia się `display: flex`, żeby karty stanęły obok siebie?
    - A. Na każdej karcie
    - **B. Na elemencie, który zawiera karty (rodzicu)**
    - C. Na elemencie `body`, zawsze
    - D. Na pierwszej karcie

28. Czym różni się flexbox od gridu?
    - A. Flexbox jest do tekstu, grid do obrazów
    - B. Flexbox działa tylko na telefonach
    - **C. Flexbox układa w jednym wymiarze (rząd albo kolumna), grid w dwóch (wiersze i kolumny)**
    - D. Niczym, to dwie nazwy tego samego

29. Do czego służy media query?
    - A. Do wstawiania filmów
    - **B. Do stosowania reguł tylko przy spełnionym warunku, np. szerokości ekranu**
    - C. Do łączenia arkuszy stylów
    - D. Do sprawdzania błędów w CSS

30. Po co na stronie znacznik `meta viewport`?
    - A. Ustawia polskie znaki
    - B. Dodaje opis dla wyszukiwarki
    - C. Podpina arkusz stylów
    - **D. Każe telefonowi użyć prawdziwej szerokości ekranu**

## Część 4: API, automatyzacje i AI (wykład 2, ćwiczenia 3–4)

31. Czym jest API?
    - A. Językiem do opisu wyglądu strony
    - **B. Umówionym sposobem, w jaki jeden program prosi inny program o dane albo czynność**
    - C. Rodzajem przeglądarki
    - D. Plikiem z obrazkami strony

32. W jakim formacie API NBP odsyła kurs waluty po dopisaniu `?format=json`?
    - A. HTML
    - B. CSS
    - **C. JSON**
    - D. JPG

33. Czym różni się metoda GET od POST?
    - **A. GET pobiera dane z parametrami w adresie, POST wysyła dane w treści zapytania**
    - B. GET jest szyfrowany, POST nie
    - C. POST działa tylko w Make
    - D. Niczym, to dwie nazwy tego samego

34. Dlaczego klucza API nie wpisuje się w kod strony?
    - A. Bo spowalnia stronę
    - B. Bo przeglądarka go nie rozumie
    - C. Bo walidator zgłosi błąd
    - **D. Bo każdy może go odczytać przez „Zbadaj”, a klucz działa jak hasło**

35. Pole formularza widać na stronie, ale jego wartość nie dociera do automatyzacji. Czego najpewniej brakuje?
    - A. Atrybutu `id`
    - **B. Atrybutu `name`**
    - C. Znacznika `label`
    - D. Atrybutu `placeholder`

36. Czym jest webhook?
    - A. Rodzajem linku do obrazka
    - B. Programem do pisania kodu
    - **C. Adresem, pod który program wysyła dane w chwili zdarzenia**
    - D. Ustawieniem prywatności w przeglądarce

37. Co oznacza kod odpowiedzi 401?
    - A. Wszystko w porządku
    - **B. Serwer nie wie, kim jest pytający: brak klucza albo zły klucz**
    - C. Strona została przeniesiona
    - D. Serwer ma awarię

38. Czym agent kodujący różni się od czatu AI?
    - A. Agent nie popełnia błędów
    - B. Agent działa bez internetu
    - **C. Agent sam tworzy i zmienia pliki w projekcie i sprawdza wynik**
    - D. Niczym, to dwie nazwy tego samego

## Klucz

1 B · 2 B · 3 C · 4 D · 5 B · 6 B · 7 A · 8 B · 9 C · 10 C
11 A · 12 B · 13 C · 14 D · 15 A · 16 B · 17 C · 18 B · 19 D · 20 C
21 A · 22 B · 23 C · 24 B · 25 C · 26 A · 27 B · 28 C · 29 B · 30 D
31 B · 32 C · 33 A · 34 D · 35 B · 36 C · 37 B · 38 C
