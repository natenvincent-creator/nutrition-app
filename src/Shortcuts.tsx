import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { c, font } from './ui';
import { surface, type } from './kit';
import { hSuccess, hTap } from './haptics';
import { uid, useStore } from './store';
import { slotForHour, sum, today } from './lib/nutrition';
import { fnum } from './lib/suivi';
import { dayShift, foodWaterOn, waterOn } from './lib/progress';
import { useLive } from './sport/live';
import { makeWeighIn, weighHint } from './lib/weighRoutine';

let show: ((nav: any) => void) | null = null;
/** Ouvre le panneau de raccourcis (appui long sur le bouton central de la barre). */
export const openShortcuts = (nav: any) => show?.(nav);

export function ShortcutsHost() {
  const [nav, setNav] = useState<any>(null);
  useEffect(() => { show = (n) => setNav(n); return () => { show = null; }; }, []);
  return nav ? <Panel nav={nav} onClose={() => setNav(null)} /> : null;
}

const l1 = (ml: number) => `${fnum(ml / 1000, 2)} L`;

/** Tout ce qu'on note dans la journée, sans changer de page quand c'est possible (eau, poids). */
function Panel({ nav, onClose }: { nav: any; onClose: () => void }) {
  const ins = useSafeAreaInsets(), live = useLive();
  const { slots, water, setWater, meals, setMeals, weighIns, setWeighIns, profile, setProfile, settings } = useStore();
  const td = today(), v = useSharedValue(0), closing = useRef(false);
  const last = weighIns.reduce((a, w) => (!a || w.date > a.date ? w : a), null as (typeof weighIns)[number] | null);
  const [weigh, setWeigh] = useState(false), [kg, setKg] = useState(last?.weightKg ?? profile.weightKg);
  // action annulable, affichée en bas du panneau
  const [done, setDone] = useState<{ text: string; back: () => void } | null>(null);
  useEffect(() => { v.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }); }, []);
  const close = (then?: () => void) => {
    if (closing.current) return; closing.current = true;
    v.value = withTiming(0, { duration: 160 }); setTimeout(() => { onClose(); then?.(); }, 165);
  };
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => s.remove(); }, []);
  const scrim = useAnimatedStyle(() => ({ opacity: v.value }));
  const panel = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 60 }] }));

  const slot = slots.find((s) => s.id === slotForHour(slots)), meal = slot?.id;
  const yd = dayShift(td, -1);
  const yest = meals.filter((m) => m.date === yd && m.meal === meal), already = meals.some((m) => m.date === td && m.meal === meal);
  const ml = waterOn(water, td) + foodWaterOn(meals, td);
  const go = (r: string, p?: any) => () => close(() => nav.navigate(r, p));
  const drink = () => {
    const id = uid(); setWater((p) => [...p, { id, date: td, ml: 250 }]); hSuccess();
    setDone({ text: `25 cl ajoutés, ${l1(ml + 250)} sur ${l1(settings.waterGoalMl)}`, back: () => setWater((p) => p.filter((x) => x.id !== id)) });
  };
  const repeat = () => {
    const add = yest.map((m) => ({ ...m, id: uid(), date: td })), ids = new Set(add.map((m) => m.id));
    setMeals((p) => [...p, ...add]); hSuccess();
    setDone({ text: `${slot?.name ?? 'Repas'} d'hier ajouté, ${Math.round(sum(yest).kcal)} kcal`, back: () => setMeals((p) => p.filter((m) => !ids.has(m.id))) });
  };
  const saveKg = () => {
    const before = weighIns, w0 = profile.weightKg;
    setWeighIns((p) => [...p.filter((x) => x.date !== td), makeWeighIn(uid(), td, kg, settings)]); setProfile({ ...profile, weightKg: kg }); hSuccess(); setWeigh(false);
    setDone({ text: `Pesée enregistrée, ${fnum(kg, 1)} kg`, back: () => { setWeighIns(before); setProfile({ ...profile, weightKg: w0 }); } });
  };
  const tiles: { l: string; s?: string; icon: IconName; col?: string; go: () => void; off?: boolean }[] = [
    { l: 'Scanner', s: 'Ajout direct', icon: 'barcode', go: go('Scan', { meal, date: td }) },
    { l: 'Dicter', s: 'Mon repas', icon: 'mic', go: go('Dictée', { mode: 'repas' }) },
    { l: 'Chercher', s: 'Un aliment', icon: 'search', go: go('Ajouter', { meal, date: td }) },
    { l: 'Photo', s: 'Mon assiette', icon: 'camera', go: go('Photo') },
    { l: 'Eau', s: '+ 25 cl', icon: 'drop', col: c.cyan, go: drink },
    { l: 'Me peser', s: last ? `${fnum(last.weightKg, 1)} kg` : undefined, icon: 'scale', col: c.mint, go: () => { setWeigh((x) => !x); setDone(null); } },
    { l: live ? 'Reprendre' : 'Séance', s: live ? 'En cours' : 'Lancer', icon: 'dumbbell', col: c.amber, go: live ? go('SportLive') : go('Sport') },
    { l: 'Olos', s: 'Une question', icon: 'sparkle', go: go('Olos') },
  ];
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 60 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,4,8,0.66)' }, scrim]}><Pressable accessibilityLabel="Fermer" style={{ flex: 1 }} onPress={() => close()} /></Animated.View>
      <Animated.View accessibilityViewIsModal style={[st.panel, { paddingBottom: Math.max(ins.bottom, 12) + 14 }, panel]}>
        <View style={st.grab} />
        <Text accessibilityRole="header" style={type.title}>Raccourcis</Text>
        <View style={st.grid}>
          {tiles.map((t) => (
            <Pressable key={t.l} accessibilityRole="button" accessibilityLabel={t.s ? `${t.l}, ${t.s}` : t.l} onPress={() => { hTap(); t.go(); }} style={({ pressed }) => [st.tile, pressed && { backgroundColor: 'rgba(201,184,255,0.12)' }]}>
              <Icon name={t.icon} size={23} color={t.col ?? c.accentSoft} stroke={1.6} />
              <Text numberOfLines={1} style={st.l}>{t.l}</Text>
              {t.s ? <Text numberOfLines={1} style={st.s}>{t.s}</Text> : null}
            </Pressable>))}
        </View>
        {weigh ? (
          <View style={st.line}>
            <Round icon="minus" label="Moins 100 g" onPress={() => setKg((x) => Math.max(30, Math.round((x - 0.1) * 10) / 10))} />
            <Text style={st.kg}>{fnum(kg, 1)}<Text style={st.s}> kg</Text></Text>
            <Round icon="plus" label="Plus 100 g" onPress={() => setKg((x) => Math.min(300, Math.round((x + 0.1) * 10) / 10))} />
            <Pressable accessibilityRole="button" onPress={saveKg} style={st.ok}><Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 15 }}>Enregistrer</Text></Pressable>
          </View>) : null}
        {weigh && weighHint(settings) ? <Text style={[st.s, { marginTop: 8, color: weighHint(settings)!.ok ? c.ok : c.amber }]}>{weighHint(settings)!.text}</Text> : null}
        {!weigh && !done && yest.length && !already ? (
          <Pressable accessibilityRole="button" onPress={repeat} style={st.line}>
            <Icon name="copy" size={19} color={c.accentSoft} />
            <View style={{ flex: 1 }}><Text style={st.rowT}>{slot?.name} comme hier</Text><Text numberOfLines={1} style={st.s}>{yest.map((m) => m.name).join(', ')}</Text></View>
            <Text style={st.rowT}>{Math.round(sum(yest).kcal)} kcal</Text>
          </Pressable>) : null}
        {done && !weigh ? (
          <View style={[st.line, { borderColor: 'rgba(143,217,182,0.4)' }]}>
            <Icon name="check" size={19} color={c.ok} />
            <Text style={[st.rowT, { flex: 1 }]}>{done.text}</Text>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { hTap(); done.back(); setDone(null); }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>Annuler</Text></Pressable>
          </View>) : null}
      </Animated.View>
    </View>);
}
/** Appui = 100 g ; maintien = défile. */
function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const t = useRef<any>(null), stop = () => { clearInterval(t.current); t.current = null; };
  useEffect(() => stop, []);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} delayLongPress={280} onPress={() => { hTap(); onPress(); }} onLongPress={() => { t.current = setInterval(onPress, 70); }} onPressOut={stop} style={st.round}><Icon name={icon} size={18} color={c.text} /></Pressable>;
}
const st = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: surface.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: 'rgba(201,184,255,0.22)', paddingHorizontal: 16, paddingTop: 10, gap: 14 },
  grab: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, justifyContent: 'space-between' },
  tile: { width: '23.5%', minHeight: 92, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  l: { color: c.text, fontFamily: font.semi, fontSize: 13, marginTop: 9 }, s: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)', paddingHorizontal: 14, paddingVertical: 8 },
  rowT: { color: c.text, fontFamily: font.medium, fontSize: 14 }, kg: { flex: 1, textAlign: 'center', color: c.text, fontFamily: font.num, fontSize: 28 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  ok: { height: 44, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.light },
});
