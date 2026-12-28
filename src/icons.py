"""Draw the app icon. Run: uv run --with fonttools --with brotli src/icons.py [out_dir]"""
import sys
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT = "node_modules/@fontsource-variable/anek-malayalam/files/anek-malayalam-malayalam-standard-normal.woff2"
RED, PAPER = "#b3221a", "#fbf8ef"

font = instantiateVariableFont(TTFont(FONT), {"wght": 800, "wdth": 100})
glyphs = font.getGlyphSet()
name = font.getBestCmap()[ord("ക")]
pen, box = SVGPathPen(glyphs), BoundsPen(glyphs)
glyphs[name].draw(pen)
glyphs[name].draw(box)
x0, y0, x1, y1 = box.bounds


def letter(cx, cy, width, fill):
    s = width / (x1 - x0)
    return (f'<path fill="{fill}" transform="translate({cx - (x0 + x1) / 2 * s:.1f} {cy + (y0 + y1) / 2 * s:.1f}) '
            f'scale({s:.4f} {-s:.4f})" d="{pen.getCommands()}"/>')


# (header bottom, ring x offset, ring y, ring radius, letter centre y, letter width, corner radius)
# Masked variants pull the art towards the centre so launchers cannot crop it.
VARIANTS = {
    "any": (132, 92, 68, 24, 320, 290, 112),
    "square": (132, 92, 68, 24, 320, 290, 0),
    "mask": (172, 76, 116, 21, 314, 250, 0),
    "foreground": (202, 58, 154, 16, 305, 196, 0),
}


def svg(variant):
    head, dx, ry, r, cy, width, corner = VARIANTS[variant]
    rings = "".join(f'<circle cx="{x}" cy="{ry}" r="{r}" fill="{PAPER}"/>' for x in (256 - dx, 256 + dx))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
            f'<clipPath id="c"><rect width="512" height="512" rx="{corner}"/></clipPath><g clip-path="url(#c)">'
            f'<rect width="512" height="512" fill="{PAPER}"/><rect width="512" height="{head}" fill="{RED}"/>'
            f'{rings}{letter(256, cy, width, RED)}</g></svg>\n')


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "."
    for variant in VARIANTS:
        open(f"{out}/{variant}.svg", "w").write(svg(variant))
