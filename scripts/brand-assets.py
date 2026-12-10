"""Regenerates the brand files in public/ from the Waves pixel icon (public/waves.svg) and the Monocraft display font.

    python scripts/brand-assets.py            # needs: pip install pillow fonttools brotli

Writes og.png (1200x630 social preview), favicon.svg (runs merged into one path per colour), favicon-32.png,
apple-touch-icon.png and the manifest icons (plain and maskable: the maskable one keeps the picture inside the 80 % safe circle). Everything is drawn without anti-aliasing on whole-pixel scales, in the
A2 "Deep sea" palette (flat bands, one waterline). The outputs are committed; run this only when the icon or palette changes.
"""
import io
import re
from collections import defaultdict
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'

BG, BAND, WATERLINE, TEXT, MUTED = '#08192b', '#0a2440', '#7fdffe', '#e8f1f8', '#a9bdd0'

svg = (PUBLIC / 'waves.svg').read_text()
W, H = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
rects = [(int(x), int(y), int(w), int(h), c) for x, y, w, h, c in re.findall(
    r'<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#\w+)"', svg)]


def icon(scale: int) -> Image.Image:
    im = Image.new('RGBA', (W * scale, H * scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x, y, w, h, c in rects:
        d.rectangle([x * scale, y * scale, (x + w) * scale - 1, (y + h) * scale - 1], fill=c)
    return im


def on_square(size: int, scale: int, background: str | None) -> Image.Image:
    im = Image.new('RGBA', (size, size), background or (0, 0, 0, 0))
    art = icon(scale)
    im.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return im


font_file = TTFont(ROOT / 'src/fonts/monocraft-400.woff2')
font_file.flavor = None
buf = io.BytesIO()
font_file.save(buf)


def monocraft(px: int) -> ImageFont.FreeTypeFont:
    buf.seek(0)
    return ImageFont.truetype(buf, px)


def og() -> Image.Image:
    im = Image.new('RGB', (1200, 630), BG)
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    d.rectangle([0, 520, 1199, 629], fill=BAND)
    d.rectangle([0, 516, 1199, 519], fill=WATERLINE)
    art = icon(12)
    im.paste(art, (96, 140), art)
    d.text((440, 150), 'Aquatic Docs', font=monocraft(72), fill=TEXT)
    d.text((440, 262), 'Minecraft plugin', font=monocraft(36), fill=MUTED)
    d.text((440, 312), 'documentation', font=monocraft(36), fill=MUTED)
    d.text((96, 556), 'docs.aquatic.gg', font=monocraft(27), fill=WATERLINE)
    return im


def favicon_svg() -> str:
    by_color = defaultdict(list)
    for x, y, w, h, c in rects:
        by_color[c.lower()].append(f'M{x} {y}h{w}v{h}h-{w}z')
    paths = ''.join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in by_color.items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges">{paths}</svg>\n'


og().save(PUBLIC / 'og.png', optimize=True)
(PUBLIC / 'favicon.svg').write_text(favicon_svg())
on_square(32, 1, None).save(PUBLIC / 'favicon-32.png', optimize=True)
on_square(180, 7, BG).save(PUBLIC / 'apple-touch-icon.png', optimize=True)
on_square(192, 8, BG).save(PUBLIC / 'icon-192.png', optimize=True)
on_square(512, 21, BG).save(PUBLIC / 'icon-512.png', optimize=True)
# 24 x 21 at 14x is 336 x 294 px, inside the 410 px safe circle of 512; the background bleeds to the edge for any mask.
on_square(512, 14, BG).save(PUBLIC / 'icon-maskable-512.png', optimize=True)
