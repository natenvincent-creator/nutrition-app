import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uid, useStore } from '../store';
import { Line, amount, dish, entryOf, leftover, stepText } from '../lib/cuisine';
import { PANTRY } from '../data/pantry';
import { cook, endCook, startTimer, useCook } from '../cuisine/session';
import { DishImage, ServedDish, TimerDock, n0 } from '../cuisine/parts';
import { FoodBadge } from '../foodIcons';
import { useOrbActions } from '../orb/OrbContext';
import { hMed, hSuccess, hTap, hTick } from '../haptics';
import { Icon } from '../icons';
import { Button, EmptyState } from '../kit';
import { c, font } from '../ui';

/** Mode cuisine : une étape par écran, lisible à un mètre, écran toujours allumé. On ne perd jamais sa place. */
export default function Cuisiner({ navigation }: any) {
  useKeepAwake();
  const k = useCook(), ins = useSafeAreaInsets(), { width: W } = useWindowDimensions(), { slots, setMeals, setSettings } = useStore(), { say, absorb } = useOrbActions();
  const [eaten, setEaten] = useState(1), [kept, setKept] = useState<number | null>(null), [liked, setLiked] = useState<1 | -1 | null>(null);
  const v = useSharedValue(1), dir = useRef(1), step = k?.step ?? 0;
  useEffect(() => { v.value = 0; v.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }); }, [step]);
  const slide = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateX: (1 - v.value) * 36 * dir.current }] }));
  const leave = () => (navigation.canGoBack() ? navigation.goBack() : navigation.popTo('Tabs'));
  const d = k && dish(k.dish);
  const go = (n: number) => { if (!d) return; const to = Math.max(0, Math.min(d.steps.length + 1, n)); if (to === step) return; dir.current = to > step ? 1 : -1; hTick(); cook.set((x) => ({ ...x, step: to })); };
  const back = useRef(() => {}); back.current = () => (step > 0 ? go(step - 1) : leave());
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { back.current(); return true; }); return () => h.remove(); }, []);
  if (!k || !d) return <View style={[st.page, { justifyContent: 'center' }]}><EmptyState icon="book2" title="Aucune recette en cours" body="Choisis un plat dans la Cuisine." action="Retour" onAction={leave} /></View>;

  const total = d.steps.length, now = step >= 1 && step <= total ? d.steps[step - 1] : null, mult = d.batch ? 1 : k.parts;
  const line = (key: string) => k.portion.lines.find((l) => l.key === key), qty = (l: Line) => amount(l.use, l.g * mult);
  // une quantité partagée entre deux étapes n'est affichée qu'une fois : la première
  const first = (key: string) => d.steps.findIndex((s) => s.use.includes(key)) === step - 1;
  const running = now && k.timers.find((t) => t.step === step), others = k.timers.filter((t) => t.step !== step);
  const ready = k.ready ?? [], word = (n: number) => (d.batch ? (n > 1 ? d.batch.pieces : d.batch.piece) : n > 1 ? 'portions' : 'portion');
  const rest = Math.max(0, k.parts - eaten), save = d.keep ? Math.min(rest, kept ?? rest) : 0, slot = slots.find((x) => x.id === k.meal) ?? slots[0];
  const finish = () => {
    if (eaten) setMeals((p) => [...p, { ...entryOf(d.name, k.portion, eaten, slot?.id ?? k.meal, k.date), id: uid() }]);
    setSettings((p) => { const x = p.kitchen ?? {}; return { ...p, kitchen: { ...x, done: [...(x.done ?? []), { dish: d.id, date: k.date }].slice(-120), ...(liked ? { opinion: { ...x.opinion, [d.id]: liked } } : {}), ...(save ? { left: [...(x.left ?? []), leftover(uid(), d, k.portion, save, k.date)] } : {}) } }; });
    hSuccess(); if (eaten) absorb(); say(save ? `C'est noté. ${save} ${word(save)} au frigo pour plus tard.` : 'C\'est noté. Bon appétit.', 'ok');
    endCook(); navigation.popTo('Tabs', { screen: 'Journal', params: { view: eaten ? 'journal' : 'cuisine', at: Date.now() } });
  };
  return (
    <View style={[st.page, { paddingTop: ins.top + 6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quitter, la recette reste en cours" onPress={() => { hTap(); leave(); }} style={st.ib}><Icon name="down" size={22} color="#D9D3E8" /></Pressable>
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', color: '#B9B4C8', fontFamily: font.medium, fontSize: 14 }}>{d.name}</Text>
        <View style={[st.ib, { width: 52 }]}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>{now ? `${step} / ${total}` : ''}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>{d.steps.map((_, i) => <Pressable key={i} accessibilityLabel={`Étape ${i + 1}`} onPress={() => go(i + 1)} hitSlop={{ top: 10, bottom: 10 }} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < step - 1 || step > total ? c.accent : i === step - 1 ? c.light : 'rgba(255,255,255,0.14)' }} />)}</View>
      <TimerDock timers={others} onGo={go} />

      <Animated.View style={[{ flex: 1 }, slide]}>
        <ScrollView overScrollMode="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 22, paddingBottom: 24, flexGrow: 1 }}>
          {step === 0 && (<>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><DishImage id={d.id} size={92} /><View style={{ flex: 1 }}><Text accessibilityRole="header" style={st.t}>Sors tout d'abord</Text><Text style={st.sub}>{d.batch ? `Pour ${k.parts} ${d.batch.pieces}` : `Pour ${k.parts} ${word(k.parts)}`}{d.gear.length ? `, avec : ${d.gear.join(', ')}` : ''}</Text></View></View>
            <View style={{ marginTop: 14 }}>{k.portion.lines.map((l) => { const on = ready.includes(l.key), a = qty(l); return (
              <Pressable key={l.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => { hTick(); cook.set((x) => ({ ...x, ready: on ? ready.filter((y) => y !== l.key) : [...ready, l.key] })); }} style={[st.check, on && { opacity: 0.45 }]}>
                <View style={[st.box, on && { backgroundColor: c.mint, borderColor: c.mint }]}>{on ? <Icon name="check" size={15} color={c.ink} stroke={2.4} /> : null}</View>
                <Text style={{ flex: 1, color: c.text, fontFamily: font.medium, fontSize: 16 }}>{PANTRY[l.use].name}</Text>
                <View style={{ alignItems: 'flex-end' }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16 }}>{a.main}</Text>{a.also ? <Text style={st.sub}>{a.also}</Text> : null}</View>
              </Pressable>); })}</View>
          </>)}

          {now && (<>
            <Text accessibilityRole="header" style={st.t}>{now.t}</Text>
            {now.use.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>{now.use.map((key) => { const l = line(key); if (!l) return null; return (
              <View key={key} style={st.pill}><FoodBadge name={PANTRY[l.use].name} size={28} /><View><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>{PANTRY[l.use].name.split(',')[0]}</Text><Text style={[st.sub, { color: '#C6C1D3' }]}>{first(key) ? [qty(l).main, qty(l).also].filter(Boolean).join(', ') : 'le reste'}</Text></View></View>); })}</View>}
            <Text style={{ color: '#EDE9F7', fontFamily: font.regular, fontSize: 21, lineHeight: 31, marginTop: 18 }}>{stepText(now.d, k.swaps)}</Text>
            {now.cue ? <View style={st.cue}><Icon name="eye" size={20} color={c.mint} /><View style={{ flex: 1 }}><Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 13.5 }}>Le bon signe</Text><Text style={{ color: '#DCEFE5', fontFamily: font.regular, fontSize: 16.5, lineHeight: 23, marginTop: 2 }}>{stepText(now.cue, k.swaps).replace(/^./, (x) => x.toUpperCase())}</Text></View></View> : null}
            {running ? <TimerDock timers={[running]} onGo={() => {}} />
              : now.min ? <Pressable accessibilityRole="button" onPress={() => { hMed(); startTimer(step, now.t, now.min! * 60); }} style={({ pressed }) => [st.timer, pressed && { opacity: 0.75 }]}><Icon name="timer" size={21} color={c.amber} /><Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 16.5 }}>Lancer {now.min} min</Text></Pressable> : null}
          </>)}

          {step > total && (<>
            <View style={{ alignItems: 'center' }}><ServedDish id={d.id} size={Math.min(240, W * 0.58)} /></View>
            <Text accessibilityRole="header" style={[st.t, { textAlign: 'center', marginTop: 6 }]}>À table</Text>
            <Text style={[st.sub, { textAlign: 'center', fontSize: 14.5, lineHeight: 20 }]}>{eaten ? `${n0(k.portion.kcal * eaten)} kcal et ${Math.round(k.portion.protein * eaten)} g de protéines vont dans : ${slot?.name}` : 'Rien ne sera noté pour l\'instant'}</Text>
            <View style={{ marginTop: 18, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.03)', paddingHorizontal: 16 }}>
              <Count l="Tu en manges" v={eaten} max={k.parts} unit={word(eaten)} onChange={(x) => { setEaten(x); setKept(null); }} />
              {d.keep > 0 && rest > 0 ? <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}><Count l="Tu gardes au frigo" v={save} max={rest} unit={word(save)} onChange={setKept} /></View> : null}
            </View>
            {save ? <Text style={[st.sub, { marginTop: 8 }]}>À finir dans les {d.keep} jours. Holmos te le rappelle dans la Cuisine.</Text> : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>{([[1, 'À refaire'], [-1, 'Pas pour moi']] as const).map(([x, l]) => <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: liked === x }} onPress={() => { hTick(); setLiked(liked === x ? null : x); }} style={[st.op, liked === x && { borderColor: x > 0 ? c.mint : c.coral, backgroundColor: x > 0 ? 'rgba(143,217,182,0.14)' : 'rgba(240,138,108,0.14)' }]}><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>{l}</Text></Pressable>)}</View>
          </>)}
        </ScrollView>
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: 10, paddingBottom: ins.bottom + 14, paddingTop: 10 }}>
        {step > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Étape précédente" onPress={() => go(step - 1)} style={st.prev}><Icon name="back" size={22} color={c.text} /></Pressable> : null}
        <Pressable accessibilityRole="button" onPress={() => { if (step > total) finish(); else go(step + 1); }} style={({ pressed }) => [st.next, pressed && { opacity: 0.85 }]}><Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 17.5 }}>{step === 0 ? 'C\'est parti' : step < total ? 'Étape suivante' : step === total ? 'C\'est prêt' : eaten ? 'Ajouter à mon journal' : 'Terminer'}</Text></Pressable>
      </View>
    </View>);
}
const Count = ({ l, v, max, unit, onChange }: { l: string; v: number; max: number; unit: string; onChange: (v: number) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 66, gap: 8 }}>
    <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15.5 }}>{l}</Text><Text style={st.sub}>{v} {unit}</Text></View>
    {([['minus', -1], ['plus', 1]] as const).map(([i, n]) => { const off = v + n < 0 || v + n > max; return <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${l}, ${n > 0 ? 'plus' : 'moins'}`} disabled={off} onPress={() => { hTick(); onChange(v + n); }} style={[st.ib, { borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }, off && { opacity: 0.35 }]}><Icon name={i} size={19} color={c.text} /></Pressable>; })}
  </View>);
const st = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0B0910', paddingHorizontal: 18 },
  ib: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  t: { color: c.text, fontFamily: font.display, fontSize: 30, lineHeight: 37 }, sub: { color: '#A7A1B8', fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 56, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
  box: { width: 26, height: 26, borderRadius: 9, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.04)', paddingVertical: 7, paddingLeft: 8, paddingRight: 13 },
  cue: { flexDirection: 'row', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(143,217,182,0.32)', backgroundColor: 'rgba(20,38,32,0.7)', padding: 14, marginTop: 20 },
  timer: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(233,184,114,0.5)', backgroundColor: 'rgba(38,28,18,0.9)', marginTop: 16 },
  op: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  prev: { width: 62, height: 60, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  next: { flex: 1, height: 60, borderRadius: 18, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
});
