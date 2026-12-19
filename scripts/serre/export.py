"""Exporte les décors « Serre vivante » en chaînes SVG pour l'app (src/scenes/*.ts).
Usage : cd scripts/serre && python3 export.py"""
import os, gen2, gen3
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'scenes')
def write(name, const, svg, vb):
    xml = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{svg}</svg>'.replace('`', '')
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'// Généré par scripts/serre/export.py, ne pas modifier à la main.\nexport const {const} = `{xml}`;\n')
write('serreHome.ts', 'SERRE_HOME_SVG', gen2.scene2(app=True), '0 80 390 764')
