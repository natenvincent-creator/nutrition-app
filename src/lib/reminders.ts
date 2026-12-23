import { MealEntry, MealSlot, Profile, Program, Session, Settings } from '../types';
import { candidates, rescueSnacks, snackTitle, snackTotal } from './gadgets';
import { kindOf } from './goal';
import { habitualMeal } from './habits';
import { preSnack, usualSessionHour } from './moment';
import { dailyTargets, sum } from './nutrition';
import { estSessionKcal, likelyTrainingDay } from './plan';
import { dayShift } from './progress';

export type RemindMode = 'calm' | 'tap' | 'guide';
export type RemindKey = 'morning' | 'lunch' | 'pre' | 'gap' | 'dinner' | 'recap';
type Entry = Omit<MealEntry, 'id' | 'date'>;
/** Ce que fait la notification : aliments à noter d'un appui (`entries`) ou page à ouvrir. */
export interface RemindData { remind: true; key: RemindKey; date: string; slotId?: string; entries?: Entry[]; [k: string]: unknown }
export interface Planned { id: string; key: RemindKey; at: Date; title: string; body: string; data: RemindData }
/** Rappels déjà partis aujourd'hui (pour respecter le maximum du jour). */
export interface SentToday { date: string; keys: RemindKey[] }

export const MODE_MAX: Record<RemindMode, number> = { calm: 2, tap: 3, guide: 5 };
export const KEYS: RemindKey[] = ['morning', 'lunch', 'pre', 'gap', 'dinner', 'recap'];
const IN_MODE: Record<RemindMode, RemindKey[]> = { calm: ['lunch', 'gap', 'dinner', 'recap'], tap: ['lunch', 'gap', 'dinner', 'recap'], guide: KEYS };
const DEFAULT_AT: Record<RemindKey, number> = { morning: 450, lunch: 810, pre: 1035, gap: 1020, dinner: 1230, recap: 1305 };
/** Bornes : jamais la nuit, et un repas noté très en retard ne décale pas tout. */
const BOUNDS: Record<RemindKey, [number, number]> = { morning: [420, 660], lunch: [690, 900], pre: [420, 1260], gap: [900, 1320], dinner: [1110, 1320], recap: [1200, 1350] };

const clamp = (v: number, [a, b]: [number, number]) => Math.max(a, Math.min(b, v));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');
export const minText = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;

/** Les identifiants finissent par l'heure de saisie (8 caractères en base 36, voir `uid`). */
export function loggedAt(id: string): Date | null {
  const t = parseInt(id.slice(-8), 36);
  return t > 1.7e12 && t < 4e12 ? new Date(t) : null;
}

/** Heure à laquelle tu notes d'habitude ce repas (médiane sur 21 jours) ; null avant 3 jours notés le jour même. */
export function learnedMinute(meals: MealEntry[], slotId: string, day: string): number | null {
  const from = dayShift(day, -21), first = new Map<string, number>();
  for (const m of meals) {
    if (m.meal !== slotId || m.date < from || m.date >= day) continue;
    const t = loggedAt(m.id); if (!t || iso(t) !== m.date) continue;
    const min = t.getHours() * 60 + t.getMinutes();
    first.set(m.date, Math.min(first.get(m.date) ?? 1440, min));
  }
  const v = [...first.values()].sort((a, b) => a - b);
  if (v.length < 3) return null;
  return Math.round(v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2);
}

type RemindSettings = Pick<Settings, 'remind' | 'notifications' | 'dayEdits' | 'adaptiveTargets'>;
export interface RemindInput { now: Date; meals: MealEntry[]; slots: MealSlot[]; sessions: Session[]; programs: Program[]; profile: Profile; burned: number; settings: RemindSettings; sent?: SentToday }

export const modeOf = (s: Pick<Settings, 'remind'>): RemindMode => s.remind?.mode ?? 'tap';
export const inMode = (k: RemindKey, mode: RemindMode) => IN_MODE[mode].includes(k);
/** Réglage par rappel ; sans réglage neuf, on respecte les anciens interrupteurs. */
export function isOn(k: RemindKey, s: Pick<Settings, 'remind' | 'notifications'>): boolean {
  if (s.remind?.off) return !s.remind.off.includes(k);
  const o = s.notifications;
  return k === 'lunch' || k === 'dinner' ? o.missedMeal : k === 'gap' ? o.calorieBehind : k === 'recap' ? o.dailyRecap : true;
}

/** Heure d'un rappel et d'où elle vient. `minute` null : pas assez d'informations (séance sans heure connue). */
export function timeOf(k: RemindKey, o: Pick<RemindInput, 'meals' | 'sessions' | 'settings'>, day: string): { minute: number | null; from: 'set' | 'learned' | 'default'; learned?: number } {
  const set = o.settings.remind?.hours?.[k];
  if (set != null) return { minute: set, from: 'set' };
  if (k === 'lunch' || k === 'dinner') {
    const l = learnedMinute(o.meals, k, day);
    if (l != null) return { minute: clamp(Math.ceil((l + 10) / 5) * 5, BOUNDS[k]), from: 'learned', learned: l };
  }
  if (k === 'pre') {
    const edit = o.settings.dayEdits?.date === day ? o.settings.dayEdits.hour : undefined;
    const h = edit ?? usualSessionHour(o.sessions);
    return h == null ? { minute: null, from: 'default' } : { minute: clamp(Math.round(h * 60) - 45, BOUNDS.pre), from: 'learned', learned: Math.round(h * 60) };
  }
  return { minute: DEFAULT_AT[k], from: 'default' };
}
/** Décale un rappel de `step` minutes, sans sortir de ses bornes. */
export const shifted = (k: RemindKey, minute: number, step: number) => clamp(minute + step, BOUNDS[k]);

const strip = ({ id, date, ...e }: MealEntry): Entry => e;

/** Rappels à programmer, d'aujourd'hui aux `days` jours suivants : l'app peut rester fermée sans qu'ils s'arrêtent. */
export function planReminders(o: RemindInput, days = 3): Planned[] {
  const { now, meals, slots, sessions, programs, profile, settings } = o;
  const mode = modeOf(settings), day0 = iso(now), out: Planned[] = [];
  const has = (id: string) => slots.some((s) => s.id === id);
  for (let i = 0; i <= days; i++) {
    const day = dayShift(day0, i), todays = meals.filter((m) => m.date === day);
    const sent = i === 0 && o.sent?.date === day ? o.sent.keys : [];
    const training = likelyTrainingDay({ sessions, programs, profile, edits: settings.dayEdits }, day);
    const planned = settings.adaptiveTargets !== false && training ? estSessionKcal(sessions) : 0;
    const target = dailyTargets(profile, (i ? 0 : o.burned) + planned), eaten = sum(todays);
    const list: Planned[] = [];
    const add = (key: RemindKey, minute: number, title: string, body: string, extra: Partial<RemindData> = {}) => {
      const at = new Date(`${day}T00:00:00`); at.setMinutes(minute);
      if (at > now) list.push({ id: `rappel-${day}-${key}`, key, at, title, body, data: { remind: true, key, date: day, ...extra } });
    };
    for (const key of IN_MODE[mode]) {
      if (sent.includes(key) || !isOn(key, settings)) continue;
      const { minute, learned } = timeOf(key, o, day);
      if (minute == null) continue;
      if (key === 'lunch' || key === 'dinner') {
        if (!has(key) || todays.some((m) => m.meal === key)) continue;
        const name = key === 'lunch' ? 'déjeuner' : 'dîner';
        const usual = mode === 'calm' ? null : habitualMeal(meals, key, day);
        if (usual) {
          const names = usual.items.map((m) => m.name.replace(/\s*\(.*\)/, '')), more = names.length - 3;
          add(key, minute, `Ton ${name} habituel ?`, `${names.slice(0, 3).join(', ')}${more > 0 ? ` et ${more} autre${more > 1 ? 's' : ''}` : ''} : ${n(usual.kcal)} kcal, ${n(usual.protein)} g de protéines.`, { slotId: key, entries: usual.items.map(strip) });
        } else add(key, minute, `${key === 'lunch' ? 'Déjeuner' : 'Dîner'} pas encore noté`, learned != null ? `Tu le notes en général vers ${minText(learned)}.` : 'Appuie pour l\'ajouter.', { slotId: key });
      } else if (key === 'gap') {
        // Dépend de ce qui est mangé : seulement aujourd'hui, et seulement si la journée a commencé à être notée.
        if (i || !todays.length) continue;
        const dined = !has('dinner') || todays.some((m) => m.meal === 'dinner');
        const custom = settings.remind?.hours?.gap;
        // Dîner noté : on regarde ce qu'il manque pour finir la journée. Sinon, un en-cas l'après-midi si tu es loin derrière.
        const goal = dined ? 1 : 0.6;
        if (eaten.kcal >= target.kcal * (dined ? 0.85 : 0.5)) continue;
        // En perte de poids, finir un peu sous sa cible n'est pas un manque : on ne relance que si la journée est vraiment légère ou pauvre en protéines.
        const loss = kindOf(profile) === 'loss';
        if (loss && dined && eaten.kcal >= target.kcal * 0.7 && eaten.protein >= target.protein * 0.8) continue;
        const left = { kcal: Math.min(900, target.kcal * goal - eaten.kcal), protein: Math.max(0, target.protein * goal - eaten.protein) };
        const slotId = has('snack') ? 'snack' : slots[slots.length - 1]?.id;
        const pick = mode === 'calm' || !slotId || (loss && !dined) ? null : rescueSnacks(left, candidates(meals, slotId))[0];
        const t = pick && snackTotal(pick);
        const miss = { kcal: target.kcal - eaten.kcal, protein: Math.max(0, target.protein - eaten.protein) };
        add('gap', dined ? Math.max(custom ?? 0, 1275) : minute, `Il te reste ${n(miss.kcal)} kcal et ${n(miss.protein)} g de protéines`,
          pick && t ? `Une idée : ${snackTitle(pick)}, ${n(t.kcal)} kcal et ${n(t.protein)} g de protéines.` : loss && !dined ? 'Garde un vrai dîner, avec des protéines.' : 'Appuie pour voir ce qui peut les compléter.',
          { slotId, entries: pick && slotId ? pick.map((x) => ({ ...x.entry, meal: slotId })) : undefined });
      } else if (key === 'morning') {
        add(key, minute, `Ta journée : ${n(target.kcal)} kcal, ${n(target.protein)} g de protéines`, training ? 'Séance prévue aujourd\'hui : ta cible en tient compte.' : 'Jour de repos : tes muscles récupèrent, garde tes protéines.');
      } else if (key === 'pre') {
        if (!training) continue;
        const sn = preSnack(profile.weightKg, 0.75);
        const slotId = has('snack') ? 'snack' : slots[slots.length - 1]?.id;
        add(key, minute, 'Ta séance approche', sn.items.length ? `${sn.items[0].title} maintenant : ${sn.carbs} g de glucides.` : 'Pense à manger des glucides avant.', { slotId, entries: slotId ? sn.items.flatMap((x) => x.entries.map((e) => ({ ...e, meal: slotId } as Entry))) : undefined });
      } else if (!i && todays.length) add('recap', minute, 'Ta journée est notée', `${n(eaten.kcal)} kcal sur ${n(target.kcal)}, ${n(eaten.protein)} g de protéines. Appuie pour voir le bilan.`);
    }
    // Le récap ne prend jamais la place d'un rappel utile ; ensuite, dans l'ordre de la journée.
    const room = Math.max(0, MODE_MAX[mode] - sent.length);
    list.sort((a, b) => Number(a.key === 'recap') - Number(b.key === 'recap') || +a.at - +b.at);
    out.push(...list.slice(0, room));
  }
  return out;
}
