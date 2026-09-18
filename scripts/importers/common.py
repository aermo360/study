"""Wspólne narzędzia importu: slug, escapowanie MDX, zapis decka."""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DECKS_DIR = ROOT / "content" / "decks"
PUBLIC_DECKS_DIR = ROOT / "public" / "decks"


def slugify(value: str) -> str:
    value = value.replace("ł", "l").replace("Ł", "L")
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value).strip("-").lower()
    return value or "prezentacja"


def escape_mdx(text: str) -> str:
    """Tekst z prezentacji nie może być interpretowany jako JSX/wyrażenie MDX."""
    text = text.replace("\\", "\\\\")
    text = text.replace("{", "\\{").replace("}", "\\}")
    text = text.replace("<", "&lt;").replace(">", "&gt;")
    # Znaki, które na początku linii zmieniłyby znaczenie w Markdown.
    text = re.sub(r"^(\s*)([#>]|\d+\.|[-*+]\s)", lambda m: m.group(1) + "\\" + m.group(2), text)
    return text


def escape_attr(text: str) -> str:
    return text.replace("\\", "\\\\").replace('"', '\\"').replace("{", "").replace("}", "")


@dataclass
class Slide:
    title: str | None = None
    layout: str = "content"  # title | section | content | image
    blocks: list[str] = field(default_factory=list)  # gotowe fragmenty Markdown
    image: str | None = None  # dla layout == image
    notes: str | None = None

    def to_mdx(self) -> str:
        parts: list[str] = []
        if self.layout == "title":
            parts.append(f'<TitleSlide title="{escape_attr(self.title or "")}" subtitle="{escape_attr(" ".join(self.blocks))}" />')
        elif self.layout == "section":
            parts.append(f'<Section title="{escape_attr(self.title or "")}" />')
        elif self.layout == "image" and self.image:
            if self.title:
                parts.append(f"## {escape_mdx(self.title)}")
            # fit: zrzuty i strony PDF bez przycinania (w projekcie domyślnie jest kadrowanie „cover”)
            parts.append(f'<FullImage src="{self.image}" alt="{escape_attr(self.title or "")}" fit />')
        else:
            if self.title:
                parts.append(f"## {escape_mdx(self.title)}")
            parts.extend(self.blocks)
        if self.notes:
            parts.append(f"<Notes>\n\n{escape_mdx(self.notes)}\n\n</Notes>")
        return "\n\n".join(p for p in parts if p.strip())


def bullets(items: list[tuple[int, str]]) -> str:
    """[(poziom, tekst)] → lista Markdown z wcięciami."""
    return "\n".join(f"{'  ' * level}- {escape_mdx(text)}" for level, text in items if text.strip())


def table(rows: list[list[str]]) -> str:
    if not rows:
        return ""
    width = max(len(r) for r in rows)
    norm = [[escape_mdx(c).replace("|", "\\|").replace("\n", " ") for c in r] + [""] * (width - len(r)) for r in rows]
    lines = ["| " + " | ".join(norm[0]) + " |", "| " + " | ".join(["---"] * width) + " |"]
    lines += ["| " + " | ".join(r) + " |" for r in norm[1:]]
    return "\n".join(lines)


def write_deck(slug: str, title: str, source: str, slides: list[Slide], force: bool) -> Path:
    DECKS_DIR.mkdir(parents=True, exist_ok=True)
    out = DECKS_DIR / f"{slug}.mdx"
    if out.exists() and not force:
        raise SystemExit(f"{out} już istnieje. Użyj --force, żeby nadpisać, albo podaj inny --slug.")
    header = (
        "---\n"
        f'title: "{escape_attr(title)}"\n'
        "status: draft\n"
        f'source: "{escape_attr(source)}"\n'
        "---\n\n"
        "{/* Szkic wygenerowany automatycznie. Przejrzyj, dobierz layouty i usuń status: draft. */}\n\n"
    )
    out.write_text(header + "\n\n---\n\n".join(s.to_mdx() for s in slides) + "\n", encoding="utf-8")
    return out


def assets_dir(slug: str) -> Path:
    d = PUBLIC_DECKS_DIR / slug
    d.mkdir(parents=True, exist_ok=True)
    return d
