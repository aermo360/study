/**
 * Karty chaosu: łagodny sabotaż. Efekty są wyłącznie kosmetyczne, nikt nie traci punktów.
 */
export const CARD_KINDS = ["important", "comic", "y1999", "reverse", "cookies", "shield"] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export type CardInfo = {
  kind: CardKind;
  name: string;
  emoji: string;
  /** Na kogo działa: gracz, który ją zagrał, własna drużyna albo drużyna rywali. */
  target: "self" | "own" | "enemy";
  /** Czas efektu u rywali w sekundach (karty na rywali). */
  seconds: number;
  description: string;
  /** Losowanie: większa waga = częściej. */
  weight: number;
};

export const CARDS: Record<CardKind, CardInfo> = {
  important: {
    kind: "important",
    name: "!important",
    emoji: "❗",
    target: "self",
    seconds: 0,
    description: "Twoje następne ukończone zadanie liczy się podwójnie.",
    weight: 3,
  },
  comic: {
    kind: "comic",
    name: "Comic Sans",
    emoji: "🤡",
    target: "enemy",
    seconds: 60,
    description: "Przez 60 s rywale grają w Comic Sans. Cierpienie czysto estetyczne.",
    weight: 3,
  },
  y1999: {
    kind: "y1999",
    name: "Tryb 1999",
    emoji: "📟",
    target: "enemy",
    seconds: 45,
    description: "Przez 45 s rywale mają neonowe tło i migający tekst, jak strona z 1999.",
    weight: 2,
  },
  reverse: {
    kind: "reverse",
    name: "row-reverse",
    emoji: "🔄",
    target: "enemy",
    seconds: 60,
    description: "Przez 60 s odpowiedzi rywali są w odwrotnej kolejności. `flex-direction` robi brrr.",
    weight: 2,
  },
  cookies: {
    kind: "cookies",
    name: "z-index: 9999",
    emoji: "🍪",
    target: "enemy",
    seconds: 30,
    description: "Rywale dostają baner cookies na cały ekran. Przycisk „Odrzuć” raz ucieka.",
    weight: 2,
  },
  shield: {
    kind: "shield",
    name: "display: none",
    emoji: "🛡️",
    target: "own",
    seconds: 0,
    description: "Tarcza: następna karta zagrana na Waszą drużynę znika bez efektu.",
    weight: 2,
  },
};

export const MAX_CARDS_HELD = 2;
export const TARGET_COOLDOWN_S = 120;
/** Co ile poprawnych odpowiedzi z rzędu drużyna dostaje kartę. */
export const STREAK_FOR_CARD = 5;

export function earnsCard(streakAfter: number): boolean {
  return streakAfter > 0 && streakAfter % STREAK_FOR_CARD === 0;
}

/** Losowanie ważone; `rand` w [0, 1) (Math.random w aplikacji, stała w testach). */
export function drawCard(rand: number): CardKind {
  const total = CARD_KINDS.reduce((s, k) => s + CARDS[k].weight, 0);
  let x = rand * total;
  for (const k of CARD_KINDS) {
    x -= CARDS[k].weight;
    if (x < 0) return k;
  }
  return CARD_KINDS[CARD_KINDS.length - 1];
}

/** Ile sekund zostało do końca ochrony drużyny po ostatnim trafieniu (0 = można atakować). */
export function cooldownLeft(lastHitAt: Date | null, now: Date): number {
  if (!lastHitAt) return 0;
  return Math.max(0, Math.ceil(TARGET_COOLDOWN_S - (now.getTime() - lastHitAt.getTime()) / 1000));
}
