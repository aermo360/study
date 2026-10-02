/**
 * Dokument dla podglądu strony w <iframe srcdoc> (CodeDemo, Browser, piaskownica).
 * Nie dokładamy żadnych własnych stylów: podgląd ma wyglądać dokładnie tak, jak ten sam kod w przeglądarce.
 */

/** Podgląd działa bez `allow-same-origin` i bez skryptów — kod studenta nie sięgnie do aplikacji ani sesji panelu. */
export const DEMO_SANDBOX = "";

/** Mała strona przykładowa: względne adresy w demach (`img/gory.jpg`, `kontakt.html`) trafiają do jej plików. */
export const DEMO_BASE = "/materialy/html-css/demo/";

/** Identyfikator dema w adresie piaskownicy: /piaskownica/<deck>/<id>. */
export const DEMO_ID_RE = /^[a-z0-9-]+$/;

const FULL_DOCUMENT = /^\s*(?:<!doctype|<html[\s>])/i;
/** Adres względny: nie zaczyna się od schematu (https:, mailto:, data:), ukośnika, # ani ?. */
const RELATIVE = /^(?![a-z][a-z0-9+.-]*:|[/#?])./i;

const join = (base: string, url: string) => (RELATIVE.test(url) ? base + url : url);

/**
 * Przepisuje względne adresy w `src`, `href` i `url(…)` na ścieżki w folderze `base`.
 * Znacznik <base> tu nie zadziała: ramka bez `allow-same-origin` ma „pusty” origin, a nagłówek CSP aplikacji
 * (`base-uri 'self'`) dotyczy też dokumentu srcdoc — przeglądarka po cichu ignoruje wtedy <base>.
 */
export function rebaseUrls(code: string, base: string): string {
  return code
    .replace(/(\s(?:src|href)\s*=\s*)(["'])([^"']*)\2/gi, (_, attr: string, q: string, url: string) => `${attr}${q}${join(base, url)}${q}`)
    .replace(/url\(\s*(["']?)([^"')]*)\1\s*\)/gi, (_, q: string, url: string) => `url(${q}${join(base, url.trim())}${q})`);
}

/**
 * Dokument do <iframe srcdoc>. `base` = folder, do którego trafiają adresy względne w kodzie
 * (`null` = bez zmian, np. plik do pobrania: tam adresy mają działać w folderze studenta).
 */
export function buildSrcDoc({ html, css = "", base = DEMO_BASE }: { html: string; css?: string; base?: string | null }): string {
  const page = base ? rebaseUrls(html, base) : html;
  const sheet = base ? rebaseUrls(css, base) : css;
  const style = sheet.trim() ? `<style>\n${sheet}\n</style>` : "";

  if (!FULL_DOCUMENT.test(page)) {
    return `<!DOCTYPE html>\n<html lang="pl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n${style}\n</head>\n<body>\n${page}\n</body>\n</html>`;
  }
  if (!style) return page;

  // Pełny dokument zostaje taki, jak go napisano; dokładamy tylko arkusz z osobnego bloku CSS.
  if (/<\/head>/i.test(page)) return page.replace(/<\/head>/i, `${style}\n</head>`);
  if (/<html[\s>]/i.test(page)) return page.replace(/<html(\s[^>]*)?>/i, (m) => `${m}\n<head>${style}</head>`);
  return page.replace(/<!doctype[^>]*>/i, (m) => `${m}\n${style}`);
}

/** Ta sama strona bez wyglądu: usuwa podpięte arkusze, bloki <style> i atrybuty style. */
export function stripStyles(html: string): string {
  return html
    .replace(/<link\b[^>]*rel\s*=\s*["']?stylesheet["']?[^>]*>\s*/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>\s*/gi, "")
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, "");
}

/** Skrót źródła startowego: po zmianie dema na slajdzie piaskownica wie, że zapisany szkic jest stary. */
export function hashSource(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
