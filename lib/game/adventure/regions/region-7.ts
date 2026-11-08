/**
 * Region 7 · Zamek Zupy z Divów (finał, boss z deck html-w-3).
 * NPC to parodie z przerobionymi imionami (Kodziulo, Skrolim, Janek Inline, Babcia Kaskada jako cameo), teksty i rymy są własne.
 */
import type { Region } from "../types";

export const region7: Region = {
  id: 7,
  name: "Zamek Zupy z Divów",
  theme: "castle",
  spawn: { x: 17, y: 24 },
  map: [
    "######################################",
    "#....................................#",
    "#.T~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~..#",
    "#..~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~T.#",
    "#..~~############################~~..#",
    "#T.~~#__#_________##____________#~~..#",
    "#..~~#__:_________==____________#~~..#",
    "#..~~####___#_____==_____#______#~~..#",
    "#..~~#____________==____________#~~.T#",
    "#.T~~#______#_____==_____#______#~~..#",
    "#..~~#____________==____________#~~..#",
    "#..~~#############==#############~~..#",
    "#..~~###__________==__________###~~..#",
    "#..~~###_,,_______==_______,,_###~~T.#",
    "#T.~~#____________==____________#~~..#",
    "#..~~#_____~~_____==_____~~_____#~~..#",
    "#..~~#_____~~_____==_____~~_____#~~..#",
    "#..~~#____________==____________#~~.T#",
    "#..~~###_,____,___==___,____,_###~~..#",
    "#.T~~###__________==__________###~~..#",
    "#..~~#############__#############~~..#",
    "#..~~~~~~~~~~~~~~~BB~~~~~~~~~~~~~~~..#",
    "#..~~~~~~~~~~~~~~~BB~~~~~~~~~~~~~~~..#",
    "#T..,.....T...,...==....,.T.....,..T.#",
    "#.T...T......,....==...,......T.....T#",
    "######################################",
  ],
  rematchSpawns: [
    { x: 10, y: 16 },
    { x: 27, y: 18 },
    { x: 4, y: 24 },
    { x: 14, y: 8 },
  ],
  tips: [
    "Wskazówka od Kodziula: boss ma trzy fazy. Najpierw semantyka, potem wygląd, na końcu telefon. Jak w obiedzie: zupa, drugie, deser.",
    "Faza 1 to nazwy: `header`, `nav`, jeden `main`, `footer`, nagłówki zamiast `<b>`, a zdjęcie z `alt`.",
    "Faza 2 to wygląd: `main` z `max-width`, menu we flexie, karty z `padding`. Klasa `karta` zostaje.",
    "Faza 3 to telefon: sprawdź 375 px i 900 px. Linki jeden pod drugim albo obok siebie, a zdjęcie nie wystaje.",
    "W sali tronowej jedna cegła w murze wygląda podejrzanie zielono. Sześć… siedem procent, że to nic. 🤷",
  ],
  quests: [
    {
      id: "q7-kodziulo",
      giver: "kodziulo",
      title: "Ostatnia degustacja: Zupa z Divów",
      intro: [
        "Dobra, siadamy. Ostatni odcinek sezonu. Na stole: zupa z divów, specjalność zamku.",
        "Same `div`, `span`, `<b>` i `<br>`. Zdjęcie bez `alt`, a na telefonie wszystko pływa jak kluski. Zero na dziesięć, nawet nie próbuję.",
        "Wielka Zupa siedzi w sali tronowej. Trzy fazy: semantyka, wygląd, telefon. Wejdź, napraw ją i wróć po ocenę.",
      ],
      taskIds: ["boss-zupa-z-divow"],
      outro: [
        "No i to jest danie. `header`, `main`, `footer`, menu we flexie, a na telefonie wszystko trzyma się kupy.",
        "Dziesięć na dziesięć. Pierwszy raz w historii programu. Nawet sosu nie brakuje.",
        "Korona dla ciebie. Król HTML i CSS, essa.",
      ],
      reward: { hat: "👑", title: "Pogromca Zupy z Divów" },
    },
  ],
  entities: [
    // ---- NPC ----
    {
      kind: "npc",
      id: "kodziulo",
      x: 16,
      y: 23,
      name: "Kodziulo",
      emoji: "🧔",
      role: "recenzent kodu i kebabów",
      questId: "q7-kodziulo",
      lines: ["Po finale wracam do wioski. Ranking kebabów sam się nie zaktualizuje, ranking tagów też nie."],
    },
    {
      kind: "npc",
      id: "skrolim",
      x: 13,
      y: 14,
      name: "Skrolim",
      emoji: "🕺",
      role: "gwiazda remizy, śpiewa hymn bossa",
      lines: [
        "Siema, siema! Przed walką zawsze śpiewam hymn bossa. Wszyscy razem!",
        "🎶 „Otwierasz `div`, zamykasz `div`, a w środku zupa bez nazwy… Domknij tag, domknij tag, niech zamek ma swoje sale!” 🎶",
        "🎶 „Raz `header`, dwa `main`, trzy `footer` na finał, kto nie domknie znacznika, ten zupę będzie zjadał!” 🎶 Dziękuję, jestem tu do końca sezonu.",
      ],
    },
    {
      kind: "npc",
      id: "janek",
      x: 24,
      y: 14,
      name: "Janek Inline",
      emoji: "🧑‍💻",
      role: "chce pokonać bossa jednym style=\"\"",
      lines: [
        "Mam plan na bossa: jeden wielki `style=\"\"` na całą zupę. Co może pójść nie tak?",
        "Faza trzecia każe zrobić `@media` na telefon. A w `style=\"\"` nie da się wpisać `@media`. To skill issue CSS-a, nie mój.",
        "Dobra, może jednak arkusz stylów. Ale tylko ten jeden raz.",
      ],
    },
    {
      kind: "npc",
      id: "babcia",
      x: 9,
      y: 17,
      name: "Babcia Kaskada",
      emoji: "👵",
      role: "przyjechała kibicować",
      lines: [
        "Wnusiu, przywiozłam naleśniki na finał. Z serem, bez `<b>`.",
        "Mówią, że jak zupa wejdzie w fazę Skibidi Zupa, to bulgocze samymi `<br>`. Nie słuchaj jej, odstęp robi się `margin`.",
        "I włóż czapkę, w zamku ciągnie od fosy.",
      ],
    },
    {
      kind: "npc",
      id: "straznik",
      x: 30,
      y: 5,
      name: "Strażnik Bramy",
      emoji: "💂",
      role: "pilnuje bramy",
      lines: ["Ta brama prowadzi z powrotem do Wioski Szkieletów.", "Do wioski wpuszczam zawsze. Sześć… siedem. 🤷 Tradycja to tradycja."],
    },

    // ---- Tabliczki (lore) ----
    {
      kind: "sign",
      id: "sign-most",
      x: 21,
      y: 23,
      title: "Tablica przy moście",
      text: "Boss to jedna strona z „zupy divów”. Naprawiasz ją w trzech fazach: **semantyka**, **wygląd**, **telefon**. Wstęp wolny, wyjście z koroną.",
    },
    {
      kind: "sign",
      id: "sign-faza-1",
      x: 8,
      y: 13,
      title: "Faza 1: semantyka",
      text: "Zamień `div` na `header`, `nav`, `main`, `footer`, popraw nagłówki i dodaj `alt`. Zupa traci pierwszą warstwę tłuszczu.",
    },
    {
      kind: "sign",
      id: "sign-faza-2",
      x: 29,
      y: 13,
      title: "Faza 2: wygląd",
      text: "`main` z `max-width` i `margin: 0 auto`, menu we flexie (linki zostają bezpośrednio w `nav`), klasa `karta` zostaje. Talerz na środku stołu, jak u ludzi.",
    },
    {
      kind: "sign",
      id: "sign-faza-3",
      x: 22,
      y: 10,
      title: "Faza 3: telefon",
      text: "`@media` na wąski ekran i obrazy z `max-width: 100%`. Zupa nie może wylewać się poza talerz, nawet na najmniejszym telefonie.",
    },

    // ---- Sekret ----
    {
      kind: "chest",
      id: "chest-skarbiec",
      x: 6,
      y: 5,
      hat: "💎",
      achievement: "secret",
      text: "Skarbiec za fałszywą cegłą! Tu zamek chowa jedyny `div`, który ma sens: z klasą, w środku flexa. W skrzyni diament 💎. Rzadszy niż strona bez `<br>`.",
    },

    // ---- Brama ----
    { kind: "gate", id: "gate-1", x: 31, y: 5, to: 1, name: "Powrót do Wioski" },

    // ---- Boss ----
    {
      kind: "monster",
      id: "m-boss",
      x: 18,
      y: 6,
      taskId: "boss-zupa-z-divow",
      name: "Wielka Zupa z Divów",
      emoji: "🍲",
      taunt: "Bul, bul! Faza Skibidi Zupa: `div` w `div` w `div`, zero `main`, a na telefonie rozlewam się na boki. Trzy fazy, bambiku. Przeżyjesz?",
      defeat: "Zupa przecedzona: semantyka, wygląd i telefon w porządku. Zamek odzyskał nazwy, a ty legendę. GG.",
    },
  ],
};
