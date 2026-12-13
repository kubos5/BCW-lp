# Genera assets/fonts/GoogleSansFlex-latin-wdth-wght-ROND.woff2 dal font completo di BCW per Android.
# Tiene il latino e gli assi usati dal sito: larghezza (100-125), peso (400-900) e arrotondamento.
# Uso: pip install fonttools brotli
#      python tools/font.py [percorso di google_sans_flex.ttf]
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1]) if len(sys.argv) > 1 else root.parent / 'BCW-android/app/src/main/res/font/google_sans_flex.ttf'
out = root / 'assets/fonts/GoogleSansFlex-latin-wdth-wght-ROND.woff2'

options = subset.Options()
options.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'tnum', 'lnum', 'pnum']
options.hinting = False
options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
punctuation = '–—‘’“”•…‹›€™←↑→↓−\u2009\u202f'

font = TTFont(source)
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes={*range(0x20, 0x7F), *range(0xA0, 0x100), *map(ord, punctuation)})
subsetter.subset(font)
font = instancer.instantiateVariableFont(font, {'opsz': 18, 'slnt': 0, 'wght': (400, 400, 900), 'wdth': (100, 100, 125)})
font.flavor = 'woff2'
font.save(out)
print(f'{out.relative_to(root)}: {out.stat().st_size // 1024} KB')
