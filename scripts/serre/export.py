"""Exporte les décors « Serre vivante » en chaînes SVG pour l'app (src/scenes/*.ts).
Usage : cd scripts/serre && python3 export.py"""
import os, gen2, gen3
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'scenes')
def write(name, const, svg, vb, sway=()):
    wrap = lambda body: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>'.replace('`', '')
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'// Généré par scripts/serre/export.py, ne pas modifier à la main.\nexport const {const} = `{wrap(svg)}`;\n')
        # plantes qui frémissent : un calque par plante, avec son point d'attache (pivot)
        items = ',\n'.join(f'  {{ x: {x}, y: {y}, xml: `{wrap("<defs>" + d + "</defs>" + o)}` }}' for (d, o, x, y) in sway)
        f.write(f'export const {const.replace("_SVG", "_SWAY")} = [\n{items}\n];\n')
def grab(mod, fn):
    mod.SWAY.clear(); svg = fn(); out = list(mod.SWAY); mod.SWAY.clear(); return svg, out
svg, sw = grab(gen2, lambda: gen2.scene2(app=True)); write('serreHome.ts', 'SERRE_HOME_SVG', svg, '0 80 390 764', sw)
svg, sw = grab(gen3, lambda: gen3.journal(True)[0]); write('serreJournal.ts', 'SERRE_JOURNAL_SVG', svg, '0 70 390 490', sw)
svg, sw = grab(gen3, lambda: gen3.sport(True)[0]); write('serreSport.ts', 'SERRE_SPORT_SVG', svg, '0 60 390 500', sw)
svg, sw = grab(gen3, lambda: gen3.progres(True)[0]); write('serreProgres.ts', 'SERRE_PROGRES_SVG', svg, '0 90 390 470', sw)
