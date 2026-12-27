/**
 * Analizator treści (czyste funkcje): Markdown → bloki, statystyki tekstu, czytelność (FOG-PL), gęstość frazy,
 * pokrycie podtematów i szerokość tytułu/opisu w pikselach (jak ucina Google).
 */

export type Inline = { text: string; bold: string[]; links: { text: string; href: string }[] };

export type Block =
  | { kind: "h1" | "h2" | "h3"; text: string; line: number }
  | { kind: "p"; text: string; inline: Inline; line: number }
  | { kind: "ul" | "ol"; items: Inline[]; line: number }
  | { kind: "img"; alt: string; src: string; line: number };

// Długości ograniczone, a w tekście linku nie ma „[”: bez tego długi ciąg „[” liczy się kwadratowo i zatrzymuje serwer.
const LINK = /\[([^\[\]]{0,500})\]\(([^)\s]{0,1000})\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;

export function inline(src: string): Inline {
  const links = [...src.matchAll(LINK)].map((m) => ({ text: m[1], href: m[2] }));
  const bold = [...src.matchAll(BOLD)].map((m) => m[1]);
  const text = src.replace(LINK, "$1").replace(BOLD, "$1").replace(/[*_`]/g, "");
  return { text, bold, links };
}

/** Prosty Markdown: #, ##, ###, listy (-, *, 1.), obrazy ![alt](src), akapity oddzielone pustą linią. */
export function parse(md: string): Block[] {
  if (lastParsed?.md !== md) lastParsed = { md, blocks: parseBlocks(md) };
  return lastParsed.blocks;
}

/** Ocena pyta o ten sam tekst kilkadziesiąt razy: ostatni wynik zostaje w pamięci. */
let lastParsed: { md: string; blocks: Block[] } | null = null;

function parseBlocks(md: string): Block[] {
  const out: Block[] = [];
  const lines = md.replace(/\r/g, "").split("\n");
  let para: string[] = [];
  let paraLine = 0;
  // Punkty trzymamy jako surowy tekst: dopisek z wciętej linii trafia do punktu, zanim policzymy linki i pogrubienia.
  let list: { kind: "ul" | "ol"; items: string[]; line: number } | null = null;
  const flushPara = () => {
    if (para.length) {
      const t = para.join(" ").trim();
      if (t) {
        const parsed = inline(t);
        out.push({ kind: "p", text: parsed.text, inline: parsed, line: paraLine });
      }
    }
    para = [];
  };
  const flushList = () => {
    if (list) out.push({ ...list, items: list.items.map(inline) });
    list = null;
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const img = /^!\[([^\]]*)\]\(([^)]*)\)$/.exec(line);
    const ul = /^[-*•]\s+(.*)$/.exec(line);
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) {
      // Pusta linia nie kończy listy: czaty AI często oddzielają nią kolejne punkty.
      flushPara();
    } else if (list && !h && !img && /^(\t| {2,})/.test(raw) && !(ul && list.kind === "ul") && !(ol && list.kind === "ol")) {
      // Wcięta linia pod punktem (podpunkt albo opis) należy do tego punktu.
      list.items[list.items.length - 1] += ` · ${ul?.[1] ?? ol?.[1] ?? line}`;
    } else if (h) {
      flushPara();
      flushList();
      out.push({ kind: (["h1", "h2", "h3"] as const)[h[1].length - 1], text: inline(h[2]).text.trim(), line: i });
    } else if (img) {
      flushPara();
      flushList();
      out.push({ kind: "img", alt: img[1].trim(), src: img[2], line: i });
    } else if (ul || ol) {
      flushPara();
      const kind = ul ? "ul" : "ol";
      if (!list || list.kind !== kind) {
        flushList();
        list = { kind, items: [], line: i };
      }
      list.items.push((ul ?? ol)![1]);
    } else {
      flushList();
      if (!para.length) paraLine = i;
      para.push(line);
    }
  });
  flushPara();
  flushList();
  return out;
}

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l");

export function words(text: string): string[] {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
}

export function sentences(text: string): string[] {
  return text
    .replace(/\b(np|ok|tj|tzn|ul|godz|min|zł|ds|nr|m\.in|itd|itp)\./gi, "$1")
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}\d„"(])/u)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0);
}

/** Sylaby po polsku: grupy samogłosek (i zmiękczenie „i” przed samogłoską liczone jako jedna). */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/i(?=[aąeęoóuy])/g, "");
  return Math.max(1, (w.match(/[aąeęioóuy]+/g) ?? []).length);
}

export type TextStats = {
  words: number;
  sentences: number;
  paragraphs: number;
  avgSentence: number;
  /** Najdłuższy akapit: zdania i słowa. */
  maxParaSentences: number;
  maxParaWords: number;
  /** FOG-PL: 0,4 × (słowa/zdanie + 100 × trudne/słowa); trudne = 4+ sylaby. */
  fog: number;
  h1: string[];
  h2: string[];
  h3: string[];
  /** H3 przed pierwszym H2 albo H2 przed H1 (przeskok w hierarchii). */
  skipped: boolean;
  lists: { kind: "ul" | "ol"; count: number }[];
  bold: number;
  links: { text: string; href: string }[];
  images: { alt: string; src: string }[];
};

export function stats(md: string): TextStats {
  const blocks = parse(md);
  const paras = blocks.filter((b): b is Extract<Block, { kind: "p" }> => b.kind === "p");
  const lists = blocks.filter((b): b is Extract<Block, { kind: "ul" | "ol" }> => b.kind === "ul" || b.kind === "ol");
  const allText = [...paras.map((p) => p.text), ...lists.flatMap((l) => l.items.map((i) => i.text))].join(" ");
  const ws = words(allText);
  const ss = paras.flatMap((p) => sentences(p.text));
  const hard = ws.filter((w) => syllables(w) >= 4).length;
  const avgSentence = ss.length ? words(ss.join(" ")).length / ss.length : 0;
  const fog = ws.length ? 0.4 * (avgSentence + (100 * hard) / ws.length) : 0;
  let seenH2 = false;
  let skipped = false;
  for (const b of blocks) {
    if (b.kind === "h2") seenH2 = true;
    if (b.kind === "h3" && !seenH2) skipped = true;
  }
  const inlines = [...paras.map((p) => p.inline), ...lists.flatMap((l) => l.items)];
  return {
    words: ws.length,
    sentences: ss.length,
    paragraphs: paras.length,
    avgSentence: Math.round(avgSentence * 10) / 10,
    maxParaSentences: Math.max(0, ...paras.map((p) => sentences(p.text).length)),
    maxParaWords: Math.max(0, ...paras.map((p) => words(p.text).length)),
    fog: Math.round(fog * 10) / 10,
    h1: blocks.filter((b) => b.kind === "h1").map((b) => (b as { text: string }).text),
    h2: blocks.filter((b) => b.kind === "h2").map((b) => (b as { text: string }).text),
    h3: blocks.filter((b) => b.kind === "h3").map((b) => (b as { text: string }).text),
    skipped,
    lists: lists.map((l) => ({ kind: l.kind, count: l.items.length })),
    bold: inlines.reduce((a, i) => a + i.bold.length, 0),
    links: inlines.flatMap((i) => i.links),
    images: blocks.filter((b): b is Extract<Block, { kind: "img" }> => b.kind === "img").map((b) => ({ alt: b.alt, src: b.src })),
  };
}

/** Ile razy fraza (bez polskich znaków i wielkości liter) występuje w tekście i jaki to procent słów. */
export function density(md: string, phrase: string): { count: number; pct: number } {
  const blocks = parse(md);
  const text = blocks.map((b) => ("text" in b ? b.text : "items" in b ? b.items.map((i) => i.text).join(" ") : b.alt)).join(" ");
  const n = norm(text);
  const p = norm(phrase).trim();
  if (!p) return { count: 0, pct: 0 };
  const count = n.split(p).length - 1;
  const total = words(text).length;
  return { count, pct: total ? Math.round(((count * words(p).length) / total) * 1000) / 10 : 0 };
}

/** Szerokość tekstu w pikselach dla wyniku Google (Arial ~20 px w tytule, ~14 px w opisie): przybliżona tabela znaków. */
export function pixelWidth(text: string, size: 20 | 14 = 20): number {
  const narrow = /[ilIjtf.,;:'!|ł()[\]\s]/;
  const wide = /[mwMWŚĆŻŹ@%]/;
  const upper = /[A-ZĄĆĘŁŃÓŚŹŻ]/;
  let em = 0;
  for (const ch of text) em += narrow.test(ch) ? 0.3 : wide.test(ch) ? 0.85 : upper.test(ch) ? 0.67 : /\d/.test(ch) ? 0.56 : 0.52;
  // Opis w wyniku Google jest drobniejszym krojem: mniej pikseli na znak niż w tytule.
  return Math.round(em * size * (size === 14 ? 0.82 : 1));
}

export const TITLE_PX = 580;
export const META_PX = 920;

/** Tekst ucięty jak w Google (… po przekroczeniu szerokości). */
export function truncate(text: string, maxPx: number, size: 20 | 14 = 20): { text: string; cut: boolean } {
  if (pixelWidth(text, size) <= maxPx) return { text, cut: false };
  let out = "";
  for (const w of text.split(/(\s+)/)) {
    if (pixelWidth(out + w + " …", size) > maxPx) break;
    out += w;
  }
  return { text: out.trimEnd() + " …", cut: true };
}

/** Zdania i punkty list (bez nagłówków i podpisów obrazów): to, co naprawdę czyta czytelnik. */
export function statements(md: string): string[] {
  return parse(md).flatMap((b) => (b.kind === "p" ? sentences(b.text) : b.kind === "ul" || b.kind === "ol" ? b.items.map((i) => i.text) : []));
}

/** Jaka część zdań (od 3 słów) powtarza się słowo w słowo: 0 = każde inne. */
export function repeatedShare(md: string): number {
  const all = statements(md)
    .filter((s) => words(s).length >= 3)
    .map((s) => norm(s).replace(/[^a-z0-9 ]/g, "").trim());
  return all.length ? 1 - new Set(all).size / all.length : 0;
}

/** Czy to zdanie, a nie „asdf asdf asdf” ani „a b c d”: co najmniej trzy różne słowa od trzech liter. */
export function meaningful(text: string): boolean {
  return new Set(words(text).map(norm).filter((w) => /[a-z]{3}/.test(w))).size >= 3;
}

/** Ile razy pada fraza w dowolnej odmianie (wzorzec na tekście bez polskich znaków) i ile to wystąpień na 100 słów. */
export function inflected(md: string, pattern: RegExp): { count: number; per100: number } {
  const text = parse(md)
    .map((b) => ("text" in b ? b.text : "items" in b ? b.items.map((i) => i.text).join(" ") : b.alt))
    .join(" ");
  const count = (norm(text).match(new RegExp(pattern.source, "g")) ?? []).length;
  const total = words(text).length;
  return { count, per100: total ? Math.round((count / total) * 1000) / 10 : 0 };
}

/**
 * Pokrycie podtematów: każdy podtemat to lista wzorców (bez polskich znaków), wystarczy jeden.
 * Liczy się zdanie albo punkt listy (od 4 słów), nie samo hasło „opony” ani goły śródtytuł.
 */
export function coverage(md: string, topics: { id: string; label: string; patterns: string[] }[]): { id: string; label: string; ok: boolean }[] {
  const said = statements(md)
    .filter((s) => words(s).length >= 4)
    .map(norm);
  return topics.map((t) => ({ id: t.id, label: t.label, ok: t.patterns.some((p) => said.some((s) => new RegExp(p).test(s))) }));
}
