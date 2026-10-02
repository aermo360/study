/**
 * Kolorowanie bloków kodu na slajdach: proste tokenizatory, bez zależności.
 * Klasy (app/uni-slides.css): k = słowo kluczowe / znacznik / selektor, a = atrybut / właściwość,
 * s = napis / wartość atrybutu, n = liczba / kolor / encja, c = komentarz, p = interpunkcja.
 * Każdy tokenizator oddaje tekst 1:1 (suma tokenów = źródło), także dla niedomkniętych konstrukcji.
 */

export type Token = { cls?: string; text: string };

const words = (list: string) => new Set(list.split(" "));
const JS_KEYWORDS = words(
  "const let var function return if else for while do switch case break continue import from export default class extends new await async try catch finally throw typeof instanceof of in this",
);
const PY_KEYWORDS = words(
  "def return if elif else for while import from as class lambda in is not and or with try except finally raise pass break continue yield async await global",
);
const SQL_KEYWORDS = words(
  "select from where group by order having join left right inner outer full on as insert into values update set delete create table with limit offset distinct count sum avg min max case when then else end and or not in is null like between union all",
);

function keywordsFor(lang: string): { keywords: Set<string>; caseInsensitive: boolean; objectKeys: boolean } {
  if (lang === "sql") return { keywords: SQL_KEYWORDS, caseInsensitive: true, objectKeys: false };
  if (lang === "python" || lang === "py") return { keywords: PY_KEYWORDS, caseInsensitive: false, objectKeys: false };
  return { keywords: JS_KEYWORDS, caseInsensitive: false, objectKeys: true };
}
const LITERALS = new Set(["true", "false", "null", "undefined", "None", "True", "False", "NULL"]);

const HTML_LANGS = new Set(["html", "xhtml", "xml", "svg"]);
/** Bloki bez kolorowania: drzewo folderów, wynik polecenia, zwykły tekst. */
const PLAIN_LANGS = new Set(["text", "txt", "plain"]);

/** Zbiera tokeny i skleja sąsiednie fragmenty bez klasy. */
function collector() {
  const out: Token[] = [];
  const push = (text: string, cls?: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (!cls && last && !last.cls) last.text += text;
    else out.push(cls ? { cls, text } : { text });
  };
  return { out, push };
}

/** Tokenizator ogólny (JS/JSON/Python/SQL/sh); `html` i `css` mają własne. */
export function tokenize(code: string, lang = ""): Token[] {
  if (HTML_LANGS.has(lang)) return tokenizeHtml(code);
  if (lang === "css") return tokenizeCss(code);
  if (PLAIN_LANGS.has(lang)) return code ? [{ text: code }] : [];
  const { keywords, caseInsensitive, objectKeys } = keywordsFor(lang);
  const isKeyword = (w: string) => keywords.has(caseInsensitive ? w.toLowerCase() : w);
  const lineComment = lang === "python" || lang === "py" || lang === "sh" || lang === "bash" ? "#" : lang === "sql" ? "--" : "//";
  const re = new RegExp(
    [
      `(${lineComment.replace(/[/-]/g, "\\$&")}[^\\n]*)`, // 1 komentarz
      `("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)`, // 2 łańcuch
      `(\\b\\d+(?:\\.\\d+)?\\b)`, // 3 liczba
      objectKeys ? `([A-Za-z_$][\\w$]*)(?=\\s*:(?!:))` : "([^\\s\\S])", // 4 klucz obiektu (JS/JSON); poza nimi grupa, która nigdy nie pasuje
      `([A-Za-z_$][\\w$]*)`, // 5 identyfikator
      `([{}()\\[\\].,;:=])`, // 6 interpunkcja
    ].join("|"),
    "g",
  );
  const out: Token[] = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    if (m.index! > last) out.push({ text: code.slice(last, m.index) });
    const [text, comment, str, num, key, ident, punct] = m;
    const cls = comment
      ? "c"
      : str
        ? objectKeys && /^\s*:/.test(code.slice(m.index! + text.length))
          ? "k" // klucz JSON w cudzysłowie
          : "s"
        : num
          ? "n"
          : key
            ? "k"
            : ident
              ? LITERALS.has(ident)
                ? "n"
                : isKeyword(ident)
                  ? "k"
                  : undefined
              : punct
                ? "p"
                : undefined;
    out.push({ cls, text });
    last = m.index! + text.length;
  }
  if (last < code.length) out.push({ text: code.slice(last) });
  return out;
}

// ---- HTML ---------------------------------------------------------------------

const TAG_OPEN = /<(\/?)(!?[A-Za-z][\w:-]*)/y;
const TAG_PART = /(\s+)|(\/?>)|(=)|("[^"]*"?|'[^']*'?)|([^\s"'<>/=]+)|(\/)/y;
const ENTITY = /&(?:[A-Za-z][A-Za-z0-9]*|#\d+|#x[0-9A-Fa-f]+);/g;

/** HTML: znaczniki (k), atrybuty (a), wartości (s), komentarze (c), encje (n); `<style>` i `<script>` kolorowane swoim językiem. */
export function tokenizeHtml(code: string): Token[] {
  const { out, push } = collector();
  const text = (chunk: string) => {
    let last = 0;
    for (const m of chunk.matchAll(ENTITY)) {
      push(chunk.slice(last, m.index));
      push(m[0], "n");
      last = m.index! + m[0].length;
    }
    push(chunk.slice(last));
  };

  let i = 0;
  while (i < code.length) {
    if (code.startsWith("<!--", i)) {
      const end = code.indexOf("-->", i + 4);
      const stop = end === -1 ? code.length : end + 3;
      push(code.slice(i, stop), "c");
      i = stop;
      continue;
    }
    TAG_OPEN.lastIndex = i;
    const tag = TAG_OPEN.exec(code);
    if (!tag) {
      // Zwykły tekst do następnego „<” (samotne „<” też jest tekstem).
      const next = code.indexOf("<", i + 1);
      const stop = next === -1 ? code.length : next;
      text(code.slice(i, stop));
      i = stop;
      continue;
    }
    const closing = tag[1] === "/";
    const name = tag[2];
    push(`<${tag[1]}`, "p");
    push(name, "k");
    i += tag[0].length;

    let afterEquals = false;
    let selfClosed = false;
    let ended = false;
    while (i < code.length) {
      TAG_PART.lastIndex = i;
      const part = TAG_PART.exec(code);
      if (!part) break; // np. „<” wewnątrz znacznika — wracamy do trybu tekstu
      const [whole, space, end, equals, quoted, bare, slash] = part;
      i += whole.length;
      if (space) push(space);
      else if (end) {
        push(end, "p");
        selfClosed = end === "/>";
        ended = true;
        break;
      } else if (equals) push(equals, "p");
      else if (quoted) push(quoted, "s");
      else if (bare) push(bare, afterEquals ? "s" : "a");
      else if (slash) push(slash, "p");
      if (!space) afterEquals = Boolean(equals);
    }

    const lower = name.toLowerCase();
    if (ended && !closing && !selfClosed && (lower === "style" || lower === "script")) {
      const close = code.toLowerCase().indexOf(`</${lower}`, i);
      const stop = close === -1 ? code.length : close;
      const inner = code.slice(i, stop);
      for (const t of lower === "style" ? tokenizeCss(inner) : tokenize(inner, "js")) push(t.text, t.cls);
      i = stop;
    }
  }
  return out;
}

// ---- CSS ----------------------------------------------------------------------

const CSS_WS = /\s+/y;
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/y;
const CSS_STRING = /"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/y;
const CSS_AT = /@[\w-]+/y;
const CSS_SELECTOR = /[.#]-?[A-Za-z_][\w-]*|::?[\w-]+|-?[A-Za-z_][\w-]*|\*|&/y;
const CSS_HEX = /#[0-9a-fA-F]{3,8}\b/y;
const CSS_NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:%|[A-Za-z]+)?/y;
const CSS_IDENT = /--[\w-]+|-?[A-Za-z_][\w-]*/y;
const CSS_IMPORTANT = /!\s*important/iy;
const CSS_URL = /url\(/iy;
/** At-reguły, których blok zawiera kolejne reguły (a nie deklaracje). */
const CSS_RULE_BLOCKS = new Set(["@media", "@supports", "@layer", "@container", "@keyframes"]);

/** CSS: selektory i at-reguły (k), właściwości (a), napisy i url() (s), liczby i kolory (n), komentarze (c). */
export function tokenizeCss(code: string): Token[] {
  const { out, push } = collector();
  const stack: ("rules" | "decls")[] = [];
  let mode: "selector" | "prop" | "value" = "selector";
  /** Nagłówek at-reguły (np. „@media (min-width: 600px)”): do „{” albo „;”. */
  let prelude: "rules" | "decls" | null = null;
  let i = 0;

  const eat = (re: RegExp): string | null => {
    re.lastIndex = i;
    const m = re.exec(code);
    if (!m) return null;
    i += m[0].length;
    return m[0];
  };
  const modeFor = () => (stack[stack.length - 1] === "decls" ? "prop" : "selector");
  /** Wartości: wspólne dla deklaracji i nagłówków at-reguł. */
  const value = (): boolean => {
    let t: string | null;
    if ((t = eat(CSS_IMPORTANT))) push(t, "k");
    else if ((t = eat(CSS_URL))) {
      push(t.slice(0, -1));
      push("(", "p");
      const close = code.indexOf(")", i);
      const stop = close === -1 ? code.length : close;
      push(code.slice(i, stop), "s");
      i = stop;
    } else if ((t = eat(CSS_HEX))) push(t, "n");
    else if ((t = eat(CSS_NUMBER))) push(t, "n");
    else if ((t = eat(CSS_IDENT))) {
      // „min-width” w „(min-width: 600px)” i zmienne „--kolor” to nazwy, reszta to zwykłe wartości.
      const named = t.startsWith("--") || (prelude !== null && /^\s*:/.test(code.slice(i)));
      push(t, named ? "a" : undefined);
    } else return false;
    return true;
  };

  while (i < code.length) {
    let t: string | null;
    if ((t = eat(CSS_WS))) push(t);
    else if ((t = eat(CSS_COMMENT))) push(t, "c");
    else if ((t = eat(CSS_STRING))) push(t, "s");
    else if (code[i] === "{") {
      push("{", "p");
      i++;
      stack.push(prelude ?? "decls");
      prelude = null;
      mode = modeFor();
    } else if (code[i] === "}") {
      push("}", "p");
      i++;
      stack.pop();
      prelude = null;
      mode = modeFor();
    } else if (prelude !== null) {
      if (code[i] === ";") {
        push(";", "p");
        i++;
        prelude = null;
      } else if (!value()) {
        push(code[i], /[():,]/.test(code[i]) ? "p" : undefined);
        i++;
      }
    } else if (mode === "selector") {
      if ((t = eat(CSS_AT))) {
        push(t, "k");
        prelude = CSS_RULE_BLOCKS.has(t.toLowerCase()) ? "rules" : "decls";
      } else if ((t = eat(CSS_SELECTOR))) push(t, "k");
      else if ((t = eat(CSS_NUMBER))) push(t, "n");
      else {
        push(code[i], /[>+~,()[\]=]/.test(code[i]) ? "p" : undefined);
        i++;
      }
    } else if (mode === "prop") {
      if ((t = eat(CSS_IDENT))) push(t, "a");
      else {
        if (code[i] === ":") mode = "value";
        push(code[i], /[:;]/.test(code[i]) ? "p" : undefined);
        i++;
      }
    } else if (!value()) {
      if (code[i] === ";") mode = "prop";
      push(code[i], /[;,()/]/.test(code[i]) ? "p" : undefined);
      i++;
    }
  }
  return out;
}
