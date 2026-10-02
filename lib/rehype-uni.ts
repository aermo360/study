/**
 * Rehype plugin: zwykły Markdown w slajdach dostaje klasy projektu z app/uni-slides.css.
 * - listy najwyższego poziomu → .uni-list (numerowane: .uni-list--num),
 * - tabele → .uni-table, kolumny liczbowe → .num,
 * - bloki kodu → pre.uni-code (+ --dense od 13 linii) z kolorowaniem z lib/highlight.ts;
 *   meta bloku `title="index.html"` → podpis z nazwą pliku (data-title),
 * - <CodeDemo>: surowe źródło bloków html/css trafia do propsów `html` i `css` (MDX blokuje wyrażenia JS,
 *   więc komponent nie dostałby kodu inaczej niż jako napis).
 */

import { tokenize } from "./highlight";

export { tokenize };

type HastText = { type: "text"; value: string };
type HastElement = {
  type: "element";
  tagName: string;
  properties?: Record<string, unknown>;
  data?: { meta?: string | null };
  children: HastNode[];
};
type MdxAttribute = { type: string; name?: string; value?: unknown };
type MdxJsxElement = { type: "mdxJsxFlowElement"; name: string | null; attributes: MdxAttribute[]; children: HastNode[] };
type HastNode = HastText | HastElement | MdxJsxElement | { type: string; children?: HastNode[] };

/** Źródło jednego <CodeDemo>: to samo trafia na slajd i do piaskownicy (lib/demos.ts). */
export type DemoSource = { id?: string; title?: string; html: string; css: string };
export type RehypeUniOptions = { onDemo?: (demo: DemoSource) => void };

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

const codeOf = (pre: HastElement) => pre.children.find((c): c is HastElement => isElement(c) && c.tagName === "code");
const langOf = (code: HastElement) => classesOf(code).find((c) => c.startsWith("language-"))?.slice("language-".length) ?? "";

function decorateCode(pre: HastElement) {
  const code = codeOf(pre);
  if (!code) return;
  const lang = langOf(code);
  const text = textOf(code).replace(/\n$/, "");
  addClass(pre, "uni-code");
  pre.properties ??= {};
  if (lang) pre.properties.dataLang = lang;
  const title = /title="([^"]*)"/.exec(code.data?.meta ?? "")?.[1];
  if (title) pre.properties.dataTitle = title;
  if (text.split("\n").length > 12) addClass(pre, "uni-code--dense");
  code.children = tokenize(text, lang).map((t) =>
    t.cls
      ? { type: "element", tagName: "span", properties: { className: [t.cls] }, children: [{ type: "text", value: t.text }] }
      : { type: "text", value: t.text },
  );
}

const isCodeDemo = (n: HastNode): n is MdxJsxElement => n.type === "mdxJsxFlowElement" && (n as MdxJsxElement).name === "CodeDemo";

/** Skleja bloki html i css z wnętrza <CodeDemo> i dopisuje je jako atrybuty-napisy. */
function injectDemoSource(node: MdxJsxElement, onDemo?: (demo: DemoSource) => void) {
  const source = { html: [] as string[], css: [] as string[] };
  for (const child of node.children) {
    if (!isElement(child) || child.tagName !== "pre") continue;
    const code = codeOf(child);
    const lang = code ? langOf(code) : "";
    if (code && (lang === "html" || lang === "css")) source[lang].push(textOf(code).replace(/\n$/, ""));
  }
  const html = source.html.join("\n");
  const css = source.css.join("\n");
  const attr = (name: string) => {
    const value = node.attributes.find((a) => a.name === name)?.value;
    return typeof value === "string" ? value : undefined;
  };
  node.attributes = node.attributes.filter((a) => a.name !== "html" && a.name !== "css");
  node.attributes.push({ type: "mdxJsxAttribute", name: "html", value: html }, { type: "mdxJsxAttribute", name: "css", value: css });
  onDemo?.({ id: attr("id"), title: attr("title"), html, css });
}

function walk(node: HastNode, insideList: boolean, options: RehypeUniOptions) {
  if (!isElement(node)) {
    if (isCodeDemo(node)) injectDemoSource(node, options.onDemo);
    (node as { children?: HastNode[] }).children?.forEach((c) => walk(c, insideList, options));
    return;
  }
  if ((node.tagName === "ul" || node.tagName === "ol") && !insideList && !classesOf(node).length) {
    addClass(node, "uni-list", ...(node.tagName === "ol" ? ["uni-list--num"] : []));
  }
  if (node.tagName === "table") decorateTable(node);
  if (node.tagName === "pre") decorateCode(node);
  const nextInside = insideList || node.tagName === "li";
  node.children.forEach((c) => walk(c, nextInside, options));
}

export default function rehypeUni(options: RehypeUniOptions = {}) {
  return (tree: HastNode) => walk(tree, false, options);
}
