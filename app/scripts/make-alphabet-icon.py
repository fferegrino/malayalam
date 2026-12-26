"""Draws the Alphabet tab icons (the ക glyph) from Noto Sans Malayalam.

  python3 app/scripts/make-alphabet-icon.py

alphabet.svg is ക in Regular; alphabet-filled.svg is ക in ExtraBold, for when
the tab is selected. Needs fonttools.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

APP = Path(__file__).resolve().parent.parent
FONTS = APP / 'node_modules/@expo-google-fonts/noto-sans-malayalam'
OUT = APP / 'assets/tab-icons'
SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"'


def glyph_path(weight, size, cx=12, cy=12):
    """ക as SVG path data, fitted in a `size` square centred on (cx, cy)."""
    font = TTFont(FONTS / weight / f'NotoSansMalayalam_{weight}.ttf')
    glyphs = font.getGlyphSet()
    glyph = glyphs[font.getBestCmap()[ord('ക')]]
    bp = BoundsPen(glyphs)
    glyph.draw(bp)
    x0, y0, x1, y1 = bp.bounds
    s = size / max(x1 - x0, y1 - y0)
    # Font units are y-up; flip into SVG's y-down space and centre.
    dx = cx - (x0 + x1) / 2 * s
    dy = cy + (y0 + y1) / 2 * s
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    glyph.draw(TransformPen(pen, (s, 0, 0, -s, dx, dy)))
    return pen.getCommands()


# Fitted in a 20-unit square, leaving the usual 2px padding. Selection shows as
# a heavier weight, since a letter has no natural outline/filled pair.
outline = f'{SVG}><path fill="currentColor" d="{glyph_path("400Regular", 20)}"/></svg>\n'
filled = f'{SVG}><path fill="currentColor" d="{glyph_path("800ExtraBold", 20)}"/></svg>\n'

(OUT / 'alphabet.svg').write_text(outline)
(OUT / 'alphabet-filled.svg').write_text(filled)
print('wrote', OUT / 'alphabet.svg', 'and', OUT / 'alphabet-filled.svg')
