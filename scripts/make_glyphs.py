"""Turn the open fonts used on the note into plain path data, so a saved note needs no fonts.

  python3 scripts/make_glyphs.py <folder with the unpacked @fontsource packages>
"""
import json, sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

root = pathlib.Path(sys.argv[1])
FONTS = {
    'display': ('bodoni-moda', 'bodoni-moda-{}-900-normal.woff'),
    'text': ('old-standard-tt', 'old-standard-tt-{}-700-normal.woff'),
    'sans': ('hanken-grotesk', 'hanken-grotesk-{}-800-normal.woff'),
    'black': ('unifrakturcook', 'unifrakturcook-{}-700-normal.woff'),
    'sign': ('mrs-saint-delafield', 'mrs-saint-delafield-{}-400-normal.woff'),
}
CHARS = {chr(c) for c in [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x20AC, 0x2116, 0x1E9E, 0x218, 0x219, 0x21A, 0x21B]}

class Pen(BasePen):
    def __init__(self, gs, k): super().__init__(gs); self.k = k; self.out = []; self.at = (0, 0)
    def r(self, p): return round(p[0] * self.k), round(-p[1] * self.k)
    def rel(self, cmd, *pts):
        nums = []
        for p in pts:
            q = self.r(p); nums += [q[0] - self.at[0], q[1] - self.at[1]]
        self.at = self.r(pts[-1])
        self.out.append(cmd + ''.join((' ' if i and n >= 0 else '') + str(n) for i, n in enumerate(nums)))
    def _moveTo(self, p): self.at = self.r(p); self.start = self.at; self.out.append('M%d %d' % self.at)
    def _lineTo(self, p): self.rel('l', p)
    def _curveToOne(self, a, b, c): self.rel('c', a, b, c)
    def _qCurveToOne(self, a, b): self.rel('q', a, b)
    def _closePath(self): self.out.append('z'); self.at = self.start

fonts = {}
for name, (pkg, pattern) in FONTS.items():
    glyphs = {}
    folder = next(p for p in root.glob(f'fontsource-{pkg}-[0-9]*') if p.is_dir()) / 'package' / 'files'
    for part in ('latin-ext', 'latin'):
        file = folder / pattern.format(part)
        if not file.exists(): continue
        f = TTFont(file); k = 1000 / f['head'].unitsPerEm; gs = f.getGlyphSet()
        for code, g in f.getBestCmap().items():
            if chr(code) not in CHARS: continue
            pen = Pen(gs, k); gs[g].draw(pen); glyphs[chr(code)] = [round(gs[g].width * k), ''.join(pen.out)]
    fonts[name] = dict(sorted(glyphs.items()))
    print(name, len(glyphs))

out = pathlib.Path(__file__).parent.parent / 'src' / 'glyphs.js'
out.write_text('// Made by scripts/make_glyphs.py from the fonts listed in web/fonts/OFL.txt (SIL Open Font License).\n// Each entry is [advance width, path] on a 1000 unit em.\nexport default ' + json.dumps(fonts, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(out.stat().st_size, 'bytes')
