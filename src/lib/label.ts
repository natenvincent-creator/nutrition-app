/**
 * Lecture d'un tableau nutritionnel (texte reconnu sur la photo de l'étiquette, sur le téléphone).
 * Repère les valeurs pour 100 g : énergie, matières grasses, acides gras saturés, glucides, sucres, fibres, protéines, sel.
 */
export interface LabelValues { kcal?: number; fat?: number; saturated?: number; carbs?: number; sugars?: number; fiber?: number; protein?: number; salt?: number }

const num = (s: string) => parseFloat(s.replace(',', '.').replace(/[^\d.]/g, ''));
const NUM = String.raw`(<\s*)?(\d+(?:[.,]\d+)?)`;

const KEYS: { k: keyof LabelValues; re: RegExp }[] = [
  { k: 'saturated', re: /(acides?\s+gras\s+satur|dont\s+satur|saturated|satur[ée]s)/i },
  { k: 'fat', re: /(mati[eè]res?\s+grasses?|lipides|graisses|fat\b)/i },
  { k: 'sugars', re: /(dont\s+sucres|sucres|sugars?)/i },
  { k: 'carbs', re: /(glucides|carbohydrate|hydrates?\s+de\s+carbone)/i },
  { k: 'fiber', re: /(fibres|fibers?|fibre)/i },
  { k: 'protein', re: /(prot[ée]ines?|protein)/i },
  { k: 'salt', re: /(\bsel\b|salt)/i },
];

/** Première valeur en grammes trouvée après le libellé (sur la même ligne, ou la suivante si la ligne n'a que le libellé). */
function gramsAfter(lines: string[], i: number, from: number) {
  const tail = lines[i].slice(from);
  const m = tail.match(new RegExp(NUM + String.raw`\s*g\b`, 'i')) ?? tail.match(new RegExp(NUM));
  if (m) return m[1] ? 0 : num(m[2]);
  const nx = lines[i + 1]?.match(new RegExp('^\\s*' + NUM + String.raw`\s*g?\b`, 'i'));
  return nx ? (nx[1] ? 0 : num(nx[2])) : undefined;
}

export function parseLabel(raw: string | string[]): LabelValues {
  const lines = (Array.isArray(raw) ? raw.join('\n') : raw).split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const out: LabelValues = {};
  // énergie : on préfère les kcal ; sinon kJ / 4,184
  const all = lines.join(' ');
  const kcal = all.match(/(\d+(?:[.,]\d+)?)\s*kcal/i);
  const kj = all.match(/(\d+(?:[.,]\d+)?)\s*kj/i);
  if (kcal) out.kcal = Math.round(num(kcal[1]));
  else if (kj) out.kcal = Math.round(num(kj[1]) / 4.184);
  lines.forEach((l, i) => {
    for (const { k, re } of KEYS) {
      const m = l.match(re);
      if (!m || out[k] != null) continue;
      // « dont sucres » ne doit pas être pris pour les glucides, ni « dont saturés » pour les matières grasses
      if (k === 'fat' && /satur/i.test(l)) continue;
      if (k === 'carbs' && /sucre/i.test(l) && !/glucides/i.test(l.slice(0, (m.index ?? 0) + 10))) continue;
      const v = gramsAfter(lines, i, (m.index ?? 0) + m[0].length);
      if (v != null && isFinite(v) && v < 1000) out[k] = v;
      break;
    }
  });
  // cohérence : sucres ≤ glucides, saturés ≤ matières grasses
  if (out.sugars != null && out.carbs != null && out.sugars > out.carbs) delete out.sugars;
  if (out.saturated != null && out.fat != null && out.saturated > out.fat) delete out.saturated;
  // énergie manquante : recalculée depuis les macronutriments
  if (out.kcal == null && (out.protein != null || out.carbs != null || out.fat != null)) out.kcal = Math.round(4 * (out.protein ?? 0) + 4 * (out.carbs ?? 0) + 9 * (out.fat ?? 0));
  return out;
}

/** Vrai si la lecture a trouvé l'essentiel (énergie et au moins deux macronutriments). */
export const labelOk = (v: LabelValues) => v.kcal != null && [v.protein, v.carbs, v.fat].filter((x) => x != null).length >= 2;
