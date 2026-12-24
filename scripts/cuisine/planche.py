#!/usr/bin/env python3
"""Range les dessins de plats (scripts/cuisine/src/*.webp) en planches de 3 x 5 dans assets/plats et écrit src/cuisine/plats.ts.
Trois fichiers au lieu de quarante-cinq : EAS Update refuse plus de 1000 fichiers par mise à jour.
Usage : python3 scripts/cuisine/planche.py"""
import os, re
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC = os.path.join(ROOT, 'scripts/cuisine/src'); OUT = os.path.join(ROOT, 'assets/plats'); os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.webp'): os.remove(os.path.join(OUT, f))
ids = sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.webp'))
order = re.findall(r"'([^']+)':", open(os.path.join(ROOT, 'src/cuisine/plats.ts')).read()) if os.path.exists(os.path.join(ROOT, 'src/cuisine/plats.ts')) else []
ids = [i for i in order if i in ids] + [i for i in ids if i not in order]
S, COLS, ROWS = 480, 3, 5; PER = COLS * ROWS
sheets = [ids[i:i + PER] for i in range(0, len(ids), PER)]
rows = []
for n, group in enumerate(sheets):
    im = Image.new('RGBA', (S * COLS, S * ROWS), (0, 0, 0, 0))
    for k, i in enumerate(group):
        im.paste(Image.open(os.path.join(SRC, i + '.webp')).convert('RGBA'), ((k % COLS) * S, (k // COLS) * S))
        rows.append(f"  '{i}': {{ src: SHEETS[{n}], x: {k % COLS}, y: {k // COLS} }},")
    im.save(os.path.join(OUT, f'planche-{n}.webp'), quality=88, method=6)
open(os.path.join(ROOT, 'src/cuisine/plats.ts'), 'w').write("// Fichier généré par scripts/cuisine/planche.py : ne pas modifier à la main.\nexport const SHEETS = [" + ', '.join(f"require('../../assets/plats/planche-{n}.webp')" for n in range(len(sheets))) + "] as number[];\n/** Place de chaque plat dans sa planche : colonne x et rangée y, case de 480 px, 3 colonnes et 5 rangées. */\nexport const PLATS: Record<string, { src: number; x: number; y: number }> = {\n" + '\n'.join(rows) + "\n};\nexport const PLATS_COLS = 3, PLATS_ROWS = 5;\n")
print(len(ids), 'plats,', len(sheets), 'planches')
