import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PACKS, sourceHash } from "../scripts/pack-materials.mjs";

const ROOT = path.join(process.cwd(), "public/materialy/html-css");

describe("materials", () => {
  // Archiwum zip jest w repo; po zmianie plików źródłowych trzeba je spakować od nowa: npm run materials:pack.
  it("zip archives match their source files", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8")) as Record<string, string>;
    for (const [zip, files] of Object.entries(PACKS as Record<string, string[]>)) {
      expect(fs.existsSync(path.join(ROOT, zip)), `brak ${zip}`).toBe(true);
      expect(manifest[zip], `${zip}: uruchom npm run materials:pack`).toBe(sourceHash(files));
    }
  });

  // Rozwiązania zadań są w rozwiazania/ (poza obrazem Dockera). Nic takiego nie może trafić do public/.
  it("serves no solutions publicly", () => {
    const all = fs.readdirSync(path.join(process.cwd(), "public"), { recursive: true }) as string[];
    expect(all.filter((p) => /rozwiaz|solution|klucz/i.test(p))).toEqual([]);
  });
});
