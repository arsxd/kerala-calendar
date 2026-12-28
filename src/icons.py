"""Draw the app icon. Run: uv run --with fonttools --with brotli src/icons.py [out_dir]"""
import sys
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT = "node_modules/@fontsource-variable/anek-malayalam/files/anek-malayalam-malayalam-standard-normal.woff2"
RED, PAPER, INK, GOLD = "#b3221a", "#fbf8ef", "#1f1b16", "#c99a2e"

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


def leaf():
    """Tear-off calendar page with a kasavu border, on red."""
    return RED, (f'<rect x="84" y="86" width="344" height="340" rx="34" fill="{PAPER}"/>'
                 f'<path d="M84 160v-40q0-34 34-34h276q34 0 34 34v40z" fill="{INK}"/>'
                 f'<circle cx="170" cy="123" r="17" fill="{PAPER}"/><circle cx="342" cy="123" r="17" fill="{PAPER}"/>'
                 + letter(256, 268, 236, RED)
                 + f'<path d="M84 364h344" stroke="{GOLD}" stroke-width="22"/><path d="M84 390h344" stroke="{GOLD}" stroke-width="8"/>')


def kasavu():
    """Large letter with the double gold border of a kasavu saree."""
    return RED, (letter(256, 226, 330, PAPER)
                 + f'<path d="M91 370h330" stroke="{GOLD}" stroke-width="30"/><path d="M91 410h330" stroke="{GOLD}" stroke-width="12"/>')


def paper():
    """Cream page, red letter."""
    return PAPER, (f'<rect x="96" y="92" width="320" height="50" rx="14" fill="{INK}"/>' + letter(256, 284, 310, RED))


def svg(design, scale, corner):
    bg, art = design()
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{corner}" fill="{bg}"/>'
            f'<g transform="translate(256 256) scale({scale}) translate(-256 -256)">{art}</g></svg>\n')


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "."
    for design in (leaf, kasavu, paper):
        n = design.__name__
        open(f"{out}/{n}-any.svg", "w").write(svg(design, 1.08, 112))
        open(f"{out}/{n}-mask.svg", "w").write(svg(design, 0.8, 0))
        open(f"{out}/{n}-square.svg", "w").write(svg(design, 1.02, 0))
        open(f"{out}/{n}-foreground.svg", "w").write(svg(design, 0.74, 0))
