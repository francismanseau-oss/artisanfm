#!/usr/bin/env python3
"""Génère og-artisan-fm-spirale.png (1200×630) depuis logo-spirale.png + identité site."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SPIRALE = ROOT / "assets" / "brand" / "logo-spirale.png"
OUT = ROOT / "assets" / "brand" / "og-artisan-fm-spirale.png"

W, H = 1200, 630
SABLE = (247, 243, 235)  # --sable
CREME = (255, 253, 249)  # --creme
AUBERGINE = (54, 29, 50)  # --marine / Artisan
ACCENT = (117, 59, 107)  # --cyan / FM + tagline
BORDURE = (231, 219, 226)


def make_background() -> Image.Image:
    img = Image.new("RGB", (W, H), SABLE)
    px = img.load()
    for y in range(H):
        t = y / (H - 1)
        r = int(SABLE[0] * (1 - t) + CREME[0] * t)
        g = int(SABLE[1] * (1 - t) + CREME[1] * t)
        b = int(SABLE[2] * (1 - t) + CREME[2] * t)
        for x in range(W):
            # léger voile plus clair au centre
            cx = abs(x - W / 2) / (W / 2)
            lift = int(8 * (1 - cx) * (1 - abs(t - 0.45) * 1.4))
            px[x, y] = (
                min(255, r + lift),
                min(255, g + lift),
                min(255, b + lift),
            )
    return img


def spirale_on_transparent(src: Image.Image) -> Image.Image:
    """Conserve la spirale ; rend le fond noir (ou quasi) transparent."""
    im = src.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            # fond noir du fichier spirale
            if r < 18 and g < 18 and b < 18:
                px[x, y] = (0, 0, 0, 0)
    return im


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = []
    if bold:
        candidates += [
            r"C:\Windows\Fonts\segoeuib.ttf",
            r"C:\Windows\Fonts\arialbd.ttf",
            r"C:\Windows\Fonts\calibrib.ttf",
        ]
    candidates += [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\calibri.ttf",
    ]
    for path in candidates:
        p = Path(path)
        if p.is_file():
            return ImageFont.truetype(str(p), size=size)
    return ImageFont.load_default()


def main() -> None:
    canvas = make_background().convert("RGBA")
    draw = ImageDraw.Draw(canvas)

    # Cadre doux (carte)
    margin = 48
    draw.rounded_rectangle(
        [margin, margin, W - margin, H - margin],
        radius=28,
        fill=(*CREME, 245),
        outline=(*BORDURE, 255),
        width=2,
    )

    spirale = spirale_on_transparent(Image.open(SPIRALE))
    mark_size = 320
    spirale = spirale.resize((mark_size, mark_size), Image.Resampling.LANCZOS)

    mark_x = 110
    mark_y = (H - mark_size) // 2
    canvas.alpha_composite(spirale, (mark_x, mark_y))

    text_left = mark_x + mark_size + 48
    font_artisan = load_font(72, bold=True)
    font_fm = load_font(72, bold=True)
    font_tag = load_font(28, bold=False)

    artisan = "Artisan"
    fm = "FM"
    tagline = "L'artisan du numérique"

    # Mesure pour centrer verticalement le bloc texte
    a_box = draw.textbbox((0, 0), artisan, font=font_artisan)
    f_box = draw.textbbox((0, 0), fm, font=font_fm)
    t_box = draw.textbbox((0, 0), tagline, font=font_tag)
    word_h = a_box[3] - a_box[1]
    tag_h = t_box[3] - t_box[1]
    gap = 18
    block_h = word_h + gap + tag_h
    text_top = (H - block_h) // 2 - 6

    draw.text((text_left, text_top), artisan, font=font_artisan, fill=AUBERGINE)
    artisan_w = a_box[2] - a_box[0]
    draw.text(
        (text_left + artisan_w + 10, text_top),
        fm,
        font=font_fm,
        fill=ACCENT,
    )

    # Lignes discrètes autour de la signature
    tag_y = text_top + word_h + gap
    tag_w = t_box[2] - t_box[0]
    line_y = tag_y + tag_h // 2
    line_pad = 18
    line_len = 36
    draw.line(
        [
            (text_left, line_y),
            (text_left + line_len, line_y),
        ],
        fill=ACCENT,
        width=2,
    )
    draw.text((text_left + line_len + line_pad, tag_y), tagline, font=font_tag, fill=ACCENT)
    draw.line(
        [
            (text_left + line_len + line_pad + tag_w + line_pad, line_y),
            (text_left + line_len + line_pad + tag_w + line_pad + line_len, line_y),
        ],
        fill=ACCENT,
        width=2,
    )

    rgb = canvas.convert("RGB")
    rgb.save(OUT, format="PNG", optimize=True)
    print(f"Wrote {OUT} ({OUT.stat().st_size} bytes) {rgb.size}")


if __name__ == "__main__":
    main()
