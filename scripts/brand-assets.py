"""Regenerates the brand files in public/ from the Aquatic pixel emblem (public/aquatic.svg), its 16 px drawing
(public/favicon.svg) and the Monocraft display font.

    node scripts/build-icons.mjs              # scripts/icons/aquatic*.txt -> public/aquatic.svg, public/favicon.svg
    python scripts/brand-assets.py            # needs: pip install pillow fonttools brotli

Writes favicon-32.png and favicon.ico (16/32/48) from the small drawing, apple-touch-icon.png, the manifest icons
(the emblem on a solid tile; the maskable one keeps it inside the 80 % safe circle) and og.png (1200x630 social
preview, the emblem beside the site name) from the emblem. Everything is drawn without anti-aliasing on whole-pixel scales, in the A2 "Deep sea"
palette (flat bands, one waterline). The outputs are committed; run this only when the emblem or palette changes.
"""
import io
import re
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'

BG, BAND, WATERLINE, TEXT, MUTED = '#08192b', '#0a2440', '#7fdffe', '#e8f1f8', '#a9bdd0'



class Art:
    """A pixel drawing written by build-icons.mjs: one path per colour, one 1 px high run per sub-path."""

    def __init__(self, name: str):
        svg = (PUBLIC / name).read_text()
        self.w, self.h = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
        self.runs = [(int(x), int(y), int(w), c) for c, d in re.findall(r'<path fill="(#\w+)" d="([^"]+)"', svg)
                     for x, y, w in re.findall(r'M(\d+) (\d+)h(\d+)v1h-\d+z', d)]

    def at(self, scale: int) -> Image.Image:
        im = Image.new('RGBA', (self.w * scale, self.h * scale), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for x, y, w, c in self.runs:
            d.rectangle([x * scale, y * scale, (x + w) * scale - 1, (y + 1) * scale - 1], fill=c)
        return im


emblem, small = Art('aquatic.svg'), Art('favicon.svg')


def on_square(size: int, art: Image.Image, background: str | None) -> Image.Image:
    im = Image.new('RGBA', (size, size), background or (0, 0, 0, 0))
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
    art = emblem.at(12)
    # one empty pixel around the drop: 84 puts its edge above the address at 96
    im.paste(art, (84, 159), art)
    d.text((440, 150), 'Aquatic Docs', font=monocraft(72), fill=TEXT)
    d.text((440, 262), 'Minecraft plugin', font=monocraft(36), fill=MUTED)
    d.text((440, 312), 'documentation', font=monocraft(36), fill=MUTED)
    d.text((96, 556), 'docs.aquatic.gg', font=monocraft(27), fill=WATERLINE)
    return im


og().save(PUBLIC / 'og.png', optimize=True)
# The small drawing is 16 x 16: 1x, 2x and 3x fill the 16, 32 and 48 px icons exactly.
on_square(32, small.at(2), None).save(PUBLIC / 'favicon-32.png', optimize=True)
ico = [on_square(16 * s, small.at(s), None) for s in (1, 2, 3)]
ico[2].save(PUBLIC / 'favicon.ico', format='ICO', sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
on_square(180, emblem.at(6), BG).save(PUBLIC / 'apple-touch-icon.png', optimize=True)
on_square(192, emblem.at(6), BG).save(PUBLIC / 'icon-192.png', optimize=True)
on_square(512, emblem.at(16), BG).save(PUBLIC / 'icon-512.png', optimize=True)
# The drop's farthest corner is 13.5 px from its centre: at 13x that is 175 px, inside the 205 px radius of the safe circle of 512; the background bleeds to the edge for any mask.
on_square(512, emblem.at(13), BG).save(PUBLIC / 'icon-maskable-512.png', optimize=True)
