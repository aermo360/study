/**
 * Rehype plugin: zwykły Markdown w slajdach dostaje klasy projektu z app/uni-slides.css.
 * - listy najwyższego poziomu → .uni-list (numerowane: .uni-list--num),
 * - tabele → .uni-table, kolumny liczbowe → .num,
 * - bloki kodu → pre.uni-code (+ --dense od 13 linii) z kolorowaniem .k/.s/.n/.c/.p.
 */

type HastText = { type: "text"; value: string };
type HastElement = {
  type: "element";
  tagName: string;
  properties?: Record<string, unknown>;
  children: HastNode[];
};
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] };

const isElement = (n: HastNode): n is HastElement => n.type === "element";

function addClass(el: HastElement, ...classes: string[]) {
  el.properties ??= {};
  const current = el.properties.className;
  const list = Array.isArray(current) ? (current as string[]) : typeof current === "string" ? current.split(" ") : [];
  el.properties.className = [...new Set([...list, ...classes])];
}

function classesOf(el: HastElement): string[] {
  const c = el.properties?.className;
  return Array.isArray(c) ? (c as string[]) : typeof c === "string" ? c.split(" ") : [];
}

function textOf(node: HastNode): string {
  if (node.type === "text") return (node as HastText).value;
  return (node as { children?: HastNode[] }).children?.map(textOf).join("") ?? "";
}

const NUMERIC_CELL = /^[-+]?[\d\s ]+([.,]\d+)?\s?(%|zł|PLN|h|dni)?$/;

function decorateTable(table: HastElement) {
  addClass(table, "uni-table");
  const rows: HastElement[] = [];
  const collect = (n: HastNode) => {
    if (!isElement(n)) return;
    if (n.tagName === "tr") rows.push(n);
    else n.children.forEach(collect);
  };
  table.children.forEach(collect);
  const cellsOf = (tr: HastElement) => tr.children.filter(isElement).filter((c) => c.tagName === "td" || c.tagName === "th");
  const bodyRows = rows.filter((tr) => cellsOf(tr).some((c) => c.tagName === "td"));
  if (bodyRows.length === 0) return;
  const width = Math.max(...rows.map((r) => cellsOf(r).length));
  for (let col = 0; col < width; col++) {
    const numeric = bodyRows.every((tr) => {
      const cell = cellsOf(tr)[col];
      return cell && NUMERIC_CELL.test(textOf(cell).trim());
    });
    if (numeric) rows.forEach((tr) => cellsOf(tr)[col] && addClass(cellsOf(tr)[col], "num"));
  }
}

const KEYWORDS = new Set(
  (
    "const let var function return if else for while import from export class new await async def lambda in is not and or " +
    "select from where group by order having join left right inner outer on as insert into values update set delete create table " +
    "with limit distinct count sum avg min max case when then end SELECT FROM WHERE GROUP BY ORDER HAVING JOIN LEFT RIGHT INNER ON AS " +
    "INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE WITH LIMIT DISTINCT COUNT SUM AVG MIN MAX CASE WHEN THEN END AND OR NOT"
  ).split(" "),
);
const LITERALS = new Set(["true", "false", "null", "undefined", "None", "True", "False", "NULL"]);

/** Prosty, wspólny dla JS/JSON/Python/SQL tokenizator — wystarczy do czytelnego kolorowania na slajdzie. */
export function tokenize(code: string, lang = ""): { cls?: string; text: string }[] {
  const lineComment = lang === "python" || lang === "py" || lang === "sh" || lang === "bash" ? "#" : lang === "sql" ? "--" : "//";
  const re = new RegExp(
    [
      `(${lineComment.replace(/[/-]/g, "\\$&")}[^\\n]*)`, // 1 komentarz
      `("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)`, // 2 łańcuch
      `(\\b\\d+(?:\\.\\d+)?\\b)`, // 3 liczba
      `([A-Za-z_$][\\w$]*)(?=\\s*:(?!:))`, // 4 klucz
      `([A-Za-z_$][\\w$]*)`, // 5 identyfikator
      `([{}()\\[\\].,;:=])`, // 6 interpunkcja
    ].join("|"),
    "g",
  );
  const out: { cls?: string; text: string }[] = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    if (m.index! > last) out.push({ text: code.slice(last, m.index) });
    const [text, comment, str, num, key, ident, punct] = m;
    const cls = comment
      ? "c"
      : str
        ? /^\s*:/.test(code.slice(m.index! + text.length))
          ? "k" // klucz JSON w cudzysłowie
          : "s"
        : num
          ? "n"
          : key
            ? "k"
            : ident
              ? LITERALS.has(ident)
                ? "n"
                : KEYWORDS.has(ident)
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

function decorateCode(pre: HastElement) {
  const code = pre.children.find((c): c is HastElement => isElement(c) && c.tagName === "code");
  if (!code) return;
  const lang = classesOf(code).find((c) => c.startsWith("language-"))?.slice("language-".length) ?? "";
  const text = textOf(code).replace(/\n$/, "");
  addClass(pre, "uni-code");
  if (text.split("\n").length > 12) addClass(pre, "uni-code--dense");
  code.children = tokenize(text, lang).map((t) =>
    t.cls
      ? { type: "element", tagName: "span", properties: { className: [t.cls] }, children: [{ type: "text", value: t.text }] }
      : { type: "text", value: t.text },
  );
}

function walk(node: HastNode, insideList: boolean) {
  if (!isElement(node)) {
    (node as { children?: HastNode[] }).children?.forEach((c) => walk(c, insideList));
    return;
  }
  if ((node.tagName === "ul" || node.tagName === "ol") && !insideList && !classesOf(node).length) {
    addClass(node, "uni-list", ...(node.tagName === "ol" ? ["uni-list--num"] : []));
  }
  if (node.tagName === "table") decorateTable(node);
  if (node.tagName === "pre") decorateCode(node);
  const nextInside = insideList || node.tagName === "li";
  node.children.forEach((c) => walk(c, nextInside));
}

export default function rehypeUni() {
  return (tree: HastNode) => walk(tree, false);
}
