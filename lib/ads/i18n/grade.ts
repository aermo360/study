/**
 * Przekłady obszaru „grade”: ocena kampanii (grade.ts, grade-google.ts), uwagi z weryfikacji reklam (policy.ts)
 * i rundy optymalizacji (rounds.ts). Polski tekst → przekład. Nazwy z definicji platform (cele, zdarzenia, terminy)
 * są tłumaczone w słownikach platform, a zapytania i teksty reklam zostają po polsku (polski rynek).
 */
export const UK: Record<string, string> = {
  "utm_source={source} wskazuje inną platformę: w Google Analytics ta kampania zostanie policzona jako inny kanał.": "utm_source={source} вказує на іншу платформу: у Google Analytics ця кампанія буде зарахована як інший канал.",
  "Wpisz utm_source={source}.": "Введи utm_source={source}.",
  "Społeczność jest trafna, ale tylko jedna: te same osoby szybko zobaczą post wiele razy i przestaną klikać.": "Спільнота влучна, але лише одна: ті самі люди швидко побачать пост багато разів і перестануть натискати.",
  "Dodaj jeszcze 2–3 trafne społeczności (np. {wanted}).": "Додай ще 2–3 влучні спільноти (наприклад, {wanted}).",
  "Nie było żadnej decyzji, więc nie ma czego ocenić.": "Не було жодного рішення, тож немає чого оцінювати.",
  "Te punkty rosną razem z zyskiem: na razie masz {pct}% możliwej poprawy.": "Ці бали зростають разом із прибутком: поки що маєш {pct}% можливого покращення.",
  "Stawka za kliknięcie na poziomie rynku": "Ставка за клік на рівні ринку",
  "Maksymalna stawka {cpc} zł przy typowej ok. {typical} zł za kliknięcie: reklama prawie nie wchodzi do aukcji.": "Максимальна ставка {cpc} zł за типової близько {typical} zł за клік: оголошення майже не потрапляє в аукціон.",
  "Podnieś limit stawki w pobliże typowej ceny kliknięcia albo go usuń.": "Підніми ліміт ставки ближче до типової ціни кліка або прибери його.",
  "Reklama prowadzi na stronę klienta": "Оголошення веде на сайт клієнта",
  "Reklama ma prawdziwy tekst": "Оголошення має справжній текст",
  "Godziny emisji nie odcinają klientów": "Години показу не відсікають клієнтів",
  "Koszt docelowy możliwy do osiągnięcia": "Цільова вартість досяжна",
  "Język odbiorców": "Мова аудиторії",
  "Adres docelowy nie prowadzi na stronę klienta ({domain}): płacisz za kliknięcia, które trafiają w inne miejsce.": "Цільова адреса не веде на сайт клієнта ({domain}): ти платиш за кліки, які потрапляють в інше місце.",
  "Wpisz adres w domenie {domain}.": "Введи адресу в домені {domain}.",
  "Tekst reklamy nic nie mówi o ofercie: odbiorca nie wie, co kupuje i dlaczego ma kliknąć.": "Текст оголошення нічого не каже про пропозицію: людина не знає, що купує і навіщо натискати.",
  "Napisz, co sprzedaje klient, dla kogo i co odbiorca z tego ma.": "Напиши, що продає клієнт, для кого і яка від цього користь.",
  "Harmonogram obejmuje tylko ok. {pct}% ruchu w tygodniu: przez resztę czasu klient nie zobaczy reklamy, a budżet nie zostanie wydany albo wyda się drożej.": "Розклад охоплює лише близько {pct}% трафіку за тиждень: решту часу клієнт не побачить оголошення, а бюджет не витратиться або витратиться дорожче.",
  "Zostaw cały dzień albo wyłącz tylko te godziny, w których naprawdę nie ma klientów.": "Залиш увесь день або вимкни лише ті години, коли клієнтів справді немає.",
  "Docelowy koszt {amount} zł jest dużo niższy niż to, ile realnie kosztuje wynik (ok. {cpa} zł): system przegrywa aukcje i prawie nie wydaje budżetu.": "Цільова вартість {amount} zł набагато нижча за реальну вартість результату (близько {cpa} zł): система програє аукціони й майже не витрачає бюджет.",
  "Usuń kwotę albo ustaw ją blisko kosztu z briefu, a obniżaj dopiero po zebraniu wyników.": "Прибери суму або встанови її близько до вартості з брифу, а знижуй лише після перших результатів.",
  "Wybrany język pomija osoby, które korzystają z polskiego interfejsu, czyli prawie wszystkich klientów.": "Вибрана мова оминає людей, які користуються польським інтерфейсом, тобто майже всіх клієнтів.",
  "Dodaj język polski.": "Додай польську мову.",
  "Społeczności (subreddity) pasują do klienta": "Спільноти (сабреддити) підходять клієнту",
  "Ton posta pasuje do Reddita": "Тон поста пасує до Reddit",
  // ── Etykiety pozycji oceny ──
  "Cel kampanii pasuje do celu biznesowego": "Мета кампанії відповідає бізнес-цілі",
  "Cel optymalizacji w grupach reklam": "Ціль оптимізації в групах оголошень",
  "Cel skuteczności w zestawach reklam": "Ціль ефективності в наборах оголошень",
  "Piksel i zdarzenie konwersji": "Піксель і подія конверсії",
  "Parametry UTM w adresie": "Параметри UTM в адресі",
  "Kategoria reklam specjalnych": "Спеціальна категорія оголошень",
  "Budżet zgodny z briefem i z fazą nauki": "Бюджет відповідає брифу та етапу навчання",
  "Daty emisji z briefu": "Дати показу з брифу",
  "Lokalizacja: tam, gdzie są klienci": "Локація: там, де є клієнти",
  "Wiek i płeć": "Вік і стать",
  "Grupa nie jest zawężona na siłę": "Аудиторію не звужено без потреби",
  "Kreacje pasują do umiejscowień": "Креативи відповідають місцям розміщення",
  "Dobór kreacji": "Вибір креативів",
  "Tekst i przycisk przechodzą weryfikację": "Текст і кнопка проходять перевірку",
  "Hook w pierwszych 2 sekundach": "Гачок у перші 2 секунди",
  "Spark Ads z postem twórcy": "Spark Ads із дописом автора",
  "Umiejscowienia przy sprzedaży": "Місця розміщення для продажів",
  "Godziny emisji (dayparting)": "Години показу (dayparting)",
  "Stawki pod konwersje i właściwe cele konwersji": "Ставки на конверсії та правильні цілі конверсій",
  "Typy dopasowania i wykluczające słowa kluczowe": "Типи відповідності та мінус-слова",
  "Grupy reklam według usług (tematyczne)": "Групи оголошень за послугами (тематичні)",
  "Słowa kluczowe w nagłówkach": "Ключові слова в заголовках",
  "Różne nagłówki, bez powtórzeń": "Різні заголовки, без повторів",
  "Przypinanie z umiarem": "Закріплення в міру",
  "Zasoby: linki do podstron, objaśnienia, połączenie": "Ресурси: посилання на сайт, уточнення, дзвінок",
  "Lokalizacja: obecność w obszarze działania": "Локація: присутність у зоні обслуговування",
  "Sieci: tylko wyszukiwarka": "Мережі: лише пошук",
  "Budżet dzienny a stawka": "Денний бюджет і ставка",
  "Strona docelowa i śledzenie (automatyczne tagowanie lub UTM)": "Цільова сторінка та відстеження (автоматичне позначення тегами або UTM)",
  "Kampania się wyświetla": "Кампанія показується",
  "Jakość całej kampanii po poprawkach": "Якість усієї кампанії після виправлень",
  "Zysk z kampanii po decyzjach": "Прибуток кампанії після рішень",
  "Budżet zmieniany stopniowo": "Бюджет змінюється поступово",
  "Bez nerwowego klikania": "Без нервових змін",

  // ── Ocena: cel, optymalizacja, śledzenie ──
  "{a} albo {b}": "{a} або {b}",
  "pod to, co klient mierzy": "на те, що вимірює клієнт",
  "„{chosen}” to instrukcja dla systemu zgodna z tym, czego chce klient.": "«{chosen}» — це інструкція для системи, яка відповідає тому, чого хоче клієнт.",
  "Wybrany cel „{chosen}” każe systemowi szukać innych ludzi niż ci, na których zarabia klient. System przyprowadza dokładnie to, o co go poprosisz.":
    "Вибрана мета «{chosen}» змушує систему шукати інших людей, ніж ті, на яких заробляє клієнт. Система приводить саме те, про що ви її просите.",
  "Wybierz cel: {wanted}.": "Виберіть мету: {wanted}.",
  "{sets} optymalizują pod wynik, który ma dla klienta wartość.": "{sets} оптимізуються під результат, цінний для клієнта.",
  "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: znajdzie ludzi, którzy klikają albo oglądają, a nie kupują.":
    "«{label}» змушує систему шукати інший результат, ніж той, що цінний для клієнта: вона знайде людей, які клікають або дивляться, а не купують.",
  "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: wyniki będą tańsze, ale nie przełożą się na to, czego chce klient.":
    "«{label}» змушує систему шукати інший результат, ніж той, що цінний для клієнта: результати будуть дешевшими, але не дадуть того, чого хоче клієнт.",
  "Ustaw cel optymalizacji: {wanted}.": "Установіть ціль оптимізації: {wanted}.",
  "Ustaw cel skuteczności: {wanted}.": "Установіть ціль ефективності: {wanted}.",
  "Piksel mierzy zakupy, więc system wie, kogo szukać, a Ty widzisz prawdziwy koszt zakupu.": "Піксель вимірює покупки, тож система знає, кого шукати, а ви бачите реальну вартість покупки.",
  "Bez piksela (albo z innym zdarzeniem) system optymalizuje „na ślepo”, a kolumna „Wyniki” nie pokaże sprzedaży.":
    "Без пікселя (або з іншою подією) система оптимізує «наосліп», а стовпець «Результати» не покаже продажів.",
  "Wybierz {pixel} i zdarzenie „{purchase}”.": "Виберіть {pixel} і подію «{purchase}».",
  "W Google Analytics ruch z kampanii będzie podpisany.": "У Google Analytics трафік із кампанії буде підписаний.",
  "Bez utm_source, utm_medium i utm_campaign ruch z reklam zleje się z innym w analityce.": "Без utm_source, utm_medium і utm_campaign трафік з оголошень змішається в аналітиці з іншим.",
  "W „Parametrach adresu URL” dodaj utm_source, utm_medium i utm_campaign.": "У «Параметрах URL-адреси» додайте utm_source, utm_medium і utm_campaign.",

  // ── Ocena: kategoria specjalna, budżet, daty ──
  "Ta oferta należy do kategorii specjalnej. Bez jej zaznaczenia reklamy zostaną odrzucone.": "Ця пропозиція належить до спеціальної категорії. Якщо її не позначити, оголошення буде відхилено.",
  "Zaznacz właściwą kategorię reklam specjalnych.": "Позначте відповідну спеціальну категорію оголошень.",
  "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci oraz zawęża promień.":
    "Позначена спеціальна категорія без потреби блокує таргетинг за віком і статтю та звужує радіус.",
  "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci.": "Позначена спеціальна категорія без потреби блокує таргетинг за віком і статтю.",
  "Odznacz kategorię, która nie dotyczy oferty.": "Зніміть позначку з категорії, яка не стосується пропозиції.",
  "Kategoria zaznaczona, reklamy przejdą weryfikację.": "Категорію позначено, оголошення пройдуть перевірку.",
  "Oferta nie wymaga kategorii specjalnej i słusznie jej nie zaznaczono.": "Пропозиція не потребує спеціальної категорії, і її слушно не позначено.",
  "Budżet na całą akcję: ok. {total} zł, tak jak w briefie.": "Бюджет на всю акцію: бл. {total} zł, як у брифі.",
  "W okresie akcji kampania wyda ok. {total} zł, a klient przeznaczył {amount} zł na całość.": "За період акції кампанія витратить бл. {total} zł, а клієнт виділив {amount} zł на все.",
  "Budżet ok. {have} zł dziennie, tak jak w briefie.": "Бюджет бл. {have} zł на день, як у брифі.",
  "Budżet to ok. {have} zł dziennie, a klient przeznaczył ok. {want} zł.": "Бюджет — бл. {have} zł на день, а клієнт виділив бл. {want} zł.",
  "Budżet nie jest rozdrobniony.": "Бюджет не роздроблений.",
  "{n} zestaw reklam dzieli": "{n} набір оголошень ділить",
  "{n} zestawy reklam dzielą": "{n} набори оголошень ділять",
  "{n} zestawów reklam dzieli": "{n} наборів оголошень ділять",
  "{n} grupa reklam dzieli": "{n} група оголошень ділить",
  "{n} grupy reklam dzielą": "{n} групи оголошень ділять",
  "{n} grup reklam dzieli": "{n} груп оголошень ділять",
  "{head} mały budżet: żaden nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.":
    "{head} невеликий бюджет: жоден не набере ~{events} конверсій за тиждень, тож усі застрягнуть на етапі навчання.",
  "{head} mały budżet: żadna nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.":
    "{head} невеликий бюджет: жодна не набере ~{events} конверсій за тиждень, тож усі застрягнуть на етапі навчання.",
  "Trzymaj się budżetu z briefu i połącz zestawy reklam (mniej = szybsze wyjście z fazy nauki).": "Дотримуйтеся бюджету з брифу й об'єднайте набори оголошень (менше = швидший вихід з етапу навчання).",
  "Trzymaj się budżetu z briefu i połącz grupy reklam (mniej = szybsze wyjście z fazy nauki).": "Дотримуйтеся бюджету з брифу й об'єднайте групи оголошень (менше = швидший вихід з етапу навчання).",
  "Kampania startuje i kończy się wtedy, kiedy chce klient.": "Кампанія стартує й завершується тоді, коли хоче клієнт.",
  "Daty emisji wychodzą poza okres z briefu (np. brak daty końca przy akcji, która się kończy).": "Дати показу виходять за період із брифу (напр., немає дати завершення в акції, яка закінчується).",
  "Ustaw start od {start} i koniec najpóźniej {end}.": "Установіть початок від {start} і завершення не пізніше {end}.",
  "Ustaw start od {start}.": "Установіть початок від {start}.",

  // ── Ocena: odbiorcy, umiejscowienia, kreacje, tekst ──
  "Reklama trafia tam, gdzie klient może kupić.": "Оголошення потрапляє туди, де покупці можуть купити.",
  "Część budżetu idzie do ludzi, którzy nie mogą zostać klientami (za szeroko), albo pomijasz dużą część rynku (za wąsko).":
    "Частина бюджету йде на людей, які не можуть стати клієнтами (надто широко), або ви пропускаєте велику частину ринку (надто вузько).",
  "Ustaw lokalizację zgodnie z zasięgiem działania firmy z briefu.": "Установіть локацію відповідно до зони роботи компанії з брифу.",
  "Wiek i płeć nie odcinają prawdziwych klientów (a automatyczne kierowanie i tak traktuje je jako sugestie).":
    "Вік і стать не відсікають справжніх клієнтів (а автоматичний таргетинг і так сприймає їх як підказки).",
  "Ustawienia wieku lub płci wycinają klientów z briefu albo obejmują niepełnoletnich.": "Налаштування віку або статі відсікають клієнтів із брифу або охоплюють неповнолітніх.",
  "Zostaw szerzej (od 18 lat) albo włącz {auto} i podaj wiek jako sugestię.": "Залиште ширше (від 18 років) або увімкніть {auto} і вкажіть вік як підказку.",
  "System ma wystarczająco dużo ludzi, wśród których szuka kupujących.": "Система має достатньо людей, серед яких шукає покупців.",
  "Bardzo mała grupa: drogie wyświetlenia, szybkie wypalenie reklamy, mało danych dla algorytmu.": "Дуже мала аудиторія: дорогі покази, швидке вигорання оголошення, мало даних для алгоритму.",
  "Usuń zawężające zainteresowania albo poszerz lokalizację.": "Видаліть інтереси, що звужують аудиторію, або розширте локацію.",
  "Brak reklam.": "Немає оголошень.",
  "Dodaj reklamę.": "Додайте оголошення.",
  "Format kreacji pasuje do miejsc, w których się wyświetli.": "Формат креативу відповідає місцям, де він показуватиметься.",
  "Kreacja kwadratowa lub pozioma w {places} wyświetla się z pasami: wygląda jak reklama i gorzej działa.":
    "Квадратний або горизонтальний креатив у {places} показується зі смугами: виглядає як реклама і працює гірше.",
  "Zostaw {auto} albo w pionowych miejscach używaj tylko kreacji 9:16 (podmień kwadrat, a nie tylko dodaj pion).":
    "Залиште {auto} або у вертикальних місцях використовуйте лише креативи 9:16 (замініть квадрат, а не просто додайте вертикальний).",
  "Brak kreacji.": "Немає креативів.",
  "Dodaj kreację z biblioteki.": "Додайте креатив із бібліотеки.",
  "Mocny pierwszy kadr, natywny styl i kilka wariantów: system ma z czego wybierać.": "Сильний перший кадр, нативний стиль і кілька варіантів: системі є з чого вибирати.",
  "Wybrane kreacje słabo zatrzymują kciuk albo nie pokazują tego, co sprzedajemy.": "Вибрані креативи погано зупиняють скролінг або не показують того, що ми продаємо.",
  "Jedna kreacja to brak wyboru dla systemu.": "Один креатив — це відсутність вибору для системи.",
  "Wybierz kreację z mocnym początkiem i natywnym stylem, dodaj drugi wariant.": "Виберіть креатив із сильним початком і нативним стилем, додайте другий варіант.",
  "Tekst jest czytelny, przycisk pasuje do celu, reklama przejdzie weryfikację.": "Текст зрозумілий, кнопка відповідає меті, оголошення пройде перевірку.",
  "Uwagi z weryfikacji: {list}.": "Зауваження перевірки: {list}.",
  "Przycisk nie pasuje do celu albo tekst jest za długi.": "Кнопка не відповідає меті або текст задовгий.",
  "Popraw tekst (bez obietnic i krzyku), dobierz przycisk do tego, co ma zrobić odbiorca.": "Виправте текст (без обіцянок і крику), підберіть кнопку до того, що має зробити глядач.",

  // ── Ocena: TikTok ──
  "Każda kreacja zaczyna się od czegoś, co zatrzymuje kciuk: pytania, ruchu, twarzy, efektu.": "Кожен креатив починається з того, що зупиняє скролінг: питання, руху, обличчя, ефекту.",
  "Część kreacji zaczyna się od logo, planszy albo powolnego ujęcia. Na TikToku decydują 2 pierwsze sekundy: bez hooka widz przewija, a system pokazuje reklamę drożej i rzadziej.":
    "Частина креативів починається з логотипа, заставки або повільного кадру. У TikTok усе вирішують перші 2 секунди: без гачка глядач гортає далі, а система показує оголошення дорожче й рідше.",
  "Wybierz kreacje, które od pierwszej sekundy pokazują problem, efekt albo twarz, i wyłącz reklamy ze „spotem”.":
    "Виберіть креативи, які з першої секунди показують проблему, результат або обличчя, і вимкніть оголошення з «роликом».",
  "Spark Ads wyświetla prawdziwy post z konta: polubienia i komentarze zostają przy filmie, a reklama wygląda jak zwykły TikTok.":
    "Spark Ads показує справжній допис з акаунта: вподобання й коментарі залишаються під відео, а оголошення виглядає як звичайний TikTok.",
  "Klient ma autoryzację Spark Ads od twórcy, a kampania używa tylko własnej tożsamości. Reklama wygląda jak reklama i traci społeczny dowód słuszności.":
    "Клієнт має авторизацію Spark Ads від автора, а кампанія використовує лише власну ідентичність. Оголошення виглядає як реклама і втрачає соціальний доказ.",
  "W reklamie włącz „Użyj konta TikTok do wyświetlania reklam Spark Ads” i wybierz post twórcy.": "В оголошенні увімкніть «Використовувати акаунт TikTok для показу Spark Ads» і виберіть допис автора.",
  "Budżet idzie głównie do kanału TikToka, gdzie ludzie kupują, a nie do przypadkowych kliknięć w aplikacjach partnerskich.":
    "Бюджет іде переважно в стрічку TikTok, де люди купують, а не на випадкові кліки в партнерських застосунках.",
  "Zostaw tylko TikTok albo automatyczne umiejscowienie, które samo ogranicza słabe miejsca.": "Залиште лише TikTok або автоматичне розміщення, яке саме обмежує слабкі місця.",
  "Wybrane godziny obejmują dużą część ruchu w aplikacji. Najwięcej osób ogląda wieczorem.": "Вибрані години охоплюють велику частину трафіку в застосунку. Найбільше людей дивиться ввечері.",
  "Wybrane godziny to tylko ok. {pct}% ruchu w aplikacji (najwięcej osób ogląda wieczorem, ale to nie cały ruch). Im węższe godziny, tym drożej wydaje się budżet.":
    "Вибрані години — це лише бл. {pct}% трафіку в застосунку (найбільше людей дивиться ввечері, але це не весь трафік). Що вужчі години, то дорожче витрачається бюджет.",
  "Ustaw „Cały dzień” albo zostaw co najmniej popołudnie i wieczór.": "Установіть «Увесь день» або залиште принаймні другу половину дня й вечір.",

  // ── Ocena: kampania wyłączona, napraw konto ──
  "Kampania, wszystkie zestawy albo wszystkie reklamy są wyłączone: nic się nie wyświetli i nic nie sprzeda.":
    "Кампанію, усі набори або всі оголошення вимкнено: нічого не показуватиметься і нічого не продасться.",
  "Włącz kampanię oraz co najmniej jeden zestaw (grupę) i reklamę.": "Увімкніть кампанію та щонайменше один набір (групу) і оголошення.",
  "Po poprawkach kampania jest zgodna z dobrymi praktykami.": "Після виправлень кампанія відповідає найкращим практикам.",
  "Ogólna ocena konfiguracji: {pct}%. {list}.": "Загальна оцінка налаштувань: {pct}%. {list}.",

  // ── Ocena: Google Ads ──
  "„{chosen}”: kreator od razu proponuje strategię i ustawienia pod to, na czym zarabia klient.": "«{chosen}»: майстер одразу пропонує стратегію й налаштування під те, на чому заробляє клієнт.",
  "Cel „{chosen}” nie mówi Google, czego chce klient. Kreator podsuwa wtedy inne strategie i ustawienia.": "Мета «{chosen}» не каже Google, чого хоче клієнт. Тоді майстер пропонує інші стратегії й налаштування.",
  "Google licytuje pod telefony i formularze, czyli pod to, na czym zarabia klient, i widzi każdą taką konwersję.":
    "Google робить ставки на дзвінки й форми, тобто на те, на чому заробляє клієнт, і бачить кожну таку конверсію.",
  "„Kliknięcia” albo „udział w wyświetleniach” każą Google szukać tanich kliknięć, a nie klientów.": "«Кліки» або «частка показів» змушують Google шукати дешеві кліки, а не клієнтів.",
  "Cele konwersji nie obejmują wszystkich sposobów kontaktu ({list}): część klientów jest dla systemu niewidoczna.":
    "Цілі конверсій не охоплюють усіх способів зв'язку ({list}): частина клієнтів для системи невидима.",
  "„Wyświetlenie strony” to nie wynik biznesowy: zawyża liczbę konwersji i myli strategię.": "«Перегляд сторінки» — не бізнес-результат: він завищує кількість конверсій і плутає стратегію.",
  "Ustaw „Na czym chcesz się skupić: Konwersje” i cele konwersji: {list}.": "Установіть «На чому зосередитися: Конверсії» і цілі конверсій: {list}.",
  "Reklama łapie ok. {pct}% wartościowych wyszukiwań i nie wyświetla się na zapytania o pracę, darmowe porady ani „zrób to sam”.":
    "Оголошення охоплює бл. {pct}% цінних пошукових запитів і не показується на запити про роботу, безкоштовні поради чи «зроби сам».",
  "Kampania może się wyświetlić m.in. na {list}: to ludzie, którzy nie zostaną klientami, a każde kliknięcie kosztuje.":
    "Кампанія може показуватися, зокрема, за запитами {list}: це люди, які не стануть клієнтами, а кожен клік коштує грошей.",
  "Słowa kluczowe obejmują tylko ok. {pct}% wartościowych wyszukiwań.": "Ключові слова охоплюють лише бл. {pct}% цінних пошукових запитів.",
  "Używaj dopasowania do wyrażenia i ścisłego dla głównych fraz, a do kampanii dodaj wykluczenia, np. praca, darmo, darmowa, jak samemu, kurs (wykluczenia nie obejmują odmian).":
    "Для головних фраз використовуйте фразову й точну відповідність, а до кампанії додайте мінус-слова, напр. praca, darmo, darmowa, jak samemu, kurs (мінус-слова не охоплюють інших форм слова).",
  "Brak grup reklam ze słowami kluczowymi.": "Немає груп оголошень із ключовими словами.",
  "Utwórz grupy reklam, po jednej na usługę.": "Створіть групи оголошень, по одній на послугу.",
  "Każda grupa reklam to jedna usługa: nagłówki mogą powtarzać słowa kluczowe, a link prowadzi na właściwą podstronę.":
    "Кожна група оголошень — це одна послуга: заголовки можуть повторювати ключові слова, а посилання веде на потрібну підсторінку.",
  "Różne usługi w jednej grupie reklam to jedna reklama dla wszystkich: nagłówki nie pasują do części zapytań, spada trafność i Wynik jakości.":
    "Різні послуги в одній групі оголошень — це одне оголошення для всіх: заголовки не відповідають частині запитів, падають релевантність і Показник якості.",
  "Podziel słowa kluczowe na grupy reklam według usług (każda z własną reklamą i podstroną).": "Розподіліть ключові слова на групи оголошень за послугами (кожна з власним оголошенням і підсторінкою).",
  "Nagłówki powtarzają to, czego ktoś szuka: wyższa trafność reklamy i Wynik jakości, a Google pogrubia pasujące słowa.":
    "Заголовки повторюють те, що людина шукає: вища релевантність оголошення та Показник якості, а Google виділяє збіги жирним.",
  "Nagłówki nie zawierają słów kluczowych grupy. Google ocenia trafność reklamy „poniżej średniej”, więc płacisz więcej za gorszą pozycję.":
    "Заголовки не містять ключових слів групи. Google оцінює релевантність оголошення як «нижче середнього», тож ви платите більше за гіршу позицію.",
  "W 2–3 nagłówkach użyj głównych słów kluczowych grupy w całości (słowo kluczowe + miasto + korzyść).": "У 2–3 заголовках використайте головні ключові слова групи повністю (ключове слово + місто + перевага).",
  "Co najmniej 8 różnych nagłówków: Google ma z czego składać kombinacje i uczy się, które działają.": "Щонайменше 8 різних заголовків: Google має з чого складати комбінації і вчиться, які з них працюють.",
  "Powtórzony nagłówek albo za mało nagłówków: Google ma mniej kombinacji do testowania, a siła reklamy spada.":
    "Повторений заголовок або замало заголовків: у Google менше комбінацій для тестування, а сила оголошення падає.",
  "Usuń powtórzenia i dodaj nagłówki o różnych korzyściach (cena, czas dojazdu, gwarancja, opinie).": "Видаліть повтори й додайте заголовки з різними перевагами (ціна, час приїзду, гарантія, відгуки).",
  "Przypięte jest najwyżej to, co musi być na stałe (np. nazwa firmy), reszta jest do testowania.": "Закріплено щонайбільше те, що має бути завжди (напр. назва компанії), решта — для тестування.",
  "Wszystkie (albo prawie wszystkie) nagłówki są przypięte: reklama zawsze wygląda tak samo, a Google nie może jej dopasować do zapytania.":
    "Усі (або майже всі) заголовки закріплено: оголошення завжди виглядає однаково, і Google не може підлаштувати його під запит.",
  "Odepnij nagłówki. Przypnij najwyżej jeden lub dwa, jeśli coś musi być zawsze na pozycji 1.": "Відкріпіть заголовки. Закріпіть щонайбільше один або два, якщо щось має завжди бути на позиції 1.",
  "linków do podstron (zalecane 4)": "посилань на сайт (рекомендовано 4)",
  "objaśnień": "уточнень",
  "połączenia (telefon to główny kontakt klienta)": "дзвінка (телефон — головний спосіб зв'язку з клієнтом)",
  "rozszerzenia informacji": "додаткової інформації",
  "Reklama z zasobami zajmuje więcej miejsca, ma wyższy ranking i daje przycisk „Zadzwoń”.": "Оголошення з ресурсами займає більше місця, має вищий рейтинг і дає кнопку «Зателефонувати».",
  "Brakuje zasobów: {list}. Zasoby podnoszą ranking reklamy i CTR bez dopłaty.": "Бракує ресурсів: {list}. Ресурси підвищують рейтинг оголошення та CTR без доплати.",
  "Dodaj co najmniej 4 linki do podstron, 2–4 objaśnienia i numer telefonu.": "Додайте щонайменше 4 посилання на сайт, 2–4 уточнення і номер телефону.",
  "Reklama wyświetla się ludziom, którzy są w obszarze, gdzie firma pracuje.": "Оголошення показується людям, які перебувають у зоні, де працює компанія.",
  "„Obecność lub zainteresowanie” pokazuje reklamę także osobom z innych miast, które tylko interesują się tą lokalizacją. Lokalna usługa płaci za kliknięcia ludzi, do których nie dojedzie.":
    "«Присутність або інтерес» показує оголошення також людям з інших міст, які лише цікавляться цією локацією. Локальна послуга платить за кліки людей, до яких не доїде.",
  "Wybrany obszar nie pokrywa się z obszarem działania z briefu.": "Вибрана зона не збігається із зоною роботи з брифу.",
  "W „Opcjach lokalizacji” wybierz „Obecność”, a lokalizację ustaw na miasto klienta (ewentualnie z promieniem).":
    "У «Параметрах місцезнаходження» виберіть «Присутність», а локацію встановіть на місто клієнта (за потреби з радіусом).",
  "Włączona sieć reklamowa w kampanii w wyszukiwarce: część budżetu idzie na banery na stronach partnerów, gdzie nikt nie szuka tej usługi.":
    "У пошуковій кампанії ввімкнено контекстно-медійну мережу: частина бюджету йде на банери на сайтах партнерів, де ніхто не шукає цієї послуги.",
  "W ustawieniach kampanii odznacz „Sieć reklamowa Google”.": "У налаштуваннях кампанії зніміть позначку «Контекстно-медійна мережа Google».",
  "Budżet idzie na wyszukiwania (partnerzy wyszukiwania to dodatkowy, tańszy ruch).": "Бюджет іде на пошук (пошукові партнери — це додатковий, дешевший трафік).",
  "Budżet idzie tylko na wyszukiwania w Google.": "Бюджет іде лише на пошук у Google.",
  "Budżet {daily} zł dziennie, zgodnie z briefem, wystarcza na kilkanaście kliknięć przy stawce ok. {cpc} zł.":
    "Бюджет {daily} zł на день, відповідно до брифу, вистачає на кільканадцять кліків за ставки бл. {cpc} zł.",
  "Budżet to {daily} zł dziennie, a klient przeznaczył {want} zł.": "Бюджет — {daily} zł на день, а клієнт виділив {want} zł.",
  "Przy kliknięciu za ok. {cpc} zł budżet starcza na kilka kliknięć: reklama znika po kilku godzinach, a Google nie zbierze danych.":
    "Коли клік коштує бл. {cpc} zł, бюджету вистачає на кілька кліків: оголошення зникає за кілька годин, а Google не збере даних.",
  "Ustaw budżet z briefu. Zasada: budżet dzienny co najmniej 10 × koszt kliknięcia.": "Установіть бюджет із брифу. Правило: денний бюджет — щонайменше 10 × вартість кліку.",
  "Każda reklama prowadzi na podstronę usługi, a kliknięcia są oznaczone (automatyczne tagowanie / UTM).":
    "Кожне оголошення веде на підсторінку послуги, а кліки позначені (автоматичне позначення тегами / UTM).",
  "Część reklam prowadzi na stronę, która nie odpowiada na zapytanie (strona główna, kariera, blog albo zła domena). Spada jakość strony docelowej i konwersja.":
    "Частина оголошень веде на сторінку, яка не відповідає на запит (головна, кар'єра, блог або хибний домен). Падають якість цільової сторінки та конверсія.",
  "Automatyczne tagowanie jest wyłączone i nie ma parametrów UTM: Google Analytics nie przypisze wizyt do kampanii.":
    "Автоматичне позначення тегами вимкнено і немає параметрів UTM: Google Analytics не припише відвідування кампанії.",
  "Końcowy URL = podstrona usługi z grupy reklam. Włącz automatyczne tagowanie albo dodaj sufiks z utm_source, utm_medium i utm_campaign.":
    "Кінцева URL-адреса = підсторінка послуги з групи оголошень. Увімкніть автоматичне позначення тегами або додайте суфікс з utm_source, utm_medium і utm_campaign.",

  // ── Weryfikacja reklam (policy.ts) ──
  "Gwarancja efektu": "Гарантія результату",
  "W czasie zaostrzonej weryfikacji każde „gwarantujemy” i „gwarantowany” jest odrzucane: reklamodawca nie może obiecać wyniku, którego nie kontroluje. Opisz, co klient dostaje (np. „zwrot do 30 dni”), zamiast obiecywać efekt.":
    "Під час посиленої перевірки кожне «gwarantujemy» і «gwarantowany» відхиляється: рекламодавець не може обіцяти результат, якого не контролює. Опишіть, що отримує клієнт (напр. «повернення до 30 днів»), замість того щоб обіцяти ефект.",
  "Obietnica „100%”": "Обіцянка «100%»",
  "„100% skuteczności”, „100% zadowolenia” to obietnica bez pokrycia, więc przy zaostrzonej weryfikacji reklama jest odrzucana. Skład materiału („100% bawełny”) jest w porządku.":
    "«100% ефективності», «100% задоволення» — це обіцянка без підстав, тож під час посиленої перевірки оголошення відхиляється. Склад матеріалу («100% бавовни») — у порядку.",
  "Stopień najwyższy bez dowodu": "Найвищий ступінь без доказу",
  "„Najlepszy w Polsce”, „najtańszy”, „nr 1” wymagają źródła (ranking, badanie, przypis). Bez niego przy zaostrzonej weryfikacji reklama jest odrzucana jako wprowadzająca w błąd. Napisz konkret: cenę, czas dostawy, liczbę opinii.":
    "«Найкращий у Польщі», «найдешевший», «№ 1» потребують джерела (рейтинг, дослідження, примітка). Без нього під час посиленої перевірки оголошення відхиляється як оманливе. Напишіть конкретику: ціну, час доставки, кількість відгуків.",
  "„Za darmo”, choć oferta nie jest darmowa": "«Безкоштовно», хоча пропозиція не безкоштовна",
  "Klient niczego nie rozdaje, a reklama obiecuje „darmowe” albo „gratis”. Przy zaostrzonej weryfikacji to odrzucenie za wprowadzanie w błąd. Pisz tylko o tym, co jest w ofercie z briefu.":
    "Клієнт нічого не роздає, а оголошення обіцяє «безкоштовно» або «gratis». Під час посиленої перевірки це відхилення за введення в оману. Пишіть лише про те, що є в пропозиції з брифу.",
  "Obietnice zdrowotne lub nierealne efekty": "Обіцянки щодо здоров'я або нереальні результати",
  "Reklama nie może obiecywać efektów zdrowotnych ani „gwarantowanych” rezultatów. Platformy odrzucają takie teksty automatycznie.":
    "Оголошення не може обіцяти ефекти для здоров'я чи «гарантовані» результати. Платформи відхиляють такі тексти автоматично.",
  "Sugerowanie cech osobistych": "Натяки на особисті характеристики",
  "Nie wolno pisać tak, jakby reklama wiedziała coś o zdrowiu, finansach czy sytuacji życiowej odbiorcy („Masz depresję?”). Zamiast tego mów o produkcie.":
    "Не можна писати так, ніби оголошення знає щось про здоров'я, фінанси чи життєву ситуацію глядача («Masz depresję?» — «У вас депресія?»). Натомість говоріть про продукт.",
  "Zdjęcia „przed i po”": "Фото «до і після»",
  "Zestawienia „przed i po” przy wyglądzie lub zdrowiu są zakazane: sugerują nierealne efekty.": "Порівняння «до і після» щодо зовнішності чи здоров'я заборонені: вони натякають на нереальні результати.",
  "Niezadeklarowana kategoria reklam specjalnych": "Не вказано спеціальну категорію оголошень",
  "Reklamy ofert pracy, kredytów i mieszkań muszą być oznaczone jako kategoria specjalna. Bez tego zostaną odrzucone.":
    "Оголошення про вакансії, кредити й житло мають бути позначені як спеціальна категорія. Без цього їх буде відхилено.",
  "Niedziałająca strona docelowa": "Цільова сторінка не працює",
  "Adres prowadzi do {host}, a strona klienta to {domain}. Literówka w domenie = odrzucenie albo płacenie za kliknięcia w błąd 404.":
    "Адреса веде на {host}, а сайт клієнта — {domain}. Одруківка в домені = відхилення або оплата кліків, що ведуть на помилку 404.",
  "Nadmiar wielkich liter": "Забагато великих літер",
  "Tekst pisany WIELKIMI LITERAMI wygląda jak spam i może zostać ograniczony.": "Текст, написаний ВЕЛИКИМИ ЛІТЕРАМИ, виглядає як спам, і його покази можуть обмежити.",
  "Nadmiar wykrzykników": "Забагато знаків оклику",
  "„!!!” obniża ocenę jakości reklamy i wygląda jak spam.": "«!!!» знижує оцінку якості оголошення і виглядає як спам.",

  // ── Rundy optymalizacji (rounds.ts) ──
  "Decyzja działa od następnego dnia.": "Рішення діє з наступного дня.",
  "Kampania już się skończyła.": "Кампанія вже завершилася.",
  "Nie ma takiego elementu kampanii.": "Такого елемента кампанії немає.",
  "Budżet musi mieć od 5 do 10 000 zł.": "Бюджет має становити від 5 до 10 000 zł.",
  "Stawka musi mieć od 0,10 do 1000 zł.": "Ставка має становити від 0,10 до 1000 zł.",
  "Zysk po marży: {student} zł. Bez żadnych decyzji byłoby {passive} zł, z decyzjami wzorcowymi {oracle} zł.":
    "Прибуток після маржі: {student} zł. Без жодних рішень було б {passive} zł, зі зразковими рішеннями — {oracle} zł.",
  "W „Wyszukiwanych hasłach” wykluczaj zapytania, które kosztują i nie dają konwersji (praca, porady, „jak samemu”), a te z konwersjami dodawaj jako słowa w dopasowaniu ścisłym.":
    "У «Пошукових запитах» виключайте запити, які коштують грошей і не дають конверсій (робота, поради, «jak samemu»), а ті, що дають конверсії, додавайте як ключові слова з точною відповідністю.",
  "Szukaj zestawów, które wydają budżet bez wyników, i reklam, którym spada CTR przy rosnącej częstotliwości.":
    "Шукайте набори, які витрачають бюджет без результатів, і оголошення, у яких падає CTR при зростанні частоти.",
  "Zmiany budżetu nie wywróciły nauki algorytmu.": "Зміни бюджету не зірвали навчання алгоритму.",
  "{jumps} razy budżet zmienił się o ponad 50% naraz. Każda duża zmiana restartuje fazę nauki.":
    "Різких змін бюджету (понад 50% за раз): {jumps}. Кожна велика зміна перезапускає етап навчання.",
  "Zwiększaj budżet najwyżej o 20% na raz, co kilka dni.": "Збільшуйте бюджет щонайбільше на 20% за раз, раз на кілька днів.",
  "Decyzje były przemyślane, nie kilka zmian naraz w jednym zestawie.": "Рішення були виважені, без кількох змін одночасно в одному наборі.",
  "Decyzje były przemyślane, nie kilka zmian naraz w jednej grupie reklam.": "Рішення були виважені, без кількох змін одночасно в одній групі оголошень.",
  "W jednym zestawie było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało.": "В одному наборі було кілька змін за один день: потім важко оцінити, що спрацювало.",
  "W jednej grupie reklam było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało.": "В одній групі оголошень було кілька змін за один день: потім важко оцінити, що спрацювало.",
  "Jedna zmiana budżetu albo stawki na zestaw na rundę, potem obserwacja.": "Одна зміна бюджету або ставки на набір за раунд, потім спостереження.",
  "Jedna zmiana budżetu albo stawki na grupę reklam na rundę, potem obserwacja.": "Одна зміна бюджету або ставки на групу оголошень за раунд, потім спостереження.",
  // ── Ocena i weryfikacja: tylko Reddit ──
  "Format kreacji pasuje do kanału i wątków Reddita.": "Формат креативу пасує до стрічки й обговорень Reddit.",
  "Pionowy film 9:16 w kanale Reddita jest przycinany, a w wątku wygląda jak wąski pasek: widać, że to reklama przeniesiona z TikToka.": "Вертикальне відео 9:16 у стрічці Reddit обрізається, а в обговоренні виглядає як вузька смужка: видно, що це реклама, перенесена з TikTok.",
  "Użyj kwadratu (1:1) albo 4:5; pion zostaw na TikToka.": "Використайте квадрат (1:1) або 4:5; вертикальний формат залиште для TikTok.",
  "Reklama trafia do społeczności, w których ludzie rozmawiają o tym, co sprzedaje klient. Na Reddicie to najważniejsza decyzja w targetowaniu.": "Реклама потрапляє до спільнот, де люди говорять про те, що продає клієнт. На Reddit це найважливіше рішення в таргетингу.",
  "Część budżetu idzie do społeczności niezwiązanych z produktem ({list}): ogromny zasięg, ale nikt tam nie szuka tego produktu, a post wygląda jak intruz.": "Частина бюджету йде до спільнот, не пов'язаних із товаром ({list}): величезне охоплення, але ніхто там не шукає цей товар, а пост виглядає як чужак.",
  "Grupa reklam nie ma wybranych społeczności, więc Reddit pokazuje reklamę szeroko, obok rozmów o czymś innym.": "У групі оголошень не вибрано спільнот, тож Reddit показує рекламу широко, поруч з обговореннями чогось іншого.",
  "W „Communities” wybierz subreddity, w których są klienci (np. {wanted}) i usuń ogólne, memowe.": "У «Communities» виберіть сабреддити, де є клієнти (напр. {wanted}), і видаліть загальні та мемні.",
  "Posty brzmią jak człowiek z firmy: konkret, pierwsza osoba, zaproszenie do pytań. Redditorzy to nagradzają.": "Пости звучать як людина з компанії: конкретика, перша особа, запрошення до запитань. Користувачі Reddit це цінують.",
  "WIELKIE LITERY": "ВЕЛИКІ ЛІТЕРИ",
  "Język jak z ulotki ({list}): na Reddicie taki post zbiera minusy i drwiny w komentarzach, a algorytm pokazuje go drożej.": "Мова як із листівки ({list}): на Reddit такий пост збирає мінуси й глузування в коментарях, а алгоритм показує його дорожче.",
  "Tekst jest poprawny, ale bezosobowy. Na Reddicie lepiej działa głos człowieka z firmy: kim jesteście, co zrobiliście, zaproszenie do pytań.": "Текст коректний, але безособовий. На Reddit краще працює голос людини з компанії: хто ви, що зробили, запрошення до запитань.",
  "Napisz nagłówek jak post użytkownika: konkret (co, dla kogo, cena), pierwsza osoba („zrobiliśmy”, „pytajcie”), bez wykrzykników i haseł sprzedażowych.": "Напишіть заголовок як пост користувача: конкретика (що, для кого, ціна), перша особа («zrobiliśmy» — «ми зробили», «pytajcie» — «запитуйте»), без знаків оклику й продажних гасел.",
  "Komentarze są włączone pod nachalną reklamą: pierwsze, co zobaczą ludzie, to drwiny z posta. To obniża klikalność i zaufanie do marki.": "Коментарі ввімкнено під нав'язливою рекламою: перше, що побачать люди, — глузування з поста. Це знижує клікабельність і довіру до бренду.",
  "Najpierw popraw ton posta; komentarze włączaj tylko tam, gdzie marka odpowiada na pytania.": "Спершу виправте тон поста; коментарі вмикайте лише там, де бренд відповідає на запитання.",
  "Komentarze włączone, a klient odpowiada na pytania: rozmowa pod postem działa jak opinie i buduje zaufanie.": "Коментарі ввімкнено, а клієнт відповідає на запитання: розмова під постом працює як відгуки й будує довіру.",
  "Klient obiecał odpowiadać w komentarzach, a reklamy mają je wyłączone. Na Reddicie post bez komentarzy wygląda podejrzanie i traci najlepszy dowód społeczny.": "Клієнт пообіцяв відповідати в коментарях, а в оголошеннях їх вимкнено. На Reddit пост без коментарів виглядає підозріло й втрачає найкращий соціальний доказ.",
  "Klient nie ma kto odpowiadać, więc komentarze są wyłączone: pytania bez odpowiedzi szkodzą bardziej niż ich brak.": "У клієнта немає кому відповідати, тож коментарі вимкнено: запитання без відповіді шкодять більше, ніж їхня відсутність.",
  "Komentarze są włączone, ale nikt w firmie nie będzie na nie odpowiadał. Pytania bez odpowiedzi i krytyka bez reakcji szkodzą marce.": "Коментарі ввімкнено, але ніхто в компанії не відповідатиме на них. Запитання без відповіді й критика без реакції шкодять бренду.",
  "Sugerowanie poparcia Reddita": "Натяк на підтримку Reddit",
  "Reklama nie może sugerować, że poleca ją Reddit albo moderatorzy społeczności. Marka Reddit i nazwy subredditów to nie Twoja rekomendacja.": "Реклама не може натякати, що її рекомендує Reddit або модератори спільноти. Бренд Reddit і назви сабреддитів — не ваша рекомендація.",
  "Prośba o upvote’y": "Прохання про апвоути",
  "Proszenie o głosy (upvote) i karmę to manipulowanie głosowaniem: Reddit odrzuca takie reklamy. Zaproś do pytań w komentarzach, nie do klikania strzałki.": "Прохання про голоси (upvote) і карму — це маніпулювання голосуванням: Reddit відхиляє такі оголошення. Запросіть до запитань у коментарях, а не до натискання стрілки.",
  "Reklama udaje zwykły post": "Реклама вдає звичайний пост",
  "Reklama musi być rozpoznawalna jako reklama (ma etykietę „Promoted”). Tekst „nie jestem z firmy”, „to nie reklama” wprowadza w błąd i zostanie odrzucony.": "Реклама має бути впізнаваною як реклама (вона має позначку «Promoted»). Текст «nie jestem z firmy» (я не з компанії), «to nie reklama» (це не реклама) вводить в оману й буде відхилений.",
  "Kampania ma reklamę tylko dla jednej usługi, a klient oferuje więcej: na pozostałe usługi nikt nie zobaczy dopasowanej reklamy.": "Кампанія має оголошення лише для однієї послуги, а клієнт пропонує більше: на інші послуги ніхто не побачить відповідного оголошення.",
  "Za mało różnych nagłówków: pełne punkty od 8 w każdej reklamie. Google ma mniej kombinacji do testowania, a siła reklamy spada.": "Замало різних заголовків: повні бали від 8 у кожному оголошенні. Google має менше комбінацій для тестування, а якість оголошення падає.",
  "Przy usłudze, w której klient dzwoni albo wysyła formularz, właściwy cel to „Potencjalni klienci”: to zapytania, a nie sprzedaż w sklepie.": "Для послуги, де клієнт телефонує або надсилає форму, правильна мета — «Потенційні клієнти»: це запити, а не продажі в магазині.",
  "To Spark Ads z konta marki, a klient ma autoryzację posta twórcy. Film twórcy ma jej obserwujących, polubienia i wiarygodność, której konto marki nie da.": "Це Spark Ads з акаунта бренду, а клієнт має авторизацію поста авторки. Відео авторки має її підписників, вподобання й довіру, яких акаунт бренду не дасть.",
  "W reklamie Spark wybierz konto twórcy ({account}) i jego post.": "У рекламі Spark виберіть акаунт автора ({account}) і його пост.",

  // Realizm TikToka i Reddita (12.2026)
  "Dodaj więcej trafnych społeczności (albo zainteresowanie), poszerz lokalizację albo włącz „Automated targeting”.": "Додайте більше релевантних спільнот (або інтерес), розширте локацію або ввімкніть «Automated targeting».",
  "Ręcznie wybrana TikTok Ad Network (dawniej Pangle, sieć aplikacji partnerskich) daje tanie wyświetlenia, ale dużo przypadkowych kliknięć w grach i aplikacjach. Przy sprzedaży w sklepie to przepalony budżet, a przy kierowaniu na UE ta sieć i tak nie działa.": "Вручну вибрана TikTok Ad Network (раніше Pangle, мережа партнерських застосунків) дає дешеві покази, але багато випадкових кліків в іграх і застосунках. Для продажів у магазині це спалений бюджет, а при націлюванні на ЄС ця мережа й так не працює.",
  "W reklamach zaznacz „Allow comments on Reddit post” i odpowiadajcie na pytania.": "У рекламі позначте «Allow comments on Reddit post» і відповідайте на запитання.",
  "Odznacz „Allow comments on Reddit post” albo ustal, kto odpowiada.": "Зніміть позначку «Allow comments on Reddit post» або домовтеся, хто відповідає.",
  "Komentarze pod reklamą (Allow comments on Reddit post)": "Коментарі під рекламою (Allow comments on Reddit post)",
};

export const RU: Record<string, string> = {
  "utm_source={source} wskazuje inną platformę: w Google Analytics ta kampania zostanie policzona jako inny kanał.": "utm_source={source} указывает на другую платформу: в Google Analytics эта кампания будет засчитана как другой канал.",
  "Wpisz utm_source={source}.": "Введи utm_source={source}.",
  "Społeczność jest trafna, ale tylko jedna: te same osoby szybko zobaczą post wiele razy i przestaną klikać.": "Сообщество подходит, но только одно: те же люди быстро увидят пост много раз и перестанут кликать.",
  "Dodaj jeszcze 2–3 trafne społeczności (np. {wanted}).": "Добавь ещё 2–3 подходящих сообщества (например, {wanted}).",
  "Nie było żadnej decyzji, więc nie ma czego ocenić.": "Не было ни одного решения, поэтому оценивать нечего.",
  "Te punkty rosną razem z zyskiem: na razie masz {pct}% możliwej poprawy.": "Эти баллы растут вместе с прибылью: пока у тебя {pct}% возможного улучшения.",
  "Stawka za kliknięcie na poziomie rynku": "Ставка за клик на уровне рынка",
  "Maksymalna stawka {cpc} zł przy typowej ok. {typical} zł za kliknięcie: reklama prawie nie wchodzi do aukcji.": "Максимальная ставка {cpc} zł при типичной около {typical} zł за клик: реклама почти не попадает в аукцион.",
  "Podnieś limit stawki w pobliże typowej ceny kliknięcia albo go usuń.": "Подними лимит ставки ближе к типичной цене клика или убери его.",
  "Reklama prowadzi na stronę klienta": "Реклама ведёт на сайт клиента",
  "Reklama ma prawdziwy tekst": "В рекламе есть настоящий текст",
  "Godziny emisji nie odcinają klientów": "Часы показа не отсекают клиентов",
  "Koszt docelowy możliwy do osiągnięcia": "Целевая стоимость достижима",
  "Język odbiorców": "Язык аудитории",
  "Adres docelowy nie prowadzi na stronę klienta ({domain}): płacisz za kliknięcia, które trafiają w inne miejsce.": "Целевой адрес не ведёт на сайт клиента ({domain}): ты платишь за клики, которые попадают в другое место.",
  "Wpisz adres w domenie {domain}.": "Введи адрес в домене {domain}.",
  "Tekst reklamy nic nie mówi o ofercie: odbiorca nie wie, co kupuje i dlaczego ma kliknąć.": "Текст рекламы ничего не говорит о предложении: человек не знает, что покупает и зачем нажимать.",
  "Napisz, co sprzedaje klient, dla kogo i co odbiorca z tego ma.": "Напиши, что продаёт клиент, для кого и какая от этого польза.",
  "Harmonogram obejmuje tylko ok. {pct}% ruchu w tygodniu: przez resztę czasu klient nie zobaczy reklamy, a budżet nie zostanie wydany albo wyda się drożej.": "Расписание охватывает только около {pct}% трафика за неделю: остальное время клиент не увидит рекламу, а бюджет не потратится или потратится дороже.",
  "Zostaw cały dzień albo wyłącz tylko te godziny, w których naprawdę nie ma klientów.": "Оставь весь день или отключи только те часы, когда клиентов действительно нет.",
  "Docelowy koszt {amount} zł jest dużo niższy niż to, ile realnie kosztuje wynik (ok. {cpa} zł): system przegrywa aukcje i prawie nie wydaje budżetu.": "Целевая стоимость {amount} zł намного ниже реальной стоимости результата (около {cpa} zł): система проигрывает аукционы и почти не тратит бюджет.",
  "Usuń kwotę albo ustaw ją blisko kosztu z briefu, a obniżaj dopiero po zebraniu wyników.": "Убери сумму или поставь её близко к стоимости из брифа, а снижай только после первых результатов.",
  "Wybrany język pomija osoby, które korzystają z polskiego interfejsu, czyli prawie wszystkich klientów.": "Выбранный язык пропускает людей с польским интерфейсом, то есть почти всех клиентов.",
  "Dodaj język polski.": "Добавь польский язык.",
  "Społeczności (subreddity) pasują do klienta": "Сообщества (сабреддиты) подходят клиенту",
  "Ton posta pasuje do Reddita": "Тон поста подходит для Reddit",
  // ── Etykiety pozycji oceny ──
  "Cel kampanii pasuje do celu biznesowego": "Цель кампании соответствует бизнес-цели",
  "Cel optymalizacji w grupach reklam": "Цель оптимизации в группах объявлений",
  "Cel skuteczności w zestawach reklam": "Цель эффективности в группах объявлений",
  "Piksel i zdarzenie konwersji": "Пиксель и событие конверсии",
  "Parametry UTM w adresie": "Параметры UTM в адресе",
  "Kategoria reklam specjalnych": "Особая категория объявлений",
  "Budżet zgodny z briefem i z fazą nauki": "Бюджет соответствует брифу и этапу обучения",
  "Daty emisji z briefu": "Даты показа из брифа",
  "Lokalizacja: tam, gdzie są klienci": "Местоположение: там, где есть клиенты",
  "Wiek i płeć": "Возраст и пол",
  "Grupa nie jest zawężona na siłę": "Аудитория не сужена без нужды",
  "Kreacje pasują do umiejscowień": "Креативы подходят к местам размещения",
  "Dobór kreacji": "Выбор креативов",
  "Tekst i przycisk przechodzą weryfikację": "Текст и кнопка проходят проверку",
  "Hook w pierwszych 2 sekundach": "Крючок в первые 2 секунды",
  "Spark Ads z postem twórcy": "Spark Ads с постом автора",
  "Umiejscowienia przy sprzedaży": "Места размещения для продаж",
  "Godziny emisji (dayparting)": "Часы показа (dayparting)",
  "Stawki pod konwersje i właściwe cele konwersji": "Ставки на конверсии и правильные цели конверсий",
  "Typy dopasowania i wykluczające słowa kluczowe": "Типы соответствия и минус-слова",
  "Grupy reklam według usług (tematyczne)": "Группы объявлений по услугам (тематические)",
  "Słowa kluczowe w nagłówkach": "Ключевые слова в заголовках",
  "Różne nagłówki, bez powtórzeń": "Разные заголовки, без повторов",
  "Przypinanie z umiarem": "Закрепление в меру",
  "Zasoby: linki do podstron, objaśnienia, połączenie": "Ресурсы: дополнительные ссылки, уточнения, звонок",
  "Lokalizacja: obecność w obszarze działania": "Местоположение: присутствие в зоне обслуживания",
  "Sieci: tylko wyszukiwarka": "Сети: только поиск",
  "Budżet dzienny a stawka": "Дневной бюджет и ставка",
  "Strona docelowa i śledzenie (automatyczne tagowanie lub UTM)": "Целевая страница и отслеживание (автопометка или UTM)",
  "Kampania się wyświetla": "Кампания показывается",
  "Jakość całej kampanii po poprawkach": "Качество всей кампании после исправлений",
  "Zysk z kampanii po decyzjach": "Прибыль кампании после решений",
  "Budżet zmieniany stopniowo": "Бюджет меняется постепенно",
  "Bez nerwowego klikania": "Без нервных изменений",

  // ── Ocena: cel, optymalizacja, śledzenie ──
  "{a} albo {b}": "{a} или {b}",
  "pod to, co klient mierzy": "на то, что измеряет клиент",
  "„{chosen}” to instrukcja dla systemu zgodna z tym, czego chce klient.": "«{chosen}» — это инструкция для системы, которая соответствует тому, чего хочет клиент.",
  "Wybrany cel „{chosen}” każe systemowi szukać innych ludzi niż ci, na których zarabia klient. System przyprowadza dokładnie to, o co go poprosisz.":
    "Выбранная цель «{chosen}» заставляет систему искать других людей, а не тех, на которых зарабатывает клиент. Система приводит ровно то, о чём вы её просите.",
  "Wybierz cel: {wanted}.": "Выберите цель: {wanted}.",
  "{sets} optymalizują pod wynik, który ma dla klienta wartość.": "{sets} оптимизируются под результат, ценный для клиента.",
  "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: znajdzie ludzi, którzy klikają albo oglądają, a nie kupują.":
    "«{label}» заставляет систему искать другой результат, а не тот, что ценен для клиента: она найдёт людей, которые кликают или смотрят, а не покупают.",
  "„{label}” każe systemowi szukać innego wyniku niż ten, który ma dla klienta wartość: wyniki będą tańsze, ale nie przełożą się na to, czego chce klient.":
    "«{label}» заставляет систему искать другой результат, а не тот, что ценен для клиента: результаты будут дешевле, но не дадут того, чего хочет клиент.",
  "Ustaw cel optymalizacji: {wanted}.": "Установите цель оптимизации: {wanted}.",
  "Ustaw cel skuteczności: {wanted}.": "Установите цель эффективности: {wanted}.",
  "Piksel mierzy zakupy, więc system wie, kogo szukać, a Ty widzisz prawdziwy koszt zakupu.": "Пиксель измеряет покупки, поэтому система знает, кого искать, а вы видите реальную стоимость покупки.",
  "Bez piksela (albo z innym zdarzeniem) system optymalizuje „na ślepo”, a kolumna „Wyniki” nie pokaże sprzedaży.":
    "Без пикселя (или с другим событием) система оптимизирует «вслепую», а столбец «Результаты» не покажет продаж.",
  "Wybierz {pixel} i zdarzenie „{purchase}”.": "Выберите {pixel} и событие «{purchase}».",
  "W Google Analytics ruch z kampanii będzie podpisany.": "В Google Analytics трафик из кампании будет подписан.",
  "Bez utm_source, utm_medium i utm_campaign ruch z reklam zleje się z innym w analityce.": "Без utm_source, utm_medium и utm_campaign трафик с объявлений смешается в аналитике с другим.",
  "W „Parametrach adresu URL” dodaj utm_source, utm_medium i utm_campaign.": "В «Параметрах URL» добавьте utm_source, utm_medium и utm_campaign.",

  // ── Ocena: kategoria specjalna, budżet, daty ──
  "Ta oferta należy do kategorii specjalnej. Bez jej zaznaczenia reklamy zostaną odrzucone.": "Это предложение относится к особой категории. Если её не отметить, объявления будут отклонены.",
  "Zaznacz właściwą kategorię reklam specjalnych.": "Отметьте подходящую особую категорию объявлений.",
  "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci oraz zawęża promień.":
    "Отмеченная особая категория без нужды блокирует таргетинг по возрасту и полу и сужает радиус.",
  "Zaznaczona kategoria specjalna niepotrzebnie blokuje targetowanie wieku i płci.": "Отмеченная особая категория без нужды блокирует таргетинг по возрасту и полу.",
  "Odznacz kategorię, która nie dotyczy oferty.": "Снимите отметку с категории, которая не относится к предложению.",
  "Kategoria zaznaczona, reklamy przejdą weryfikację.": "Категория отмечена, объявления пройдут проверку.",
  "Oferta nie wymaga kategorii specjalnej i słusznie jej nie zaznaczono.": "Предложению не нужна особая категория, и её правильно не отметили.",
  "Budżet na całą akcję: ok. {total} zł, tak jak w briefie.": "Бюджет на всю акцию: ок. {total} zł, как в брифе.",
  "W okresie akcji kampania wyda ok. {total} zł, a klient przeznaczył {amount} zł na całość.": "За период акции кампания потратит ок. {total} zł, а клиент выделил {amount} zł на всё.",
  "Budżet ok. {have} zł dziennie, tak jak w briefie.": "Бюджет ок. {have} zł в день, как в брифе.",
  "Budżet to ok. {have} zł dziennie, a klient przeznaczył ok. {want} zł.": "Бюджет — ок. {have} zł в день, а клиент выделил ок. {want} zł.",
  "Budżet nie jest rozdrobniony.": "Бюджет не раздроблен.",
  "{n} zestaw reklam dzieli": "{n} группа объявлений делит",
  "{n} zestawy reklam dzielą": "{n} группы объявлений делят",
  "{n} zestawów reklam dzieli": "{n} групп объявлений делят",
  "{n} grupa reklam dzieli": "{n} группа объявлений делит",
  "{n} grupy reklam dzielą": "{n} группы объявлений делят",
  "{n} grup reklam dzieli": "{n} групп объявлений делят",
  "{head} mały budżet: żaden nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.":
    "{head} небольшой бюджет: ни одна не наберёт ~{events} конверсий за неделю, поэтому все застрянут на этапе обучения.",
  "{head} mały budżet: żadna nie zbierze ~{events} konwersji w tydzień, więc wszystkie utkną w fazie nauki.":
    "{head} небольшой бюджет: ни одна не наберёт ~{events} конверсий за неделю, поэтому все застрянут на этапе обучения.",
  "Trzymaj się budżetu z briefu i połącz zestawy reklam (mniej = szybsze wyjście z fazy nauki).": "Придерживайтесь бюджета из брифа и объедините группы объявлений (меньше = быстрее выход из этапа обучения).",
  "Trzymaj się budżetu z briefu i połącz grupy reklam (mniej = szybsze wyjście z fazy nauki).": "Придерживайтесь бюджета из брифа и объедините группы объявлений (меньше = быстрее выход из этапа обучения).",
  "Kampania startuje i kończy się wtedy, kiedy chce klient.": "Кампания стартует и заканчивается тогда, когда хочет клиент.",
  "Daty emisji wychodzą poza okres z briefu (np. brak daty końca przy akcji, która się kończy).": "Даты показа выходят за период из брифа (напр., нет даты окончания у акции, которая заканчивается).",
  "Ustaw start od {start} i koniec najpóźniej {end}.": "Установите начало с {start} и окончание не позже {end}.",
  "Ustaw start od {start}.": "Установите начало с {start}.",

  // ── Ocena: odbiorcy, umiejscowienia, kreacje, tekst ──
  "Reklama trafia tam, gdzie klient może kupić.": "Объявление попадает туда, где покупатели могут купить.",
  "Część budżetu idzie do ludzi, którzy nie mogą zostać klientami (za szeroko), albo pomijasz dużą część rynku (za wąsko).":
    "Часть бюджета уходит на людей, которые не могут стать клиентами (слишком широко), или вы упускаете большую часть рынка (слишком узко).",
  "Ustaw lokalizację zgodnie z zasięgiem działania firmy z briefu.": "Установите местоположение в соответствии с зоной работы компании из брифа.",
  "Wiek i płeć nie odcinają prawdziwych klientów (a automatyczne kierowanie i tak traktuje je jako sugestie).":
    "Возраст и пол не отсекают настоящих клиентов (а автоматический таргетинг и так воспринимает их как подсказки).",
  "Ustawienia wieku lub płci wycinają klientów z briefu albo obejmują niepełnoletnich.": "Настройки возраста или пола отсекают клиентов из брифа или охватывают несовершеннолетних.",
  "Zostaw szerzej (od 18 lat) albo włącz {auto} i podaj wiek jako sugestię.": "Оставьте шире (от 18 лет) или включите {auto} и укажите возраст как подсказку.",
  "System ma wystarczająco dużo ludzi, wśród których szuka kupujących.": "У системы достаточно людей, среди которых она ищет покупателей.",
  "Bardzo mała grupa: drogie wyświetlenia, szybkie wypalenie reklamy, mało danych dla algorytmu.": "Очень маленькая аудитория: дорогие показы, быстрое выгорание объявления, мало данных для алгоритма.",
  "Usuń zawężające zainteresowania albo poszerz lokalizację.": "Удалите сужающие интересы или расширьте местоположение.",
  "Brak reklam.": "Нет объявлений.",
  "Dodaj reklamę.": "Добавьте объявление.",
  "Format kreacji pasuje do miejsc, w których się wyświetli.": "Формат креатива подходит к местам, где он будет показываться.",
  "Kreacja kwadratowa lub pozioma w {places} wyświetla się z pasami: wygląda jak reklama i gorzej działa.":
    "Квадратный или горизонтальный креатив в {places} показывается с полосами: выглядит как реклама и работает хуже.",
  "Zostaw {auto} albo w pionowych miejscach używaj tylko kreacji 9:16 (podmień kwadrat, a nie tylko dodaj pion).":
    "Оставьте {auto} или в вертикальных местах используйте только креативы 9:16 (замените квадрат, а не просто добавьте вертикальный).",
  "Brak kreacji.": "Нет креативов.",
  "Dodaj kreację z biblioteki.": "Добавьте креатив из библиотеки.",
  "Mocny pierwszy kadr, natywny styl i kilka wariantów: system ma z czego wybierać.": "Сильный первый кадр, нативный стиль и несколько вариантов: системе есть из чего выбирать.",
  "Wybrane kreacje słabo zatrzymują kciuk albo nie pokazują tego, co sprzedajemy.": "Выбранные креативы плохо останавливают скролл или не показывают то, что мы продаём.",
  "Jedna kreacja to brak wyboru dla systemu.": "Один креатив — это отсутствие выбора для системы.",
  "Wybierz kreację z mocnym początkiem i natywnym stylem, dodaj drugi wariant.": "Выберите креатив с сильным началом и нативным стилем, добавьте второй вариант.",
  "Tekst jest czytelny, przycisk pasuje do celu, reklama przejdzie weryfikację.": "Текст понятный, кнопка подходит к цели, объявление пройдёт проверку.",
  "Uwagi z weryfikacji: {list}.": "Замечания проверки: {list}.",
  "Przycisk nie pasuje do celu albo tekst jest za długi.": "Кнопка не подходит к цели или текст слишком длинный.",
  "Popraw tekst (bez obietnic i krzyku), dobierz przycisk do tego, co ma zrobić odbiorca.": "Исправьте текст (без обещаний и крика), подберите кнопку под то, что должен сделать зритель.",

  // ── Ocena: TikTok ──
  "Każda kreacja zaczyna się od czegoś, co zatrzymuje kciuk: pytania, ruchu, twarzy, efektu.": "Каждый креатив начинается с того, что останавливает скролл: вопроса, движения, лица, эффекта.",
  "Część kreacji zaczyna się od logo, planszy albo powolnego ujęcia. Na TikToku decydują 2 pierwsze sekundy: bez hooka widz przewija, a system pokazuje reklamę drożej i rzadziej.":
    "Часть креативов начинается с логотипа, заставки или медленного кадра. В TikTok всё решают первые 2 секунды: без крючка зритель листает дальше, а система показывает объявление дороже и реже.",
  "Wybierz kreacje, które od pierwszej sekundy pokazują problem, efekt albo twarz, i wyłącz reklamy ze „spotem”.":
    "Выберите креативы, которые с первой секунды показывают проблему, результат или лицо, и выключите объявления с «роликом».",
  "Spark Ads wyświetla prawdziwy post z konta: polubienia i komentarze zostają przy filmie, a reklama wygląda jak zwykły TikTok.":
    "Spark Ads показывает настоящий пост из аккаунта: лайки и комментарии остаются под видео, а объявление выглядит как обычный TikTok.",
  "Klient ma autoryzację Spark Ads od twórcy, a kampania używa tylko własnej tożsamości. Reklama wygląda jak reklama i traci społeczny dowód słuszności.":
    "У клиента есть авторизация Spark Ads от автора, а кампания использует только собственный аккаунт. Объявление выглядит как реклама и теряет социальное доказательство.",
  "W reklamie włącz „Użyj konta TikTok do wyświetlania reklam Spark Ads” i wybierz post twórcy.": "В объявлении включите «Использовать аккаунт TikTok для показа Spark Ads» и выберите пост автора.",
  "Budżet idzie głównie do kanału TikToka, gdzie ludzie kupują, a nie do przypadkowych kliknięć w aplikacjach partnerskich.":
    "Бюджет идёт в основном в ленту TikTok, где люди покупают, а не на случайные клики в партнёрских приложениях.",
  "Zostaw tylko TikTok albo automatyczne umiejscowienie, które samo ogranicza słabe miejsca.": "Оставьте только TikTok или автоматическое размещение, которое само ограничивает слабые места.",
  "Wybrane godziny obejmują dużą część ruchu w aplikacji. Najwięcej osób ogląda wieczorem.": "Выбранные часы охватывают значительную часть трафика в приложении. Больше всего людей смотрит вечером.",
  "Wybrane godziny to tylko ok. {pct}% ruchu w aplikacji (najwięcej osób ogląda wieczorem, ale to nie cały ruch). Im węższe godziny, tym drożej wydaje się budżet.":
    "Выбранные часы — это лишь ок. {pct}% трафика в приложении (больше всего людей смотрят вечером, но это не весь трафик). Чем уже часы, тем дороже тратится бюджет.",
  "Ustaw „Cały dzień” albo zostaw co najmniej popołudnie i wieczór.": "Установите «Весь день» или оставьте хотя бы вторую половину дня и вечер.",

  // ── Ocena: kampania wyłączona, napraw konto ──
  "Kampania, wszystkie zestawy albo wszystkie reklamy są wyłączone: nic się nie wyświetli i nic nie sprzeda.":
    "Кампания, все группы или все объявления выключены: ничего не будет показываться и ничего не продастся.",
  "Włącz kampanię oraz co najmniej jeden zestaw (grupę) i reklamę.": "Включите кампанию и хотя бы одну группу объявлений и объявление.",
  "Po poprawkach kampania jest zgodna z dobrymi praktykami.": "После исправлений кампания соответствует лучшим практикам.",
  "Ogólna ocena konfiguracji: {pct}%. {list}.": "Общая оценка настроек: {pct}%. {list}.",

  // ── Ocena: Google Ads ──
  "„{chosen}”: kreator od razu proponuje strategię i ustawienia pod to, na czym zarabia klient.": "«{chosen}»: мастер сразу предлагает стратегию и настройки под то, на чём зарабатывает клиент.",
  "Cel „{chosen}” nie mówi Google, czego chce klient. Kreator podsuwa wtedy inne strategie i ustawienia.": "Цель «{chosen}» не говорит Google, чего хочет клиент. Тогда мастер предлагает другие стратегии и настройки.",
  "Google licytuje pod telefony i formularze, czyli pod to, na czym zarabia klient, i widzi każdą taką konwersję.":
    "Google делает ставки на звонки и формы, то есть на то, на чём зарабатывает клиент, и видит каждую такую конверсию.",
  "„Kliknięcia” albo „udział w wyświetleniach” każą Google szukać tanich kliknięć, a nie klientów.": "«Клики» или «процент полученных показов» заставляют Google искать дешёвые клики, а не клиентов.",
  "Cele konwersji nie obejmują wszystkich sposobów kontaktu ({list}): część klientów jest dla systemu niewidoczna.":
    "Цели конверсий охватывают не все способы связи ({list}): часть клиентов для системы невидима.",
  "„Wyświetlenie strony” to nie wynik biznesowy: zawyża liczbę konwersji i myli strategię.": "«Просмотр страницы» — не бизнес-результат: он завышает число конверсий и сбивает стратегию.",
  "Ustaw „Na czym chcesz się skupić: Konwersje” i cele konwersji: {list}.": "Установите «На чём сосредоточиться: Конверсии» и цели конверсий: {list}.",
  "Reklama łapie ok. {pct}% wartościowych wyszukiwań i nie wyświetla się na zapytania o pracę, darmowe porady ani „zrób to sam”.":
    "Объявление охватывает ок. {pct}% ценных поисковых запросов и не показывается по запросам о работе, бесплатных советах и «сделай сам».",
  "Kampania może się wyświetlić m.in. na {list}: to ludzie, którzy nie zostaną klientami, a każde kliknięcie kosztuje.":
    "Кампания может показываться, в том числе, по запросам {list}: это люди, которые не станут клиентами, а каждый клик стоит денег.",
  "Słowa kluczowe obejmują tylko ok. {pct}% wartościowych wyszukiwań.": "Ключевые слова охватывают лишь ок. {pct}% ценных поисковых запросов.",
  "Używaj dopasowania do wyrażenia i ścisłego dla głównych fraz, a do kampanii dodaj wykluczenia, np. praca, darmo, darmowa, jak samemu, kurs (wykluczenia nie obejmują odmian).":
    "Для главных фраз используйте фразовое и точное соответствие, а в кампанию добавьте минус-слова, напр. praca, darmo, darmowa, jak samemu, kurs (минус-слова не охватывают другие формы слова).",
  "Brak grup reklam ze słowami kluczowymi.": "Нет групп объявлений с ключевыми словами.",
  "Utwórz grupy reklam, po jednej na usługę.": "Создайте группы объявлений, по одной на услугу.",
  "Każda grupa reklam to jedna usługa: nagłówki mogą powtarzać słowa kluczowe, a link prowadzi na właściwą podstronę.":
    "Каждая группа объявлений — это одна услуга: заголовки могут повторять ключевые слова, а ссылка ведёт на нужную подстраницу.",
  "Różne usługi w jednej grupie reklam to jedna reklama dla wszystkich: nagłówki nie pasują do części zapytań, spada trafność i Wynik jakości.":
    "Разные услуги в одной группе объявлений — это одно объявление для всех: заголовки не подходят к части запросов, падают релевантность и Показатель качества.",
  "Podziel słowa kluczowe na grupy reklam według usług (każda z własną reklamą i podstroną).": "Разделите ключевые слова на группы объявлений по услугам (каждая со своим объявлением и подстраницей).",
  "Nagłówki powtarzają to, czego ktoś szuka: wyższa trafność reklamy i Wynik jakości, a Google pogrubia pasujące słowa.":
    "Заголовки повторяют то, что человек ищет: выше релевантность объявления и Показатель качества, а Google выделяет совпадения жирным.",
  "Nagłówki nie zawierają słów kluczowych grupy. Google ocenia trafność reklamy „poniżej średniej”, więc płacisz więcej za gorszą pozycję.":
    "Заголовки не содержат ключевых слов группы. Google оценивает релевантность объявления как «ниже среднего», поэтому вы платите больше за худшую позицию.",
  "W 2–3 nagłówkach użyj głównych słów kluczowych grupy w całości (słowo kluczowe + miasto + korzyść).": "В 2–3 заголовках используйте главные ключевые слова группы целиком (ключевое слово + город + преимущество).",
  "Co najmniej 8 różnych nagłówków: Google ma z czego składać kombinacje i uczy się, które działają.": "Не меньше 8 разных заголовков: Google есть из чего составлять комбинации, и он учится, какие работают.",
  "Powtórzony nagłówek albo za mało nagłówków: Google ma mniej kombinacji do testowania, a siła reklamy spada.":
    "Повторённый заголовок или слишком мало заголовков: у Google меньше комбинаций для тестирования, а эффективность объявления падает.",
  "Usuń powtórzenia i dodaj nagłówki o różnych korzyściach (cena, czas dojazdu, gwarancja, opinie).": "Удалите повторы и добавьте заголовки с разными преимуществами (цена, время приезда, гарантия, отзывы).",
  "Przypięte jest najwyżej to, co musi być na stałe (np. nazwa firmy), reszta jest do testowania.": "Закреплено максимум то, что должно быть всегда (напр. название компании), остальное — для тестирования.",
  "Wszystkie (albo prawie wszystkie) nagłówki są przypięte: reklama zawsze wygląda tak samo, a Google nie może jej dopasować do zapytania.":
    "Все (или почти все) заголовки закреплены: объявление всегда выглядит одинаково, и Google не может подстроить его под запрос.",
  "Odepnij nagłówki. Przypnij najwyżej jeden lub dwa, jeśli coś musi być zawsze na pozycji 1.": "Открепите заголовки. Закрепите максимум один или два, если что-то должно всегда быть на позиции 1.",
  "linków do podstron (zalecane 4)": "дополнительных ссылок (рекомендуется 4)",
  "objaśnień": "уточнений",
  "połączenia (telefon to główny kontakt klienta)": "звонка (телефон — главный способ связи с клиентом)",
  "rozszerzenia informacji": "дополнительной информации",
  "Reklama z zasobami zajmuje więcej miejsca, ma wyższy ranking i daje przycisk „Zadzwoń”.": "Объявление с ресурсами занимает больше места, имеет более высокий рейтинг и даёт кнопку «Позвонить».",
  "Brakuje zasobów: {list}. Zasoby podnoszą ranking reklamy i CTR bez dopłaty.": "Не хватает ресурсов: {list}. Ресурсы повышают рейтинг объявления и CTR без доплаты.",
  "Dodaj co najmniej 4 linki do podstron, 2–4 objaśnienia i numer telefonu.": "Добавьте не меньше 4 дополнительных ссылок, 2–4 уточнения и номер телефона.",
  "Reklama wyświetla się ludziom, którzy są w obszarze, gdzie firma pracuje.": "Объявление показывается людям, которые находятся в зоне, где работает компания.",
  "„Obecność lub zainteresowanie” pokazuje reklamę także osobom z innych miast, które tylko interesują się tą lokalizacją. Lokalna usługa płaci za kliknięcia ludzi, do których nie dojedzie.":
    "«Присутствие или интерес» показывает объявление и людям из других городов, которые лишь интересуются этим местоположением. Локальная услуга платит за клики людей, к которым не доедет.",
  "Wybrany obszar nie pokrywa się z obszarem działania z briefu.": "Выбранная зона не совпадает с зоной работы из брифа.",
  "W „Opcjach lokalizacji” wybierz „Obecność”, a lokalizację ustaw na miasto klienta (ewentualnie z promieniem).":
    "В «Параметрах местоположения» выберите «Присутствие», а местоположение установите на город клиента (при необходимости с радиусом).",
  "Włączona sieć reklamowa w kampanii w wyszukiwarce: część budżetu idzie na banery na stronach partnerów, gdzie nikt nie szuka tej usługi.":
    "В поисковой кампании включена контекстно-медийная сеть: часть бюджета уходит на баннеры на сайтах партнёров, где никто не ищет эту услугу.",
  "W ustawieniach kampanii odznacz „Sieć reklamowa Google”.": "В настройках кампании снимите отметку «Контекстно-медийная сеть Google».",
  "Budżet idzie na wyszukiwania (partnerzy wyszukiwania to dodatkowy, tańszy ruch).": "Бюджет идёт на поиск (поисковые партнёры — это дополнительный, более дешёвый трафик).",
  "Budżet idzie tylko na wyszukiwania w Google.": "Бюджет идёт только на поиск в Google.",
  "Budżet {daily} zł dziennie, zgodnie z briefem, wystarcza na kilkanaście kliknięć przy stawce ok. {cpc} zł.":
    "Бюджета {daily} zł в день, по брифу, хватает на десяток-другой кликов при ставке ок. {cpc} zł.",
  "Budżet to {daily} zł dziennie, a klient przeznaczył {want} zł.": "Бюджет — {daily} zł в день, а клиент выделил {want} zł.",
  "Przy kliknięciu za ok. {cpc} zł budżet starcza na kilka kliknięć: reklama znika po kilku godzinach, a Google nie zbierze danych.":
    "Когда клик стоит ок. {cpc} zł, бюджета хватает на несколько кликов: объявление пропадает через несколько часов, а Google не соберёт данных.",
  "Ustaw budżet z briefu. Zasada: budżet dzienny co najmniej 10 × koszt kliknięcia.": "Установите бюджет из брифа. Правило: дневной бюджет — не меньше 10 × стоимость клика.",
  "Każda reklama prowadzi na podstronę usługi, a kliknięcia są oznaczone (automatyczne tagowanie / UTM).":
    "Каждое объявление ведёт на подстраницу услуги, а клики помечены (автопометка / UTM).",
  "Część reklam prowadzi na stronę, która nie odpowiada na zapytanie (strona główna, kariera, blog albo zła domena). Spada jakość strony docelowej i konwersja.":
    "Часть объявлений ведёт на страницу, которая не отвечает на запрос (главная, карьера, блог или неверный домен). Падают качество целевой страницы и конверсия.",
  "Automatyczne tagowanie jest wyłączone i nie ma parametrów UTM: Google Analytics nie przypisze wizyt do kampanii.":
    "Автопометка выключена и нет параметров UTM: Google Analytics не припишет посещения кампании.",
  "Końcowy URL = podstrona usługi z grupy reklam. Włącz automatyczne tagowanie albo dodaj sufiks z utm_source, utm_medium i utm_campaign.":
    "Конечный URL = подстраница услуги из группы объявлений. Включите автопометку или добавьте суффикс с utm_source, utm_medium и utm_campaign.",

  // ── Weryfikacja reklam (policy.ts) ──
  "Gwarancja efektu": "Гарантия результата",
  "W czasie zaostrzonej weryfikacji każde „gwarantujemy” i „gwarantowany” jest odrzucane: reklamodawca nie może obiecać wyniku, którego nie kontroluje. Opisz, co klient dostaje (np. „zwrot do 30 dni”), zamiast obiecywać efekt.":
    "Во время усиленной проверки каждое «gwarantujemy» и «gwarantowany» отклоняется: рекламодатель не может обещать результат, который не контролирует. Опишите, что получает клиент (напр. «возврат до 30 дней»), вместо того чтобы обещать эффект.",
  "Obietnica „100%”": "Обещание «100%»",
  "„100% skuteczności”, „100% zadowolenia” to obietnica bez pokrycia, więc przy zaostrzonej weryfikacji reklama jest odrzucana. Skład materiału („100% bawełny”) jest w porządku.":
    "«100% эффективности», «100% удовлетворения» — это необоснованное обещание, поэтому при усиленной проверке объявление отклоняется. Состав материала («100% хлопок») — в порядке.",
  "Stopień najwyższy bez dowodu": "Превосходная степень без доказательства",
  "„Najlepszy w Polsce”, „najtańszy”, „nr 1” wymagają źródła (ranking, badanie, przypis). Bez niego przy zaostrzonej weryfikacji reklama jest odrzucana jako wprowadzająca w błąd. Napisz konkret: cenę, czas dostawy, liczbę opinii.":
    "«Лучший в Польше», «самый дешёвый», «№ 1» требуют источника (рейтинг, исследование, сноска). Без него при усиленной проверке объявление отклоняется как вводящее в заблуждение. Напишите конкретику: цену, срок доставки, число отзывов.",
  "„Za darmo”, choć oferta nie jest darmowa": "«Бесплатно», хотя предложение не бесплатное",
  "Klient niczego nie rozdaje, a reklama obiecuje „darmowe” albo „gratis”. Przy zaostrzonej weryfikacji to odrzucenie za wprowadzanie w błąd. Pisz tylko o tym, co jest w ofercie z briefu.":
    "Клиент ничего не раздаёт, а объявление обещает «бесплатно» или «gratis». При усиленной проверке это отклонение за введение в заблуждение. Пишите только о том, что есть в предложении из брифа.",
  "Obietnice zdrowotne lub nierealne efekty": "Обещания о здоровье или нереальные результаты",
  "Reklama nie może obiecywać efektów zdrowotnych ani „gwarantowanych” rezultatów. Platformy odrzucają takie teksty automatycznie.":
    "Объявление не может обещать эффект для здоровья или «гарантированные» результаты. Платформы отклоняют такие тексты автоматически.",
  "Sugerowanie cech osobistych": "Намёки на личные характеристики",
  "Nie wolno pisać tak, jakby reklama wiedziała coś o zdrowiu, finansach czy sytuacji życiowej odbiorcy („Masz depresję?”). Zamiast tego mów o produkcie.":
    "Нельзя писать так, будто объявление знает что-то о здоровье, финансах или жизненной ситуации зрителя («Masz depresję?» — «У вас депрессия?»). Вместо этого говорите о продукте.",
  "Zdjęcia „przed i po”": "Фото «до и после»",
  "Zestawienia „przed i po” przy wyglądzie lub zdrowiu są zakazane: sugerują nierealne efekty.": "Сравнения «до и после», касающиеся внешности или здоровья, запрещены: они намекают на нереальные результаты.",
  "Niezadeklarowana kategoria reklam specjalnych": "Не указана особая категория объявлений",
  "Reklamy ofert pracy, kredytów i mieszkań muszą być oznaczone jako kategoria specjalna. Bez tego zostaną odrzucone.":
    "Объявления о вакансиях, кредитах и жилье должны быть отмечены как особая категория. Без этого они будут отклонены.",
  "Niedziałająca strona docelowa": "Целевая страница не работает",
  "Adres prowadzi do {host}, a strona klienta to {domain}. Literówka w domenie = odrzucenie albo płacenie za kliknięcia w błąd 404.":
    "Адрес ведёт на {host}, а сайт клиента — {domain}. Опечатка в домене = отклонение или оплата кликов, ведущих на ошибку 404.",
  "Nadmiar wielkich liter": "Слишком много заглавных букв",
  "Tekst pisany WIELKIMI LITERAMI wygląda jak spam i może zostać ograniczony.": "Текст, написанный ЗАГЛАВНЫМИ БУКВАМИ, выглядит как спам, и его показы могут ограничить.",
  "Nadmiar wykrzykników": "Слишком много восклицательных знаков",
  "„!!!” obniża ocenę jakości reklamy i wygląda jak spam.": "«!!!» снижает оценку качества объявления и выглядит как спам.",

  // ── Rundy optymalizacji (rounds.ts) ──
  "Decyzja działa od następnego dnia.": "Решение действует со следующего дня.",
  "Kampania już się skończyła.": "Кампания уже закончилась.",
  "Nie ma takiego elementu kampanii.": "Такого элемента кампании нет.",
  "Budżet musi mieć od 5 do 10 000 zł.": "Бюджет должен составлять от 5 до 10 000 zł.",
  "Stawka musi mieć od 0,10 do 1000 zł.": "Ставка должна составлять от 0,10 до 1000 zł.",
  "Zysk po marży: {student} zł. Bez żadnych decyzji byłoby {passive} zł, z decyzjami wzorcowymi {oracle} zł.":
    "Прибыль после маржи: {student} zł. Без каких-либо решений было бы {passive} zł, с эталонными решениями — {oracle} zł.",
  "W „Wyszukiwanych hasłach” wykluczaj zapytania, które kosztują i nie dają konwersji (praca, porady, „jak samemu”), a te z konwersjami dodawaj jako słowa w dopasowaniu ścisłym.":
    "В «Поисковых запросах» исключайте запросы, которые стоят денег и не дают конверсий (работа, советы, «jak samemu»), а те, что дают конверсии, добавляйте как ключевые слова с точным соответствием.",
  "Szukaj zestawów, które wydają budżet bez wyników, i reklam, którym spada CTR przy rosnącej częstotliwości.":
    "Ищите группы объявлений, которые тратят бюджет без результатов, и объявления, у которых падает CTR при растущей частоте.",
  "Zmiany budżetu nie wywróciły nauki algorytmu.": "Изменения бюджета не сорвали обучение алгоритма.",
  "{jumps} razy budżet zmienił się o ponad 50% naraz. Każda duża zmiana restartuje fazę nauki.":
    "Резких изменений бюджета (больше 50% за раз): {jumps}. Каждое крупное изменение перезапускает этап обучения.",
  "Zwiększaj budżet najwyżej o 20% na raz, co kilka dni.": "Увеличивайте бюджет не больше чем на 20% за раз, раз в несколько дней.",
  "Decyzje były przemyślane, nie kilka zmian naraz w jednym zestawie.": "Решения были взвешенными, без нескольких изменений сразу в одной группе объявлений.",
  "Decyzje były przemyślane, nie kilka zmian naraz w jednej grupie reklam.": "Решения были взвешенными, без нескольких изменений сразу в одной группе объявлений.",
  "W jednym zestawie było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało.": "В одной группе объявлений было несколько изменений за один день: потом трудно оценить, что сработало.",
  "W jednej grupie reklam było kilka zmian jednego dnia: trudno potem ocenić, co zadziałało.": "В одной группе объявлений было несколько изменений за один день: потом трудно оценить, что сработало.",
  "Jedna zmiana budżetu albo stawki na zestaw na rundę, potem obserwacja.": "Одно изменение бюджета или ставки на группу объявлений за раунд, потом наблюдение.",
  "Jedna zmiana budżetu albo stawki na grupę reklam na rundę, potem obserwacja.": "Одно изменение бюджета или ставки на группу объявлений за раунд, потом наблюдение.",
  // ── Ocena i weryfikacja: tylko Reddit ──
  "Format kreacji pasuje do kanału i wątków Reddita.": "Формат креатива подходит для ленты и обсуждений Reddit.",
  "Pionowy film 9:16 w kanale Reddita jest przycinany, a w wątku wygląda jak wąski pasek: widać, że to reklama przeniesiona z TikToka.": "Вертикальное видео 9:16 в ленте Reddit обрезается, а в обсуждении выглядит как узкая полоска: видно, что это реклама, перенесённая из TikTok.",
  "Użyj kwadratu (1:1) albo 4:5; pion zostaw na TikToka.": "Используйте квадрат (1:1) или 4:5; вертикальный формат оставьте для TikTok.",
  "Reklama trafia do społeczności, w których ludzie rozmawiają o tym, co sprzedaje klient. Na Reddicie to najważniejsza decyzja w targetowaniu.": "Реклама попадает в сообщества, где люди обсуждают то, что продаёт клиент. На Reddit это самое важное решение в таргетинге.",
  "Część budżetu idzie do społeczności niezwiązanych z produktem ({list}): ogromny zasięg, ale nikt tam nie szuka tego produktu, a post wygląda jak intruz.": "Часть бюджета уходит в сообщества, не связанные с товаром ({list}): огромный охват, но никто там не ищет этот товар, а пост выглядит как чужак.",
  "Grupa reklam nie ma wybranych społeczności, więc Reddit pokazuje reklamę szeroko, obok rozmów o czymś innym.": "В группе объявлений не выбраны сообщества, поэтому Reddit показывает рекламу широко, рядом с обсуждениями чего-то другого.",
  "W „Communities” wybierz subreddity, w których są klienci (np. {wanted}) i usuń ogólne, memowe.": "В «Communities» выберите сабреддиты, где есть клиенты (напр. {wanted}), и удалите общие и мемные.",
  "Posty brzmią jak człowiek z firmy: konkret, pierwsza osoba, zaproszenie do pytań. Redditorzy to nagradzają.": "Посты звучат как человек из компании: конкретика, первое лицо, приглашение задавать вопросы. Пользователи Reddit это ценят.",
  "WIELKIE LITERY": "ЗАГЛАВНЫЕ БУКВЫ",
  "Język jak z ulotki ({list}): na Reddicie taki post zbiera minusy i drwiny w komentarzach, a algorytm pokazuje go drożej.": "Язык как из листовки ({list}): на Reddit такой пост собирает минусы и насмешки в комментариях, а алгоритм показывает его дороже.",
  "Tekst jest poprawny, ale bezosobowy. Na Reddicie lepiej działa głos człowieka z firmy: kim jesteście, co zrobiliście, zaproszenie do pytań.": "Текст корректный, но безличный. На Reddit лучше работает голос человека из компании: кто вы, что сделали, приглашение задавать вопросы.",
  "Napisz nagłówek jak post użytkownika: konkret (co, dla kogo, cena), pierwsza osoba („zrobiliśmy”, „pytajcie”), bez wykrzykników i haseł sprzedażowych.": "Напишите заголовок как пост пользователя: конкретика (что, для кого, цена), первое лицо («zrobiliśmy» — «мы сделали», «pytajcie» — «спрашивайте»), без восклицательных знаков и продающих лозунгов.",
  "Komentarze są włączone pod nachalną reklamą: pierwsze, co zobaczą ludzie, to drwiny z posta. To obniża klikalność i zaufanie do marki.": "Комментарии включены под навязчивой рекламой: первое, что увидят люди, — насмешки над постом. Это снижает кликабельность и доверие к бренду.",
  "Najpierw popraw ton posta; komentarze włączaj tylko tam, gdzie marka odpowiada na pytania.": "Сначала исправьте тон поста; комментарии включайте только там, где бренд отвечает на вопросы.",
  "Komentarze włączone, a klient odpowiada na pytania: rozmowa pod postem działa jak opinie i buduje zaufanie.": "Комментарии включены, а клиент отвечает на вопросы: разговор под постом работает как отзывы и укрепляет доверие.",
  "Klient obiecał odpowiadać w komentarzach, a reklamy mają je wyłączone. Na Reddicie post bez komentarzy wygląda podejrzanie i traci najlepszy dowód społeczny.": "Клиент обещал отвечать в комментариях, а в объявлениях они выключены. На Reddit пост без комментариев выглядит подозрительно и теряет лучшее социальное доказательство.",
  "Klient nie ma kto odpowiadać, więc komentarze są wyłączone: pytania bez odpowiedzi szkodzą bardziej niż ich brak.": "У клиента некому отвечать, поэтому комментарии выключены: вопросы без ответа вредят больше, чем их отсутствие.",
  "Komentarze są włączone, ale nikt w firmie nie będzie na nie odpowiadał. Pytania bez odpowiedzi i krytyka bez reakcji szkodzą marce.": "Комментарии включены, но никто в компании не будет на них отвечать. Вопросы без ответа и критика без реакции вредят бренду.",
  "Sugerowanie poparcia Reddita": "Намёк на поддержку Reddit",
  "Reklama nie może sugerować, że poleca ją Reddit albo moderatorzy społeczności. Marka Reddit i nazwy subredditów to nie Twoja rekomendacja.": "Реклама не может намекать, что её рекомендует Reddit или модераторы сообщества. Бренд Reddit и названия сабреддитов — не ваша рекомендация.",
  "Prośba o upvote’y": "Просьба об апвоутах",
  "Proszenie o głosy (upvote) i karmę to manipulowanie głosowaniem: Reddit odrzuca takie reklamy. Zaproś do pytań w komentarzach, nie do klikania strzałki.": "Просьба о голосах (upvote) и карме — это манипулирование голосованием: Reddit отклоняет такие объявления. Пригласите задавать вопросы в комментариях, а не нажимать стрелку.",
  "Reklama udaje zwykły post": "Реклама притворяется обычным постом",
  "Reklama musi być rozpoznawalna jako reklama (ma etykietę „Promoted”). Tekst „nie jestem z firmy”, „to nie reklama” wprowadza w błąd i zostanie odrzucony.": "Реклама должна узнаваться как реклама (у неё есть метка «Promoted»). Текст «nie jestem z firmy» (я не из компании), «to nie reklama» (это не реклама) вводит в заблуждение и будет отклонён.",
  "Kampania ma reklamę tylko dla jednej usługi, a klient oferuje więcej: na pozostałe usługi nikt nie zobaczy dopasowanej reklamy.": "У кампании есть объявление только для одной услуги, а клиент предлагает больше: на остальные услуги никто не увидит подходящего объявления.",
  "Za mało różnych nagłówków: pełne punkty od 8 w każdej reklamie. Google ma mniej kombinacji do testowania, a siła reklamy spada.": "Слишком мало разных заголовков: полные баллы от 8 в каждом объявлении. У Google меньше комбинаций для тестирования, а эффективность объявления падает.",
  "Przy usłudze, w której klient dzwoni albo wysyła formularz, właściwy cel to „Potencjalni klienci”: to zapytania, a nie sprzedaż w sklepie.": "Для услуги, где клиент звонит или отправляет форму, правильная цель — «Потенциальные клиенты»: это заявки, а не продажи в магазине.",
  "To Spark Ads z konta marki, a klient ma autoryzację posta twórcy. Film twórcy ma jej obserwujących, polubienia i wiarygodność, której konto marki nie da.": "Это Spark Ads с аккаунта бренда, а у клиента есть авторизация поста автора. У видео автора есть её подписчики, лайки и доверие, которых аккаунт бренда не даст.",
  "W reklamie Spark wybierz konto twórcy ({account}) i jego post.": "В рекламе Spark выберите аккаунт автора ({account}) и его пост.",

  // Realizm TikToka i Reddita (12.2026)
  "Dodaj więcej trafnych społeczności (albo zainteresowanie), poszerz lokalizację albo włącz „Automated targeting”.": "Добавьте больше релевантных сообществ (или интерес), расширьте локацию или включите «Automated targeting».",
  "Ręcznie wybrana TikTok Ad Network (dawniej Pangle, sieć aplikacji partnerskich) daje tanie wyświetlenia, ale dużo przypadkowych kliknięć w grach i aplikacjach. Przy sprzedaży w sklepie to przepalony budżet, a przy kierowaniu na UE ta sieć i tak nie działa.": "Вручную выбранная TikTok Ad Network (ранее Pangle, сеть партнёрских приложений) даёт дешёвые показы, но много случайных кликов в играх и приложениях. Для продаж в магазине это сожжённый бюджет, а при нацеливании на ЕС эта сеть и так не работает.",
  "W reklamach zaznacz „Allow comments on Reddit post” i odpowiadajcie na pytania.": "В рекламе отметьте «Allow comments on Reddit post» и отвечайте на вопросы.",
  "Odznacz „Allow comments on Reddit post” albo ustal, kto odpowiada.": "Снимите отметку «Allow comments on Reddit post» или договоритесь, кто отвечает.",
  "Komentarze pod reklamą (Allow comments on Reddit post)": "Комментарии под рекламой (Allow comments on Reddit post)",
};
