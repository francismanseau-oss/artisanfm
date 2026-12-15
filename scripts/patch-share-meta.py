#!/usr/bin/env python3
"""Harmonise OG/Twitter/favicon sur les pages publiques (UTF-8)."""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
V = "brand-share-1"
OG = f"https://artisanfm.ca/assets/brand/og-artisan-fm-spirale.png?v={V}"
ALT = "Artisan FM — L'artisan du numérique"

PUBLIC = [
    ROOT / "index.html",
    ROOT / "a-propos" / "index.html",
    ROOT / "contact" / "index.html",
    ROOT / "evaluation" / "index.html",
    ROOT / "politique-confidentialite" / "index.html",
    ROOT / "realisations" / "index.html",
    ROOT / "services" / "departements" / "index.html",
]
PUBLIC += sorted((ROOT / "services" / "departements").glob("*/index.html"))


def patch(text: str, is_home: bool) -> str:
    text = re.sub(
        r"https://artisanfm\.ca/assets/brand/og-artisan-fm\.png\?v=[^\s\"]+",
        OG,
        text,
    )
    if "og:image:type" not in text:
        text = text.replace(
            '<meta property="og:image:height" content="630">',
            '<meta property="og:image:height" content="630">\n'
            '    <meta property="og:image:type" content="image/png">',
        )
    text = re.sub(
        r'(<meta property="og:image:alt" content=")[^"]*(">)',
        rf"\1{ALT}\2",
        text,
    )
    text = re.sub(r"(favicon\.(?:ico|png)\?v=)[^\s\"]+", rf"\1{V}", text)
    text = re.sub(r"(apple-touch-icon\.png\?v=)[^\s\"]+", rf"\1{V}", text)
    text = re.sub(r"(logo-spirale\.png\?v=)[^\s\"]+", rf"\1{V}", text)

    if is_home and 'href="/favicon.ico"' not in text:
        needle = f'<link rel="apple-touch-icon" href="assets/brand/apple-touch-icon.png?v={V}">'
        insert = (
            needle
            + "\n"
            + '    <link rel="icon" href="/favicon.ico" sizes="any">\n'
            + '    <link rel="apple-touch-icon" href="/apple-touch-icon.png">'
        )
        if needle in text:
            text = text.replace(needle, insert, 1)
    return text


def main() -> None:
    seen = set()
    for path in PUBLIC:
        path = path.resolve()
        if path in seen or not path.is_file():
            continue
        seen.add(path)
        raw = path.read_text(encoding="utf-8")
        new = patch(raw, is_home=(path.name == "index.html" and path.parent == ROOT))
        if new != raw:
            path.write_text(new, encoding="utf-8", newline="\n")
            print(f"OK {path.relative_to(ROOT)}")
        else:
            print(f"NOCHANGE {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
