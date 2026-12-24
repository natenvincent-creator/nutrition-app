import { describe, expect, it } from 'vitest';
import { ANIMS, CONTROLES } from '../src/sport/mannequin/anims';
import { Anim, P, frameOf, holders, shapes, sidesOf } from '../src/sport/mannequin/engine';

/**
 * Contrôle automatique des animations du mannequin, sur toute la répétition (boucle comprise) :
 * longueur des os, genoux et coudes qui ne se plient pas à l'envers, pieds au sol qui ne glissent pas, mains qui ne lâchent pas le matériel,
 * aucun saut d'une image à l'autre. `problemes(id)` sert aussi à trier les 183 exercices.
 */
const d2 = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cross = (r: P, m: P, e: P) => (m[0] - r[0]) * (e[1] - m[1]) - (m[1] - r[1]) * (e[0] - m[0]);
const TS = Array.from({ length: 41 }, (_, i) => i / 40);

export function problemes(an: Anim): string[] {
  const out = new Set<string>();
  const F = TS.map((t) => frameOf(an, t) as any), A = F[0];
  const face = !!an.A.face;
  const sh = (f: any): P => (face ? f.s : [f.n[0] + (f.h[0] - f.n[0]) * 0.1, f.n[1] + (f.h[1] - f.n[1]) * 0.1]);
  const sh2 = (f: any): P => (face ? f.s2 : [f.n[0] + (f.h[0] - f.n[0]) * 0.12, f.n[1] + (f.h[1] - f.n[1]) * 0.12]);
  const bones: [string, (f: any) => P | undefined, (f: any) => P | undefined][] = [
    ['cuisse', (f) => f.h, (f) => f.k], ['tibia', (f) => f.k, (f) => f.f], ['cuisse2', (f) => f.h, (f) => f.k2], ['tibia2', (f) => f.k2, (f) => f.f2],
    ['bras', sh, (f) => f.e], ['avant-bras', (f) => f.e, (f) => f.w], ['bras2', sh2, (f) => f.e2], ['avant-bras2', (f) => f.e2, (f) => f.w2], ['torse', (f) => f.h, (f) => f.n],
  ];
  // 1. longueur des os : écart par rapport au plus court et au plus long des deux images clés, 10 % de marge
  for (const [name, a, b] of bones) {
    if (!a(A) || !b(A)) continue;
    // balayage dans la profondeur (bras écartés / refermés, vu de profil) : l'os se raccourcit à dessein
    const ang = (f: any) => Math.atan2(b(f)![1] - a(f)![1], b(f)![0] - a(f)![0]), turn = Math.abs(((ang(F[40]) - ang(A) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    if (/^(bras|cuisse)/.test(name) && turn > 2.36) continue;
    const L = F.map((f) => d2(a(f)!, b(f)!)), lo = Math.min(L[0], L[40]), hi = Math.max(L[0], L[40]);
    if (Math.min(...L) < lo * 0.9 - 0.3 || Math.max(...L) > hi * 1.1 + 0.3) out.add(`os ${name} change de taille`);
  }
  // 2. articulations qui se plient à l'envers en cours de route
  const joints: [string, (f: any) => P | undefined, (f: any) => P | undefined, (f: any) => P | undefined][] = [
    ['genou', (f) => f.h, (f) => f.k, (f) => f.f], ['genou2', (f) => f.h, (f) => f.k2, (f) => f.f2], ['coude', sh, (f) => f.e, (f) => f.w], ['coude2', sh2, (f) => f.e2, (f) => f.w2],
  ];
  for (const [name, r, m, e] of joints) {
    if (!r(A) || !m(A) || !e(A)) continue;
    const c = F.map((f) => cross(r(f)!, m(f)!, e(f)!)), strong = c.filter((x) => Math.abs(x) > 40).map(Math.sign);
    if (strong.some((x) => x !== strong[0])) out.add(`${name} se plie à l'envers`);
  }
  // 3. pieds et mains plantés qui glissent
  for (const k of ['f', 'f2', 'w', 'w2']) {
    if (!A[k] || !(an.B as any)?.[k] === false) continue;
    const same = !(an.B as any)?.[k] || d2(A[k], (an.B as any)[k]) < 0.05;
    if (same && F.some((f) => d2(f[k], A[k]) > 0.6)) out.add(`${k} planté glisse`);
  }
  // 4. matériel tenu : la main ne le lâche pas
  const hands = (f: any) => [f.w, f.w2].filter(Boolean) as P[];
  an.eq?.forEach((q: any, i: number) => {
    const pts: P[] = 'p' in q ? [q.p] : [q.a, q.b];
    const near = (f: any, p: P) => Math.min(...hands(f).map((h) => d2(h, p)));
    const Z = F[40], held = pts.find((p) => near(A, p) < 4.5) ?? pts.find((p) => near(Z, p) < 4.5);
    if (!held || !['plate', 'db', 'kb', 'ez', 'bar', 'cable', 'cableh', 'rope', 'lever', 'wheel'].includes(q.t)) return;
    const drift = Math.max(...F.map((f) => { const g = f.eq[i], p2: P = 'p' in g ? g.p : (d2(g.a, held) < d2(g.b, held) ? g.a : g.b); return near(f, p2) - 0; }));
    if (drift > 5.5) out.add(`la main lâche le matériel (${q.t})`);
  });
  // 5. aucun saut d'une image à l'autre
  for (let i = 1; i < F.length; i++) for (const k of ['hd', 'n', 'h', 'e', 'w', 'k', 'f', 'e2', 'w2', 'k2', 'f2']) if (F[i][k] && d2(F[i][k], F[i - 1][k]) > 9) out.add(`saut de ${k}`);
  // 6. sur le dessin réellement produit : le centre du matériel tenu est dans la paume dessinée (et non décalé de la main visible)
  const H = holders(an), sides = sidesOf(an, 'h'), bb = (d: string) => { const n = (d.match(/-?\d+\.?\d*/g) || []).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] as P; };
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const S = shapes(an, t, sides);
    for (const [i, hn] of Object.entries(H.snap)) {
      const q: any = an.eq![+i];
      if (!['plate', 'ez', 'db', 'bar'].includes(q.t)) continue;
      const hand = hn === 'w' ? S.arm[2] : S.far[2];
      if (hand && d2(bb(S.gear[+i].d), bb(hand)) > 1.6) out.add(`le matériel (${q.t}) est décalé de la main dessinée`);
    }
  }
  // 7. sol : aucune partie du corps ne passe sous la ligne du sol (89,4), pieds et mains plantés compris
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const S = shapes(an, t, sides);
    for (const d of [...S.near, ...S.arm, ...S.far]) {
      const ys = (d.match(/-?\d+\.?\d*/g) || []).map(Number).filter((_, i) => i % 2 === 1);
      if (ys.length && Math.max(...ys) > 89.9) out.add('une partie du corps passe sous le sol');
    }
  }
  // 8. amplitude : un mouvement de type squat (pieds plantés, hanches qui montent et descendent) finit jambes presque tendues et descend cuisses proches de l'horizontale
  const hy = F.map((f: any) => f.h[1]), top = F[hy.indexOf(Math.min(...hy))], low = F[hy.indexOf(Math.max(...hy))];
  if (A.f && an.B && (an.B as any).f && d2(A.f, (an.B as any).f) < 0.05 && Math.max(...hy) - Math.min(...hy) > 22 && !an.A.face) {
    const ang = (f: any) => { const a = [f.h[0] - f.k[0], f.h[1] - f.k[1]], b = [f.f[0] - f.k[0], f.f[1] - f.k[1]]; return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1)) * 180) / Math.PI; };
    if (ang(top) < 150) out.add('en haut du mouvement les jambes restent pliées');
    const th = Math.abs(Math.atan2(low.k[1] - low.h[1], Math.abs(low.k[0] - low.h[0])) * 180 / Math.PI);
    if (th > 35) out.add('en bas du mouvement les cuisses ne sont pas parallèles au sol');
  }
  // 9. câble guidé : presque vertical (moins de 15° d'écart) pendant tout le mouvement
  if (an.vertical) an.eq?.forEach((q: any, i: number) => { if (q.t !== 'cable') return; if (F.some((f: any) => { const g = f.eq[i]; return Math.abs(g.a[0] - g.b[0]) / (Math.abs(g.a[1] - g.b[1]) || 1) > Math.tan((15 * Math.PI) / 180); })) out.add('le câble n\'est pas vertical'); });
  return [...out];
}

describe('contrôle des animations du mannequin', () => {
  it('les exercices contrôlés n\'ont aucun défaut', () => {
    const bad = Object.fromEntries(CONTROLES.map((id) => [id, problemes(ANIMS[id])]).filter(([, p]) => (p as string[]).length));
    console.log(JSON.stringify(bad));
    expect(bad).toEqual({});
  });
  it('état de toute la bibliothèque (information)', () => {
    const all = Object.entries(ANIMS).map(([id, a]) => [id, problemes(a)] as const).filter(([, p]) => p.length);
    console.log(all.map(([i, p]) => i + ": " + p.join(", ")).join("\n"));
    console.log(`${all.length} / ${Object.keys(ANIMS).length} exercices avec au moins un défaut`);
    const by: Record<string, number> = {};
    all.forEach(([, p]) => p.forEach((x) => (by[x] = (by[x] || 0) + 1)));
    console.log(JSON.stringify(by, null, 1));
    expect(true).toBe(true);
  });
});
