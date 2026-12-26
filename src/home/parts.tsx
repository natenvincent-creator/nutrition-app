import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { OlosArt } from '../orb/OlosArt';
import { useViePlaying } from '../vie/activite';
import { useLanded, useLandedStyle, useOlosPlace, usePresence } from '../vie/relais';
import { useOrb } from '../orb/OrbContext';
import { talk } from '../orb/talk';
import { Moment, Focus } from '../lib/moment';
import { FoodBadge } from '../foodIcons';
import { Icon, IconName } from '../icons';
import { hTap } from '../haptics';
import { Button, surface, type } from '../kit';
import { PressScale, c, font, useReveal } from '../ui';

const EDGE = 'rgba(201,184,255,0.34)';

/** Le ciel au-dessus de la cloche : rayons le matin, lune et étoiles le soir. Dessin fixe, aucun calcul par image. */
export const HomeSky = React.memo(function HomeSky({ moment }: { moment: Moment }) {
  const { width: W } = useWindowDimensions();
  if (moment === 'journee') return null;
  const H = 330;
  return (
    <Animated.View entering={FadeIn.duration(900)} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }}>
      <Svg width={W} height={H} viewBox={`0 0 390 ${H}`} preserveAspectRatio="xMidYMin slice">
        {moment === 'matin' ? (<>
          <Defs>
            <LinearGradient id="ray" x1="0" y1="0" x2="0.5" y2="1"><Stop offset="0" stopColor="#FFDCE8" stopOpacity={0.34} /><Stop offset="1" stopColor="#FFDCE8" stopOpacity={0} /></LinearGradient>
          </Defs>
          <Path d="M-30 0 L62 0 L214 300 L96 300 Z" fill="url(#ray)" /><Path d="M96 0 L138 0 L300 310 L246 310 Z" fill="url(#ray)" /><Path d="M170 0 L186 0 L330 260 L308 260 Z" fill="url(#ray)" />
        </>) : (<>
          {([[28, 156, 1.4], [70, 130, 1], [112, 138, 1.2], [160, 48, 1], [206, 60, 1.4], [252, 46, 1.1], [288, 134, 1.2], [318, 208, 1.4], [374, 226, 1], [40, 196, 1], [18, 244, 1.2]] as const).map(([x, y, q], i) => <Circle key={i} cx={x} cy={y} r={q} fill="#EFE8FF" opacity={0.35 + (i % 3) * 0.2} />)}
          <Circle cx={350} cy={160} r={34} fill="#C9B8FF" opacity={0.08} />
          <Path d="M362.5 172.5 A20 20 0 1 1 349 140 A16.500 16.500 0 0 0 362.5 172.5 Z" fill="#DCD0FF" />
        </>)}
      </Svg>
    </Animated.View>);
});

/** Olos et sa phrase. Quand il parle ailleurs dans l'appli, son message passe ici tant qu'il est perché. */
export function OlosLine({ text, onLayout }: { text: string; onLayout?: (y: number, h: number) => void }) {
  const { mood, message, msgId } = useOrb(), acting = useViePlaying(), box = useRef<any>(null), there = usePresence(), here = useLanded() === 'Accueil', fade = useLandedStyle('Accueil'); // parti s'occuper : pas deux Olos à la fois
  useOlosPlace('Accueil', box, 100);
  const shown = message ?? text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Olos : ${shown}. Lui parler`} onPress={() => { hTap(); talk.open(); }}
      onLayout={(e) => onLayout?.(e.nativeEvent.layout.y, e.nativeEvent.layout.height)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, minHeight: 72 }}>
      <View style={{ width: 66, height: 72 }}><View ref={box} collapsable={false} style={{ position: 'absolute', left: -20, top: -22 }}><Animated.View style={fade}><Animated.View style={there}><OlosArt size={100} mood={mood} paused={acting || !here} /></Animated.View></Animated.View></View></View>
      <Animated.View key={message ? msgId : 'line'} entering={FadeIn.duration(260)} style={{ flex: 1, borderRadius: 18, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(12,12,16,0.9)', paddingVertical: 12, paddingHorizontal: 15 }}>
        <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14.5, lineHeight: 20 }}>{shown}</Text>
      </Animated.View>
    </Pressable>);
}

/** La grande carte : une seule chose à faire maintenant. */
export function FocusCard({ focus, title, onMain, second, onSecond, footer }: { focus: Focus; title: string | null; onMain: () => void; second?: string; onSecond?: () => void; footer?: React.ReactNode }) {
  return (
    <Animated.View key={`${focus.kind}-${focus.slotId ?? ''}-${focus.title}`} entering={FadeIn.duration(320)} style={st.focus}>
      <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>{focus.eyebrow}</Text>
      <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 25, lineHeight: 32, marginTop: 5 }}>{focus.title}</Text>
      <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{focus.sub}</Text>
      {focus.items.map((x) => (
        <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
          <FoodBadge name={x.badge} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{x.title}</Text>
            <Text style={[type.footnote, { marginTop: 1 }]}>{x.sub}</Text>
          </View>
        </View>))}
      {(title || second) && <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        {!!title && <View style={{ flex: 1.5 }}><Button title={title} onPress={onMain} /></View>}
        {!!second && <View style={{ flex: title ? 1 : 1.5 }}><Button title={second} variant="secondary" onPress={onSecond!} style={{ paddingHorizontal: 8 }} /></View>}
      </View>}
      {footer}
    </Animated.View>);
}

/** « Ajouté » : confirmation avec annulation, le temps de se raviser. */
export function AddedBar({ text, onUndo }: { text: string; onUndo: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} layout={LinearTransition} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(143,217,182,0.4)', backgroundColor: 'rgba(16,28,23,0.95)', paddingLeft: 14, minHeight: 48, marginBottom: 12 }}>
      <Icon name="check" size={17} color={c.mint} />
      <Text numberOfLines={1} style={{ flex: 1, color: c.text, fontFamily: font.medium, fontSize: 14 }}>{text}</Text>
      <Pressable accessibilityRole="button" onPress={() => { hTap(); onUndo(); }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 }}><Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 14 }}>Annuler</Text></Pressable>
    </Animated.View>);
}

export interface VialItem { label: string; value: number; target: number; unit: string; color: string; fmt?: (v: number) => string; onPress: () => void; hint: string }
/** Les quatre fioles : macronutriments et eau. */
export function Vials({ items, bare }: { items: VialItem[]; bare?: boolean }) {
  const r = useReveal({ dur: 1100 });
  return (
    <View ref={r.ref} collapsable={false} style={[bare ? null : surface.panel, { flexDirection: 'row', paddingVertical: bare ? 6 : 16, paddingHorizontal: 4, marginBottom: 12 }]}>
      {items.map((it, i) => <Vial key={it.label} it={it} v={r.v} delay={0.1 * i} />)}
    </View>);
}
const TUBE_H = 74;
function Vial({ it, v, delay }: { it: VialItem; v: any; delay: number }) {
  const pct = Math.min(1, it.target ? it.value / it.target : 0);
  const lvl = useSharedValue(pct);
  useEffect(() => { lvl.value = withTiming(pct, { duration: 600, easing: Easing.out(Easing.cubic) }); }, [pct]);
  const fill = useAnimatedStyle(() => { const k = Math.max(0, Math.min(1, (v.value - delay) / 0.6)); return { transform: [{ translateY: TUBE_H * (1 - lvl.value * k) }] }; });
  const f = it.fmt ?? ((x: number) => String(Math.round(x)));
  return (
    <PressScale scale={0.95} onPress={it.onPress} outer={{ flex: 1 }}>
      <View accessible accessibilityRole="button" accessibilityLabel={`${it.label} : ${f(it.value)} sur ${f(it.target)} ${it.unit}. ${it.hint}`} style={{ alignItems: 'center' }}>
        <View style={{ width: 36, height: TUBE_H + 2, borderWidth: 1, borderColor: 'rgba(232,242,255,0.36)', backgroundColor: 'rgba(255,255,255,0.05)', borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, overflow: 'hidden' }}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: TUBE_H, backgroundColor: it.color, borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.8)' }, fill]} />
          <View style={{ position: 'absolute', left: 6, top: 8, bottom: 16, width: 2.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.28)' }} />
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 9 }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>{f(it.value)}</Text>/{f(it.target)} {it.unit}</Text>
        <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>{it.label}</Text>
      </View>
    </PressScale>);
}

export interface FoldRow { key: string; icon: IconName; label: string; value: string; color?: string; detail: string; extra?: React.ReactNode; action?: { title: string; go: () => void } }
/** Lignes à ouvrir : la valeur tout de suite, l'explication d'un appui. Une seule ouverte à la fois. */
export function Folds({ rows, open, setOpen, flat }: { rows: FoldRow[]; open: string | null; setOpen: (k: string | null) => void; flat?: boolean }) {
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={[flat ? null : surface.panel, { overflow: 'hidden', marginBottom: flat ? 0 : 12 }]}>
      {rows.map((x, i) => { const on = open === x.key; return (
        <Animated.View layout={LinearTransition.duration(220)} key={x.key} style={i ? { borderTopWidth: 1, borderTopColor: surface.hairline } : undefined}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => { hTap(); setOpen(on ? null : x.key); }} android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingHorizontal: 16 }}>
            <Icon name={x.icon} size={19} color={x.color ?? c.accentSoft} />
            <Text style={{ flex: 1, color: c.text, fontFamily: font.medium, fontSize: 15 }}>{x.label}</Text>
            <Text numberOfLines={1} style={{ maxWidth: 170, color: x.color ?? c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>{x.value}</Text>
            <Icon name={on ? 'up' : 'down'} size={15} color="#7E7992" />
          </Pressable>
          {on && (
            <Animated.View entering={FadeIn.duration(220)} style={{ paddingLeft: 49, paddingRight: 16, paddingBottom: 14, gap: 10 }}>
              <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 }}>{x.detail}</Text>
              {x.extra}
              {x.action && <Pressable accessibilityRole="button" hitSlop={6} onPress={() => { hTap(); x.action!.go(); }} style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: EDGE }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 }}>{x.action.title}</Text></Pressable>}
            </Animated.View>)}
        </Animated.View>); })}
    </Animated.View>);
}

const st = StyleSheet.create({ focus: { borderRadius: 22, borderWidth: 1, borderColor: EDGE, backgroundColor: 'rgba(13,12,19,0.96)', padding: 17, marginBottom: 12 } });
