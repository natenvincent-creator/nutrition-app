import React, { useEffect, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { PLATS, PLATS_COLS, PLATS_ROWS } from './plats';
import { CookTimer, addTime, cook, mmss, stopTimer, useCook } from './session';
import { DISHES } from '../data/recipes';
import { Pick } from '../lib/cuisine';
import { useOrbActions } from '../orb/OrbContext';
import { play } from '../orb/sounds';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { PressScale, c, font } from '../ui';

export const n0 = (v: number) => Math.round(v).toLocaleString('fr-FR');
const names = new Map(DISHES.map((d) => [d.name, d.id]));
/** Le dessin d'un plat noté dans le journal (undefined : ce n'est pas une recette de la Cuisine). */
export const dishIdOf = (name: string) => names.get(name);
export const DishImage = React.memo(function DishImage({ id, size }: { id: string; size: number }) {
  const p = PLATS[id];
  if (!p) return <View style={{ width: size, height: size }} />;
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={p.src} fadeDuration={120} style={{ position: 'absolute', left: -p.x * size, top: -p.y * size, width: PLATS_COLS * size, height: PLATS_ROWS * size }} />
    </View>);
});

/** Halo chaud sous le plat : dessin fixe. */
export const Glow = React.memo(function Glow({ w, h, id = 'g' }: { w: number; h: number; id?: string }) {
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute' }}>
      <Defs><RadialGradient id={`gl${id}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#D9C6FF" stopOpacity={0.42} /><Stop offset="0.55" stopColor="#9B7BFF" stopOpacity={0.13} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0} /></RadialGradient></Defs>
      <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#gl${id})`} />
    </Svg>);
});

/** Le plat arrive en tournant légèrement, comme posé sur la table. Une seule animation, à l'arrivée ou quand le plat change. */
export function ServedDish({ id, size }: { id: string; size: number }) {
  const v = useSharedValue(0);
  useEffect(() => { v.value = 0; v.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }); }, [id]);
  const st = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.6), transform: [{ scale: 0.86 + 0.14 * v.value }, { rotate: `${(1 - v.value) * -26}deg` }] }));
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Glow w={size * 1.24} h={size * 1.24} id={id} /><Animated.View style={st}><DishImage id={id} size={size} /></Animated.View></View>;
}

/** Vignette de la grille. */
export const DishCard = React.memo(function DishCard({ x, w, fav, have, onPress }: { x: Pick; w: number; fav?: boolean; have: boolean; onPress: () => void }) {
  const m = x.miss.length;
  return (
    <PressScale scale={0.97} onPress={onPress} style={{ width: w, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(21,19,27,0.94)', padding: 12 }}>
      <View style={{ alignItems: 'center' }}><DishImage id={x.d.id} size={w - 34} /></View>
      {fav ? <View style={{ position: 'absolute', right: 10, top: 10 }}><Icon name="heart" size={17} color={c.coral} /></View> : null}
      <Text numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 14.5, lineHeight: 19, marginTop: 8, minHeight: 38 }}>{x.d.name}</Text>
      <Text style={{ color: '#D9D3E8', fontFamily: font.medium, fontSize: 12.5, marginTop: 5 }}>{n0(x.p.kcal)} kcal{x.d.batch ? ` / ${x.d.batch.piece}` : ''}, {x.d.min} min</Text>
      <Text style={{ color: '#A7A1B8', fontFamily: font.regular, fontSize: 12.5, marginTop: 1 }}>{Math.round(x.p.protein)} g de protéines</Text>
      {have ? <Text style={{ color: m ? '#A7A1B8' : c.mint, fontFamily: font.medium, fontSize: 12, marginTop: 5 }}>{m ? `Il manque ${m} ingrédient${m > 1 ? 's' : ''}` : 'Tu as tout'}</Text> : null}
    </PressScale>);
});

/** Secondes restantes : seul ce petit composant se redessine. */
export function Left({ end, style }: { end: number; style: any }) {
  const get = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  const [s, setS] = useState(get);
  useEffect(() => { setS(get()); const t = setInterval(() => setS(get()), 500); return () => clearInterval(t); }, [end]);
  return <Text allowFontScaling={false} style={style}>{mmss(s)}</Text>;
}
/** Minuteurs qui tournent, visibles à toutes les étapes. */
export function TimerDock({ timers, onGo }: { timers: CookTimer[]; onGo: (step: number) => void }) {
  if (!timers.length) return null;
  return (
    <View style={{ gap: 8, marginTop: 12 }}>
      {timers.map((t) => (
        <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(233,184,114,0.4)', backgroundColor: 'rgba(38,28,18,0.94)', paddingLeft: 12, minHeight: 48 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${t.label}, revenir à cette étape`} onPress={() => { hTap(); onGo(t.step); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
            <Icon name="timer" size={18} color={c.amber} /><Left end={t.end} style={{ color: c.text, fontFamily: font.num, fontSize: 21, minWidth: 56 }} />
            <Text numberOfLines={1} style={{ flex: 1, color: '#D9CDBB', fontFamily: font.medium, fontSize: 13.5 }}>{t.label}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Ajouter une minute" onPress={() => { hTap(); addTime(t.id, 60); }} style={st.tb}><Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 13 }}>+1 min</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Arrêter le minuteur" onPress={() => { hTap(); stopTimer(t.id); }} style={st.tb}><Icon name="close" size={17} color="#D9CDBB" /></Pressable>
        </View>))}
    </View>);
}
/** Montée une fois dans l'app : fait sonner les minuteurs de cuisine, quelle que soit la page ouverte. */
export function CookTicker() {
  const k = useCook(), { say } = useOrbActions(), sayRef = useRef(say); sayRef.current = say;
  const next = k?.timers.length ? Math.min(...k.timers.map((t) => t.end)) : 0;
  useEffect(() => {
    if (!next) return;
    const i = setInterval(() => {
      const now = Date.now(); if (now < next) return;
      cook.get()?.timers.filter((t) => t.end <= now).forEach((t) => {
        const fresh = now - t.end < 3000, here = AppState.currentState === 'active';
        // app ouverte : l'alarme d'Holmos remplace la notification ; en arrière-plan, on laisse la notification sonner
        if (fresh && here) { play('alarm', true); hSuccess(); Vibration.vibrate([0, 350, 180, 350]); sayRef.current(`${t.label} : c'est l'heure.`, 'ok'); }
        stopTimer(t.id, here);
      });
    }, 400);
    return () => clearInterval(i);
  }, [next]);
  return null;
}
const st = StyleSheet.create({ tb: { minWidth: 46, height: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 } });
