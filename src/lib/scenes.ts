/** Calculs des scènes de sous-pages : ce que l'on dessine doit être exact. */

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Disques à mettre de chaque côté d'une barre de 20 kg, au plus près sans dépasser (le plus lourd contre le manchon). */
export function plateLoad(totalKg: number, barKg = 20): number[] {
  let left = Math.max(0, (totalKg - barKg) / 2);
  const out: number[] = [];
  for (const p of PLATES) while (left >= p - 1e-6) { out.push(p); left -= p; }
  return out;
}

export interface Scale { lo: number; hi: number; step: number; ticks: number[] }
/** Graduation qui contient toutes les valeurs, avec au plus une douzaine de traits, dont les repères tombent juste. */
export function gradScale(values: number[]): Scale {
  const a = Math.min(...values), b = Math.max(...values);
  const step = [1, 2, 5, 10, 20].find((s) => (b - a) / s <= 11) ?? 50;
  let lo = Math.floor(a / step) * step, hi = Math.ceil(b / step) * step;
  if (a - lo < 0.15 * step) lo -= step; // le niveau ne touche jamais le fond
  while (hi - lo < 4 * step) hi += step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + 1e-6; t += step) ticks.push(t);
  return { lo, hi, step, ticks };
}
/** Position 0 (bas) à 1 (haut) d'une valeur sur la graduation. */
export const onScale = (s: Scale, v: number) => Math.max(0, Math.min(1, (v - s.lo) / (s.hi - s.lo)));
