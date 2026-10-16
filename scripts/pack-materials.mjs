// Pakuje materiały dla studentów do plików zip w public/materialy/html-css/ i zapisuje manifest ze skrótami źródeł.
// Uruchom po każdej zmianie plików źródłowych: npm run materials:pack (test lib/materials.test.ts pilnuje zgodności).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "public/materialy/html-css");

/** Nazwa archiwum → pliki źródłowe (ścieżki względem public/materialy/html-css). */
export const PACKS = {
  "zdjecia.zip": ["demo/img/gory.jpg", "demo/img/morze.jpg", "demo/img/kawa.jpg"],
  "api-start.zip": ["api/kurs.html", "api/pogoda.html", "api/formularz.html"],
};

export function sourceHash(files) {
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update(readFileSync(path.join(ROOT, file)));
  return hash.digest("hex");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const manifest = {};
  for (const [zip, files] of Object.entries(PACKS)) {
    const out = path.join(ROOT, zip);
    rmSync(out, { force: true });
    // -j: bez folderów w archiwum, -X: bez metadanych systemu, żeby archiwum było powtarzalne.
    execFileSync("zip", ["-q", "-j", "-X", out, ...files.map((f) => path.join(ROOT, f))]);
    manifest[zip] = sourceHash(files);
    console.log(`${zip}: ${files.length} plików`);
  }
  writeFileSync(path.join(ROOT, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}
