"""Import .pptx → szkic MDX (content/decks/<slug>.mdx) + obrazy (public/decks/<slug>/).

Użycie: npm run import:pptx -- plik.pptx [--slug nazwa] [--force]
"""
from __future__ import annotations

import argparse
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE, PP_PLACEHOLDER

from common import Slide, assets_dir, bullets, slugify, table, write_deck

TITLE_TYPES = {PP_PLACEHOLDER.TITLE, PP_PLACEHOLDER.CENTER_TITLE}


def iter_shapes(shapes):
    for shape in shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            yield from iter_shapes(shape.shapes)
        else:
            yield shape


def convert(path: Path, slug: str, force: bool) -> Path:
    prs = Presentation(str(path))
    out_assets = None
    slides: list[Slide] = []
    image_no = 0

    for index, src in enumerate(prs.slides):
        slide = Slide()
        items: list[tuple[int, str]] = []
        images: list[str] = []
        subtitle: list[str] = []

        for shape in iter_shapes(src.shapes):
            if shape.is_placeholder and shape.placeholder_format.type in TITLE_TYPES and shape.has_text_frame:
                slide.title = shape.text_frame.text.strip() or slide.title
                continue
            if shape.is_placeholder and shape.placeholder_format.type == PP_PLACEHOLDER.SUBTITLE and shape.has_text_frame:
                subtitle.append(shape.text_frame.text.strip())
                continue
            if shape.has_text_frame:
                for p in shape.text_frame.paragraphs:
                    text = "".join(r.text for r in p.runs).strip()
                    if text:
                        items.append((p.level, text))
            elif getattr(shape, "has_table", False) and shape.has_table:
                if items:
                    slide.blocks.append(bullets(items))
                    items = []
                rows = [[cell.text.strip() for cell in row.cells] for row in shape.table.rows]
                slide.blocks.append(table(rows))
            elif shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                out_assets = out_assets or assets_dir(slug)
                image_no += 1
                name = f"img-{image_no:03d}.{shape.image.ext}"
                (out_assets / name).write_bytes(shape.image.blob)
                images.append(f"/decks/{slug}/{name}")

        if items:
            slide.blocks.append(bullets(items))

        if src.has_notes_slide:
            notes = src.notes_slide.notes_text_frame.text.strip()
            slide.notes = notes or None

        # Heurystyki layoutu; ostateczny wybór przy redakcji szkicu.
        if index == 0 and slide.title:
            slide.layout = "title"
            slide.blocks = subtitle or ([items[0][1]] if items else [])
        elif images and not slide.blocks:
            slide.layout = "image"
            slide.image = images[0]
            for extra in images[1:]:
                slide.blocks.append(f"![]({extra})")
        elif slide.title and not slide.blocks and not images:
            slide.layout = "section"
        else:
            slide.blocks = subtitle + slide.blocks + [f"![]({img})" for img in images]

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
