// Tuile « Bibliothèque » de l'onglet Sport : une répétition de développé couché en 16 images sur une seule planche (4 x 4),
// corps d'un côté, halo du muscle (blanc, teinté à l'affichage) de l'autre. Affichage immédiat, sans dessin Skia à préparer.
// Usage : node scripts/raster-tile.mjs  (à relancer quand le mannequin ou l'animation « bench » changent). Demande Python 3 + Pillow.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { load } from './ts-load.mjs';
const { Resvg } = createRequire(import.meta.url)('@resvg/resvg-js');
const { ANIMS } = load(path.resolve('src/sport/mannequin/anims.ts'));
const { mannequinSvg } = load(path.resolve('src/sport/mannequin/svg.ts'));
const N = 16, dir = mkdtempSync(path.join(tmpdir(), 'tuile-'));
for (const sex of ['h', 'f']) for (const [layer, px] of [['body', 246], ['halo', 72]]) {
  const files = Array.from({ length: N }, (_, i) => {
    const p = path.join(dir, `${sex}-${layer}-${i}.png`);
    writeFileSync(p, new Resvg(mannequinSvg(ANIMS.bench, { sex, size: 100, t: i / (N - 1), layer, detail: true }), { fitTo: { mode: 'width', value: px } }).render().asPng());
    return p;
  });
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
out, px = sys.argv[1], int(sys.argv[2])
m = Image.new('RGBA', (px * 4, px * 4))
for i, f in enumerate(sys.argv[3:]):
    m.paste(Image.open(f).convert('RGBA'), (i % 4 * px, i // 4 * px))
m.quantize(colors=128, method=Image.FASTOCTREE).save(out)
`, `assets/shop/biblio-${sex}${layer === 'halo' ? '-halo' : ''}.png`, String(px), ...files]);
}
