"""Import PDF → szkic MDX. Strony z czytelnym tekstem stają się slajdami tekstowymi,
strony bez tekstu (skany, grafiki) trafiają jako obraz całej strony.

Użycie: npm run import:pdf -- plik.pdf [--slug nazwa] [--force]
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

import pymupdf

from common import Slide, assets_dir, bullets, escape_mdx, slugify, write_deck

# Punktory, w tym znaki z fontów Symbol/Wingdings (U+F0B7, U+F0A7, U+F0D8) z eksportu PowerPointa.
BULLET_RE = re.compile(r"^\s*([•·▪◦●■►➢✓\uf0b7\uf0a7\uf0d8\uf076\-–*]|\d+[.)])\s+")
MIN_TEXT_CHARS = 25  # poniżej tego strona traktowana jako graficzna


def page_lines(page) -> list[tuple[float, str]]:
    """[(rozmiar czcionki, tekst linii)] w kolejności czytania."""
    lines: list[tuple[float, str]] = []
    data = page.get_text("dict", sort=True)
    for block in data["blocks"]:
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line["spans"]).strip()
            if text:
                size = max(span["size"] for span in line["spans"])
                lines.append((size, text))
    return lines


def convert(path: Path, slug: str, force: bool) -> Path:
    doc = pymupdf.open(str(path))
    slides: list[Slide] = []
    out_assets = None

    for index, page in enumerate(doc):
        lines = page_lines(page)
        total = sum(len(t) for _, t in lines)
        slide = Slide()

        if total < MIN_TEXT_CHARS:
            out_assets = out_assets or assets_dir(slug)
            name = f"page-{index + 1:03d}.png"
            zoom = 1600 / page.rect.width
            page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).save(out_assets / name)
            slide.layout = "image"
            slide.image = f"/decks/{slug}/{name}"
            slide.title = lines[0][1] if lines else None
            slides.append(slide)
            continue

        # Tytuł = linie z największą czcionką na początku strony.
        max_size = max(size for size, _ in lines)
        title_parts = []
        rest = list(lines)
        while rest and rest[0][0] >= max_size - 0.5:
            title_parts.append(rest.pop(0)[1])
        slide.title = " ".join(title_parts) or None

        items: list[tuple[int, str]] = []
        paragraphs: list[str] = []
        for _, text in rest:
            if BULLET_RE.match(text):
                items.append((0, BULLET_RE.sub("", text)))
            elif items:
                # kontynuacja poprzedniego punktu (złamana linia)
                level, prev = items[-1]
                items[-1] = (level, f"{prev} {text}")
            else:
                paragraphs.append(escape_mdx(text))
        if paragraphs:
            slide.blocks.append(" ".join(paragraphs))
        if items:
            slide.blocks.append(bullets(items))

        if index == 0:
            slide.layout = "title"
            slide.blocks = [" ".join(t for _, t in rest)[:160]] if rest else []
        elif not slide.blocks:
            slide.layout = "section"
        slides.append(slide)

    title = next((s.title for s in slides if s.title), path.stem)
    return write_deck(slug, title, path.name, slides, force)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--slug")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    out = convert(args.file, args.slug or slugify(args.file.stem), args.force)
    print(out)


if __name__ == "__main__":
    main()
