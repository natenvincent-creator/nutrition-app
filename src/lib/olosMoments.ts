import type { Args, Moment } from '../vie/moments';
import { CheckIn, MealEntry, Profile, Program, Session, Settings, WeighIn, WorkoutEntry } from '../types';
import { dailyTargets, today } from './nutrition';
import { likelyTrainingDay, programMuscles } from './plan';
import { dayShift, streak } from './progress';
import { recentRecords, weekStart } from './training';
import { buildReview, reviewDue } from './weeklyReview';
import { sleepHours } from './suivi';
import { usualSessionHour } from './moment';
import { nextKg } from './feel';
import { kindOf } from './goal';

/**
 * Ce qu'Olos a envie de partager, choisi avec tes vraies données et sans appel à l'IA.
 * Rare par construction : une grande scène par jour, deux petites, et chaque moment une seule fois. Aucun reproche, jamais.
 */
export interface Carnet { /** moment -> jour où il a été joué */ vus: Record<string, string>; petit?: { day: string; n: number; at: number }; grand?: string; /** soirs passés sans réponse, d'affilée */ passe?: number; humeur?: { day: string; v: number } }
export interface Vu { now: Date; sessions: Session[]; meals: MealEntry[]; checkins: CheckIn[]; weighIns: WeighIn[]; workouts: WorkoutEntry[]; profile: Profile; settings: Settings; programs: Program[]; water: number }
export interface Choix { scene: Moment; args: Args; key: string }

const DAY = 864e5, noon = (d: string) => +new Date(`${d}T12:00:00`), gap = (a: string, b: string) => Math.round((noon(b) - noon(a)) / DAY);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const NB = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const mots = (n: number, f = false) => (f && n === 1 ? 'une' : NB[n] ?? String(n)), cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1), kg = (v: number) => `${String(v).replace('.', ',')} kg`;
const since = (c: Carnet, key: string, day: string) => (c.vus[key] ? gap(c.vus[key], day) : 999);
const last = (xs: string[]) => xs.reduce((a, b) => (b > a ? b : a), '');

const PALIERS = [7, 14, 30, 60, 100, 200, 365];
const grandNom = (n: string) => n.split(/,| \(/)[0].trim();

/** Souvenirs possibles aujourd'hui, du plus parlant au plus simple. */
export function souvenirs(o: Vu): Choix[] {
  const day = iso(o.now), out: Choix[] = [], month = o.meals.filter((m) => gap(m.date, day) < 30 && m.date <= day), add = (key: string, args: Args) => out.push({ scene: 'souvenir', key: `souvenir:${key}`, args });
  // un exercice qui a vraiment progressé
  const first = new Map<string, { kg: number; date: string; name: string }>(), best = new Map<string, number>();
  o.sessions.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((s) => s.exercises.forEach((e) => { const top = Math.max(0, ...e.sets.map((x) => x.weightKg)); if (!top || e.eased) return; if (!first.has(e.exerciseId)) first.set(e.exerciseId, { kg: top, date: s.date, name: e.name }); best.set(e.exerciseId, Math.max(best.get(e.exerciseId) ?? 0, top)); }));
  const up = [...first].map(([id, f]) => ({ id, ...f, now: best.get(id)! })).filter((x) => gap(x.date, day) >= 21 && x.now >= x.kg * 1.15 && x.now - x.kg >= 5).sort((a, b) => b.now / b.kg - a.now / a.kg)[0];
  if (up) add(`barre:${up.id}`, { icone: 'barre', text: `${cap(grandNom(up.name))} : tu te rappelles tes ${kg(up.kg)} ? Tu en es à ${kg(up.now)}.` });
  // les jambes demain
  const tm = dayShift(day, 1), legs = o.programs.find((p) => programMuscles(p).some((m) => m === 'quads' || m === 'ischios' || m === 'glutes') && !programMuscles(p).some((m) => m === 'pecs' || m === 'lats')), did = legs && o.sessions.filter((s) => s.title === legs.name).pop();
  if (legs && did && likelyTrainingDay(o, tm) && o.sessions.filter((s) => s.date !== did.date).pop()?.title !== legs.name && gap(did.date, day) >= 4) add('haltere', { icone: 'haltere', text: `Les jambes approchent. La dernière fois, ${mots(did.exercises.length)} exercice${did.exercises.length > 1 ? 's' : ''}, et tu es encore là pour en parler.` });
  // l'aliment qui revient toujours
  const count = new Map<string, Set<string>>(); month.forEach((m) => { const k = grandNom(m.name); if (!count.has(k)) count.set(k, new Set()); count.get(k)!.add(m.date); });
  const fav = [...count].sort((a, b) => b[1].size - a[1].size)[0]; if (fav && fav[1].size >= 8) add(`bol:${fav[0]}`, { icone: 'bol', text: `${cap(fav[0])}, ${fav[1].size} jours sur les trente derniers. Je ne juge pas, j'admire.` });
  // une bonne semaine de sommeil
  const n = nuits(o, 7); if (n.length >= 6 && n.reduce((a, b) => a + b, 0) / n.length >= 7.5) add('lune', { icone: 'lune', text: 'Une semaine de vraies nuits. Tes muscles te disent merci.' });
  return out;
}
const nuits = (o: Vu, days: number) => { const day = iso(o.now); return o.checkins.filter((c) => gap(c.date, day) < days && c.date <= day).sort((a, b) => a.date.localeCompare(b.date)).map(sleepHours).filter((h): h is number => h != null); };

/** La séance dont il peut demander des nouvelles : la dernière, faite hier ou avant-hier, sans réponse. */
export function seanceAVenir(o: Pick<Vu, 'sessions' | 'now' | 'programs'>): { session: Session; args: Args } | null {
  const day = iso(o.now), s = o.sessions.reduce<Session | null>((a, b) => (!a || b.date >= a.date ? b : a), null); if (!s || s.feel != null) return null;
  const d = gap(s.date, day); if (d < 1 || d > 2 || !s.exercises.some((e) => e.sets.length)) return null;
  const e = s.exercises.find((x) => !x.eased && x.sets.some((q) => q.weightKg > 0)), now = e ? e.sets[e.sets.length - 1].weightKg : 0, when = d === 1 ? 'hier' : 'avant-hier', shown = !!e && now > 0;
  // même règle que la séance en direct : toutes les séries prévues faites, la charge devait déjà monter
  const plan = e && o.programs.flatMap((p) => p.exercises).find((x) => x.exerciseId === e.exerciseId), hit = !!plan && e!.sets.length >= plan.sets && e!.sets.every((q) => q.reps >= plan.reps);
  const k = (f: 1 | 0 | -1) => (shown ? nextKg(now, hit, f) : null), up = k(1), low = k(-1);
  return { session: s, args: { text: `Ta séance d'${when}, tu l'as sentie comment ?`, kg: shown ? now : undefined, name: e ? grandNom(e.name) : undefined, suites: [
    { kg: up, text: up ? `Alors on monte. ${kg(up)} la prochaine fois.` : 'Alors on en demandera un peu plus la prochaine fois.' }, { kg: hit ? k(0) : null, text: 'Parfait, on continue sur cette lancée.' },
    { kg: low, text: low && low < now ? `${kg(low)} la prochaine fois. On assure la technique, le reste revient vite.` : 'On ne monte pas la prochaine fois. On assure la technique d\'abord.' }] } };
}

/** Le mot de la semaine, composé avec le bilan déjà calculé sur le téléphone. */
export function motSemaine(end: string, o: Vu): string[] {
  const r = buildReview(end, o), s = r.week.sessions, goal = o.profile.about?.sessionsPerWeek, out: string[] = [], prot = r.loggedDays ? r.avg.protein / Math.max(1, r.target.protein) : 0;
  const name = o.profile.about?.name; out.push(name ? `${name}, ta semaine :` : 'Ta semaine, en deux mots :');
  if (s) out.push(goal && s >= goal ? `${cap(mots(s, true))} séance${s > 1 ? 's' : ''}, le compte y est.` : `${cap(mots(s, true))} séance${s > 1 ? 's' : ''}, et chacune compte.`); else out.push('Pas de séance, le corps a soufflé.');
  if (r.loggedDays >= 4) out.push(prot >= 0.9 ? 'Tes protéines sont bien tenues.' : 'Il manque un peu de protéines.'); else out.push('Peu de repas notés, je devine mal.');
  const w = r.weight.ratePerWeek, k = kindOf(o.profile); if (w != null) out.push(Math.abs(w) < 0.08 ? 'Ton poids reste stable.' : w > 0 ? `Ton poids monte${k === 'gain' && w <= o.profile.gainKgPerWeek * 1.4 ? ', au bon rythme' : ''}.` : `Ton poids descend${k === 'loss' && w >= o.profile.gainKgPerWeek * 1.4 ? ', au bon rythme' : ''}.`);
  out.push('La semaine prochaine,', r.week.sleep != null && r.week.sleep < 7 ? 'on soigne le sommeil.' : prot < 0.9 && r.loggedDays >= 4 ? 'on soigne l\'assiette.' : 'on continue comme ça.');
  return out;
}

/** Une grande scène, s'il y a une vraie raison. */
export function grandMoment(o: Vu, c: Carnet): Choix | null {
  const day = iso(o.now), h = o.now.getHours(), md = day.slice(5), y = day.slice(0, 4), fresh = (key: string) => !c.vus[key], free = c.grand !== day;
  const acts = [...o.meals.map((m) => m.date), ...o.sessions.map((s) => s.date), ...o.weighIns.map((w) => w.date)].filter((d) => d <= day), lastAct = last(acts);
  if (free) {
    if ((md === '12-25' || (md === '12-24' && h >= 18)) && fresh(`noel:${y}`)) return { scene: 'noel', args: {}, key: `noel:${y}` };
    const born = o.profile.about?.birth; if (born && (born === md || (born === '02-29' && md === '02-28' && new Date(+y, 1, 29).getMonth() !== 1)) && fresh(`anniversaire:${y}`)) return { scene: 'anniversaire', args: {}, key: `anniversaire:${y}` };
    const away = lastAct ? gap(lastAct, day) : 0; if (away >= 3 && fresh(`retour:${lastAct}`)) return { scene: 'retour', args: { text: `${away <= 16 ? `${cap(mots(away))} jours` : 'Ça faisait longtemps'}. J'ai gardé la lumière allumée. On reprend doucement ?` }, key: `retour:${lastAct}` };
    const rec = recentRecords(o.sessions, 3, +o.now).filter((r) => gap(r.date, day) <= 1).sort((a, b) => b.gain / b.kg - a.gain / a.kg).find((r) => fresh(`record:${r.id}:${r.date}`)); if (rec) return { scene: 'record', args: { kg: rec.kg, was: rec.kg - rec.gain, name: grandNom(rec.name) }, key: `record:${rec.id}:${rec.date}` };
    const st = streak(o.meals, o.profile), p = PALIERS.filter((n) => n <= st).pop(); if (p && st - p <= 1) { const key = `serie:${p}:${dayShift(day, -st).slice(0, 7)}`; if (fresh(key)) return { scene: 'serie', args: { text: `${cap(mots(p))} jours de suite. Je n'ai rien eu à dire.` }, key }; }
    const from = o.settings.onboardedOn ?? (acts.length ? acts.reduce((a, b) => (b < a ? b : a)) : day), m = gap(from, day); if (m >= 30 && m <= 37 && fresh('mois')) return { scene: 'mois', args: {}, key: 'mois' };
    const end = reviewDue(o.settings, o.meals, o.now); if (end && fresh(`mot:${end}`)) return { scene: 'mot', args: { lignes: motSemaine(end, o) }, key: `mot:${end}` };
  }
  // ses questions : une par jour au plus, avec celles de la carte d'accueil
  if (o.settings.askedOn !== day) {
    if (h >= 20 && acts.includes(day) && since(c, 'soir', day) >= ((c.passe ?? 0) >= 3 ? 7 : 1)) return { scene: 'soir', args: {}, key: 'soir' };
    if (free && h >= 7 && h < 20 && since(c, 'seance', day) >= 3) { const s = seanceAVenir(o); if (s) return { scene: 'seance', args: s.args, key: 'seance' }; }
  }
  if (free && h >= 8 && h < 22 && since(c, 'souvenir', day) >= 5) { const s = souvenirs(o).filter((x) => since(c, x.key, day) >= 30)[0]; if (s) return s; }
  return null;
}

const LEVER = ['Bonjour. On refait la même qu\'hier ?', 'Bonjour. Nouvelle page, petit-déjeuner d\'abord.', 'Bonjour. Rien d\'urgent ce matin, juste ton petit-déjeuner.'];
/** Une petite scène selon l'heure et l'état du jour. */
export function petitMoment(o: Vu, c: Carnet): Choix | null {
  const day = iso(o.now), h = o.now.getHours() + o.now.getMinutes() / 60, p = c.petit?.day === day ? c.petit : null; if (p && (p.n >= 2 || +o.now - p.at < 2 * 36e5)) return null;
  const go = (scene: Moment, text: string, every = 1): Choix | null => (since(c, scene, day) >= every ? { scene, args: { text }, key: scene } : null), todays = o.meals.filter((m) => m.date === day), trained = o.sessions.filter((s) => s.date === day);
  const n = nuits(o, 3), per = o.profile.about?.sessionsPerWeek, week = new Set(o.sessions.filter((s) => noon(s.date) >= weekStart(+o.now)).map((s) => s.date)).size, train = likelyTrainingDay(o, day), at = usualSessionHour(o.sessions), sets = trained.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.length, 0), 0);
  const hier = c.humeur && gap(c.humeur.day, day) === 1 ? c.humeur.v : null, left = Math.round(dailyTargets(o.profile).protein - todays.reduce((a, m) => a + m.protein, 0));
  const habit = [1, 2, 3, 4, 5, 6, 7].filter((i) => o.meals.some((m) => m.meal === 'breakfast' && m.date === dayShift(day, -i))).length;
  const list: (Choix | null | false)[] = [
    h < 5 && go('nuit', 'Hm, il est tard. Tu dors, je dors, et on progresse tous les deux.', 3),
    sets >= 18 && h >= 5 && go('derniere', `${cap(NB[sets] ? mots(sets, true) : String(sets))} séries aujourd'hui.`, 7),
    !!per && week >= per && trained.length > 0 && go('fier', 'Ta semaine de séances est complète.', 7),
    n.length >= 3 && n.every((x) => x < 6.5) && h < 21 && h >= 5 && go('inquiet', 'Trois nuits courtes de suite. On garde la séance, on baisse un peu les charges ?', 5),
    !trained.length && train && at != null && at - h > 0 && at - h <= 1.5 && go('determine', 'Bientôt la séance. Je m\'échauffe déjà.', 2),
    h >= 5 && h < 8 && go('lever', hier != null ? LEVER[hier] : 'Bonjour. Deux minutes, je m\'allume.', hier != null ? 1 : 3),
    h >= 8 && h < 11 && go('matin', hier != null ? LEVER[hier] : todays.length ? 'Bonjour. Tu as déjà pris de l\'avance.' : 'Bonjour. Le petit-déjeuner nous attend.', hier != null ? 1 : 3),
    h >= 11 && h < 14 && habit >= 4 && !todays.some((m) => m.meal === 'breakfast') && go('boude', 'Petit-déjeuner sauté ?', 7),
    h >= 11.5 && h < 14 && left >= 30 && go('midi', `Midi. Il te reste ${left} g de protéines, on s'en occupe.`, 3),
    h >= 14.5 && h < 17 && o.water < 0.4 && go('pause', 'Un verre d\'eau, et je te laisse tranquille.', 3),
    h >= 14 && h < 20 && !train && !trained.length && o.sessions.some((s) => gap(s.date, day) >= 1 && gap(s.date, day) <= 2) && go('detendu', 'Jour de repos. C\'est aussi là que le muscle se construit.', 4),
    h >= 22 && go('fatigue', 'Je baisse la lumière. Tu devrais aussi.', 3),
  ];
  return list.find((x): x is Choix => !!x) ?? null;
}

type Teinte = [number, number, number];
const COULEURS: [RegExp, Teinte][] = [
  [/tomate|fraise|poivron rouge|betterave|framboise|past[eè]que|radis|cerise|grenade/i, [224, 82, 63]], [/carotte|\borange\b|patate douce|abricot|mangue|potiron|courge\b|butternut|cl[eé]mentine|melon|p[eê]che/i, [242, 160, 61]],
  [/ma[iï]s|banane|ananas|citron|poivron jaune/i, [244, 211, 94]], [/brocoli|[eé]pinard|salade|laitue|haricots? verts?|courgette|avocat|kiwi|petits pois|concombre|m[aâ]che|roquette|chou vert|asperge/i, [95, 178, 106]], [/aubergine|myrtille|chou rouge|raisin noir|m[uû]re\b|figue|prune/i, [142, 91, 208]],
];
export const couleursDe = (names: string[]) => COULEURS.filter(([re]) => names.some((n) => re.test(n))).map(([, q]) => q);
/** Ce qui vient d'être noté le fait réagir : une assiette colorée, ou des œufs trois jours de suite. */
export function apresRepas(seen: ReadonlySet<string>, meals: MealEntry[], c: Carnet, day = today()): Choix | null {
  const add = meals.filter((m) => !seen.has(m.id)); if (!add.length || add.length > 12) return null; const now = add.filter((m) => m.date === day); if (!now.length) return null;
  const slot = now[now.length - 1].meal, cs = couleursDe(meals.filter((m) => m.date === day && m.meal === slot).map((m) => m.name));
  if (cs.length >= 3 && since(c, 'plat', day) >= 3) return { scene: 'plat', key: 'plat', args: { couleurs: cs, text: `${cap(mots(cs.length))} couleurs. Voilà une assiette qui me parle.` } };
  const oeuf = (m: MealEntry) => /\b(oeufs?|œufs?|omelette)\b/i.test(m.name) || /œuf/i.test(m.name);
  if (now.some(oeuf) && [1, 2].every((i) => meals.some((m) => m.date === dayShift(day, -i) && oeuf(m))) && since(c, 'complice', day) >= 7) return { scene: 'complice', key: 'complice', args: { text: 'Encore des œufs ? Je n\'ai rien vu.' } };
  return null;
}

/** Note au carnet ce qui vient d'être joué. */
export function noter(c: Carnet, x: Choix, grand: boolean, now = new Date()): Carnet {
  const day = iso(now), vus: Carnet['vus'] = { ...c.vus, [x.key]: day, ...(x.key.startsWith('souvenir') ? { souvenir: day } : {}) }; for (const k in vus) if (/^(record|mot|retour):/.test(k) && gap(vus[k], day) > 60) delete vus[k];
  if (!grand) return { ...c, vus, petit: { day, n: c.petit?.day === day ? c.petit.n + 1 : 1, at: +now } };
  return { ...c, vus, ...(x.scene === 'soir' ? {} : { grand: day }) };
}
