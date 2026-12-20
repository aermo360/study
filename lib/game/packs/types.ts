/**
 * Paczka gry: wszystko, co odróżnia jedną grę od drugiej (światy, mapy, przypominajki, teksty), bez zadań.
 * `meta` może trafić do przeglądarki (nie ma w niej kluczy odpowiedzi). Zadania są w packs/tasks.ts (server-only).
 */
import type { Region } from "../adventure/types";
import type { Primer } from "../primers";
import type { CensorTheme } from "../censor";
import type { Lang } from "../i18n";
import type { World } from "../types";

export const PACK_IDS = ["html", "seo", "ads", "agencje", "gtm", "auto", "content", "abtest", "clarity"] as const;
export type PackId = (typeof PACK_IDS)[number];

export type PackMeta = {
  id: PackId;
  /**
   * „quest”: gra z zadaniami w światach (html, seo).
   * „sim”: symulator (reklamy): własny klient, bez zadań z banku, bez rankingu.
   * „agency”: „Wojna agencji”: drużyny-agencje robią kampanie w symulatorze, ranking przychodu agencji.
   * „gtm”: symulator Menedżera tagów: własny klient (components/gtm), punkty z publikacji kontenera, bez rankingu.
   * „auto”: symulator automatyzacji z AI (w stylu Make): własny klient (components/auto), punkty z włączenia scenariusza, bez rankingu.
   * „content”: symulator SEO i treści: własny klient (components/content), punkty z oddania pracy, bez rankingu.
   * „abtest”: „Wyścig wariantów”: rundy testów A/B (components/abtest), punkty z rundy, ranking drużyn.
   * „clarity”: „Detektyw z mapą cieplną”: rundy analizy zachowań w stylu Clarity (components/clarity), punkty z rundy, ranking drużyn.
   */
  kind: "quest" | "sim" | "agency" | "gtm" | "auto" | "content" | "abtest" | "clarity";
  /** Pełna nazwa gry, np. „Bitwa o <body>”. */
  name: string;
  /** Logo w dwóch częściach: zwykły tekst i wyróżnienie („Bitwa o ” + „<body>”). */
  logo: [string, string];
  subtitle: string;
  /** Przedmiot (podpis w panelu). */
  course: string;
  defaultTitle: string;
  defaultMinutes: number;
  worlds: World[];
  /** Świat bossa (zamek): tam karty chaosu nie działają. */
  bossWorld: number;
  primers: Record<number, Primer>;
  regions: Record<number, Region>;
  teamNames: string[];
  /** Feed po starcie gry. */
  startMessage: string;
  /** Feed po pokonaniu bossa; {who} = gracz. */
  bossMessage: string;
  /** Motyw zamienników w cenzurze czatu (lib/game/censor.ts). */
  censorTheme: CensorTheme;
  /** Nazwy mechanik nad zadaniem, gdy inne niż w grze HTML (np. „Pojedynek” zamiast „Wojna selektorów”). */
  typeLabels?: Partial<Record<string, string>>;
  /** Kod w pojedynkach podświetlany jako CSS (gra HTML: selektory) albo HTML (gra SEO: znaczniki, robots.txt). */
  duelLang: "css" | "html";
  /** Link do piaskownicy HTML/CSS w podsumowaniu po grze. */
  sandbox: boolean;
  /** Języki z pełnym przekładem treści (przełącznik języka widać tylko, gdy jest więcej niż jeden). */
  languages: Lang[];
  /** Wymagania testów banku zadań dla tej gry. */
  rules: {
    /** Suma minut zadań głównych co najmniej tyle. */
    minMinutes: number;
    /** Zadanie z kodem (code/selector) co najwyżej co tyle zadań. */
    codeEvery: number;
    /** Tyle różnych mechanik w świecie (poza bossem). */
    minMechanics: number;
    /** Pula testu zaliczeniowego: pytania z gry nie mogą jej powtarzać. */
    testPool?: string;
  };
};

export function worldOf(meta: PackMeta, id: number): World | undefined {
  return meta.worlds.find((w) => w.id === id);
}
