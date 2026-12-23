// Pré-rendu des vignettes d'exercices (mannequin « matière d'Olos ») en PNG.
// Pour chaque exercice et chaque corps (h/f) : le corps (couleurs fixes) et le halo du muscle travaillé
// (blanc, teinté à l'affichage avec tintColor). Plus les mouvements types (exercices créés) et les mouvements guidés (échauffement, étirements).
// Usage : node scripts/raster-figures.mjs [--new]  (--new : seulement les images qui manquent ; à relancer quand le mannequin, les animations ou les exercices changent)
// Demande Python 3 + Pillow pour réduire la palette des PNG (fichiers ~4x plus légers).
import { existsSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { load } from './ts-load.mjs';
const require = createRequire(import.meta.url);
const { Resvg } = require('@resvg/resvg-js');

load(path.resolve('src/data/liftInfo.ts')); // ajoute les exercices supplémentaires à LIFTS
const { LIFTS } = load(path.resolve('src/data/exercises.ts'));
const { ANIMS, BASE } = load(path.resolve('src/sport/mannequin/anims.ts'));
const { DRILLS } = load(path.resolve('src/sport/mannequin/drills.ts'));
const { mannequinSvg } = load(path.resolve('src/sport/mannequin/svg.ts'));
const OUT = 'assets/figures', onlyNew = process.argv.includes('--new');
if (!onlyNew) rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const jobs = [...LIFTS.filter((l) => ANIMS[l.id]).map((l) => [l.id, ANIMS[l.id]]), ...Object.entries({ ...BASE, ...DRILLS }).map(([k, a]) => [`pose-${k}`, a])];
const rows = [], bodies = [];
for (const [key, an] of jobs) {
  for (const sex of ['h', 'f']) {
    const name = `${key}-${sex}`;
    rows.push(`  '${key}|${sex}': [require('../../assets/figures/${name}.png'), require('../../assets/figures/${name}-halo.png')],`);
    if (onlyNew && existsSync(`${OUT}/${name}.png`) && existsSync(`${OUT}/${name}-halo.png`)) continue;
    const body = new Resvg(mannequinSvg(an, { sex, size: 100, t: 0, layer: 'body', detail: true }), { fitTo: { mode: 'width', value: 240 } }).render().asPng();
    const halo = new Resvg(mannequinSvg(an, { sex, size: 100, t: 0, layer: 'halo' }), { fitTo: { mode: 'width', value: 72 } }).render().asPng();
    writeFileSync(`${OUT}/${name}.png`, body); writeFileSync(`${OUT}/${name}-halo.png`, halo); bodies.push(`${OUT}/${name}.png`);
  }
}
// Palette réduite (128 couleurs, transparence conservée).
if (bodies.length) execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA')
    im.quantize(colors=128, method=Image.FASTOCTREE).save(p, optimize=True)
`, ...bodies]);
writeFileSync('src/sport/figureMap.ts', `// Généré par scripts/raster-figures.mjs, ne pas modifier à la main.\n// Clé : "<id d'exercice>|h" ou "pose-<posture>|f" -> [corps, halo du muscle (à teinter)].\nexport const FIGURE_PNG: Record<string, [number, number]> = {\n${rows.join('\n')}\n};\n`);
console.log(jobs.length, 'animations,', bodies.length * 2, 'images créées');
