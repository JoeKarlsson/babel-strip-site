"""Traces '[Babel Strip]' from the site's own font into src/lib/wordmark-glyphs.mjs, so the wordmark is drawn as
shapes: as live text, Linux Chromium drew it about 4% off the width measured on a Mac, and the strip under it missed
the brackets. Run again only if the font file changes:
  python3 -m venv /tmp/wm && /tmp/wm/bin/pip install fonttools brotli uharfbuzz && /tmp/wm/bin/python scripts/trace-wordmark.py
"""
import io, json, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import uharfbuzz as hb

TEXT, AXES = '[Babel Strip]', {'wght': 800, 'opsz': 96}
root = pathlib.Path(__file__).resolve().parent.parent
font = instantiateVariableFont(TTFont(root / 'public/fonts/bricolage-latin.woff2'), AXES)
font.flavor = None
data = io.BytesIO(); font.save(data)
shaped = hb.Buffer(); shaped.add_str(TEXT); shaped.guess_segment_properties()
hb.shape(hb.Font(hb.Face(data.getvalue())), shaped)
k = 1000 / font['head'].unitsPerEm  # per 1000 units of font size, y down, baseline at 0
glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
path, bounds = SVGPathPen(glyphs, ntos=lambda n: str(round(n))), BoundsPen(glyphs)
x = 0
for info, pos in zip(shaped.glyph_infos, shaped.glyph_positions):
    move = (k, 0, 0, -k, (x + pos.x_offset) * k, -pos.y_offset * k)
    for pen in (path, bounds): glyphs[order[info.codepoint]].draw(TransformPen(pen, move))
    x += pos.x_advance
left, top, right, bottom = (round(n) for n in bounds.bounds)
(root / 'src/lib/wordmark-glyphs.mjs').write_text(
    f"// Written by scripts/trace-wordmark.py from public/fonts/bricolage-latin.woff2 at {json.dumps(AXES)}; don't edit by hand\n"
    f"/** '{TEXT}' as one path, per 1000 units of font size, baseline at y 0 */\n"
    f"export const WORDMARK_PATH = '{path.getCommands()}';\n"
    f"/** The path's ink box, per 1000 units of font size */\n"
    f"export const WORDMARK_INK = {{ left: {left}, right: {right}, ascent: {-top}, descent: {bottom} }};\n")
