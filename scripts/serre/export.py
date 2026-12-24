"""Exporte les décors « Serre vivante » en chaînes SVG pour l'app (src/scenes/*.ts).
Usage : cd scripts/serre && python3 export.py"""
import os, gen2, gen3, gen4
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'scenes')
def write(name, const, svg, vb, sway=()):
    wrap = lambda body: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>'.replace('`', '')
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'// Généré par scripts/serre/export.py, ne pas modifier à la main.\nexport const {const} = `{wrap(svg)}`;\n')
        # plantes qui frémissent : regroupées (gauche, droite, lianes du haut), chaque groupe dans un petit calque
        # cadré sur sa propre boîte (bien moins coûteux à faire tourner qu'un calque plein écran)
        f.write(f'export const {const.replace("_SVG", "_SWAY")} = [\n' + ',\n'.join(groups(sway, vb)) + '\n];\n')

def groups(sway, vb):
    import re
    vx, vy, vw, vh = map(float, vb.split())
    by = {}
    for (d, o, x, y) in sway:
        key = 'haut' if y < 50 else ('g' if x < 195 else 'd')
        by.setdefault(key, []).append((d, o, x, y))
    out = []
    for key, items in by.items():
        nums = []
        for (_, o, _, _) in items:
            for dd in re.findall(r' d="([^"]+)"', o):
                v = [float(t) for t in re.findall(r'-?\d+(?:\.\d+)?', dd)]
                nums += list(zip(v[0::2], v[1::2]))
        xs = [p[0] for p in nums]; ys = [p[1] for p in nums]
        pad = 14
        bx, by_ = max(vx, min(xs) - pad), max(vy, min(ys) - pad)
        bx2, by2 = min(vx + vw, max(xs) + pad), min(vy + vh, max(ys) + pad)
        px = sum(i[2] for i in items) / len(items); py = min(i[3] for i in items) if key == 'haut' else max(i[3] for i in items)
        body = ''.join('<defs>' + d + '</defs>' + o for (d, o, _, _) in items)
        xml = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{bx:.0f} {by_:.0f} {bx2 - bx:.0f} {by2 - by_:.0f}">{body}</svg>'.replace('`', '')
        out.append(f'  {{ x: {px:.0f}, y: {py:.0f}, bx: {bx:.0f}, by: {by_:.0f}, bw: {bx2 - bx:.0f}, bh: {by2 - by_:.0f}, xml: `{xml}` }}')
    return out

def grab(mod, fn):
    mod.SWAY.clear(); svg = fn(); out = list(mod.SWAY); mod.SWAY.clear(); return svg, out
svg, sw = grab(gen3, lambda: gen3.journal(True)[0]); write('serreJournal.ts', 'SERRE_JOURNAL_SVG', svg, '0 70 390 490', sw)
svg, sw = grab(gen3, lambda: gen3.sport(True)[0]); write('serreSport.ts', 'SERRE_SPORT_SVG', svg, '0 60 390 500', sw)
svg, sw = grab(gen3, lambda: gen3.progres(True)[0]); write('serreProgres.ts', 'SERRE_PROGRES_SVG', svg, '0 90 390 470', sw)
def above(s):
    """Prolonge la serre de 120 unités vers le haut : elle passe derrière l'en-tête et la barre d'état."""
    s = s.replace('<linearGradient id="cs" x1="0" y1="0" x2="0" y2="1">', '<linearGradient id="cs" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="600">')
    s = s.replace('<rect width="390" height="600"', '<rect y="-120" width="390" height="720"').replace('"M30 0 V84"', '"M30 -120 V84"').replace('"M360 0 V62"', '"M360 -120 V62"')
    a, m, e = s.index('<path d="M8.0 0.0'), s.index('<path d="M330.0 0.0'), s.index('<path d="M-6.0 340.0')
    left, right = s[a:m], s[m:e]
    up = lambda x, y, g: f'<g transform="translate({x} {y})">{g}</g>'
    return s[:a] + up(-1.6, -115.4, left) + left + up(-3.2, -169.2, right) + up(-1.6, -84.6, right) + right + s[e:]
svg = above(gen4.compte()); write('serreCompte.ts', 'SERRE_COMPTE_SVG', svg, '0 -120 390 720')
