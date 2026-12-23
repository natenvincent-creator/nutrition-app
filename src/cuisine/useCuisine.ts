import { useMemo } from 'react';
import { useStore } from '../store';
import { useDay } from '../lib/day';
import { slotForHour, today } from '../lib/nutrition';
import { Ctx, banned, kindOf, mealGoal } from '../lib/cuisine';
import { Kind } from '../data/recipes';
import { Kitchen } from '../types';

/** Ce que la Cuisine sait de la journée : repas visé, ce qu'il reste à manger, goûts, placard. */
export function useCuisine(slotId?: string) {
  const { slots, settings, setSettings, profile } = useStore(), { target, eaten, todays, burned, trainingDay } = useDay();
  const slot = slotId ?? slotForHour(slots), sl = slots.find((x) => x.id === slot), kind = kindOf(slot, sl?.name ?? '');
  const kitchen = settings.kitchen, day = today(), diet = profile.about?.diet;
  return useMemo(() => {
    const goal = (k?: Kind) => mealGoal({ target, eaten, slots, meals: todays, slot, kind: k });
    const ctx = (k?: Kind): Ctx => ({ goal: goal(k), kitchen, ban: banned(diet), day, trained: burned > 0, training: trainingDay });
    const setKitchen = (f: (k: Kitchen) => Kitchen) => setSettings((p) => ({ ...p, kitchen: f(p.kitchen ?? {}) }));
    const toggle = (key: 'have' | 'no' | 'fav', id: string) => setKitchen((k) => { const xs = k[key] ?? []; return { ...k, [key]: xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id] }; });
    return { slot, slotName: sl?.name ?? 'Repas', kind, kitchen, day, goal, ctx, setKitchen, toggle };
  }, [slots, slot, sl?.name, kind, kitchen, day, diet, target, eaten, todays, burned, trainingDay, setSettings]);
}
