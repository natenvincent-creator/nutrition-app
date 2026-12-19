"""Exporte les décors « Serre vivante » en chaînes SVG pour l'app (src/scenes/*.ts).
Usage : cd scripts/serre && python3 export.py"""
import os, gen2, gen3
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'scenes')
def write(name, const, svg, vb):
    xml = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{svg}</svg>'.replace('`', '')
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'// Généré par scripts/serre/export.py, ne pas modifier à la main.\nexport const {const} = `{xml}`;\n')
write('serreHome.ts', 'SERRE_HOME_SVG', gen2.scene2(app=True), '0 80 390 764')
write('serreJournal.ts', 'SERRE_JOURNAL_SVG', gen3.journal(True)[0], '0 70 390 490')
write('serreSport.ts', 'SERRE_SPORT_SVG', gen3.sport(True)[0], '0 60 390 500')
write('serreProgres.ts', 'SERRE_PROGRES_SVG', gen3.progres(True)[0], '0 90 390 470')
