import React, { memo } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Canvas, Group, LinearGradient as SkGradient, Path as SkPath, Rect as SkRect, Skia, vec } from '@shopify/react-native-skia';
import { c, font, Counted, useCountUp, useReveal, PressScale } from './ui';
import { SeamNumber } from './serre';
import { HOME_PLANTS } from './orb/intro/art';
import { BigImage } from './nav/near';
import { DayGlow, DaylightWash, Sway } from './serrePages';

const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

// Repère du dessin : 390 de large, on affiche la bande y = 80 → 464 (cloche + socle).
/** Hauteur au-dessus de la cloche couverte par la lumière (en-tête et barre d'état). */
const HEAD = 120;
const VB_Y = 80, VB_H = 384, VB_FULL = 684, FLOOR = 406, TOP = 256;
const DOME_D = 'M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406Z';
const DOME_PATH = Skia.Path.MakeFromSVGString(DOME_D)!;
const WAVE = Skia.Path.MakeFromSVGString('M60 0 C110 -5 150 5 195 0 S290 -6 330 0')!;

/** Le dessin fixe (scripts/intro/art.js), partagé avec l'intro qui se termine dessus. */
const Scene = memo(({ w, h }: { w: number; h: number }) => <BigImage source={require('../assets/intro/scene-accueil.webp')} fadeDuration={0} resizeMode="stretch" style={{ width: w, height: h }} />);

/**
 * Accueil « Serre vivante » : l'éclat solaire flotte dans la cloche de verre. Olos y envoie sa sève, qui monte
 * jusqu'au niveau des calories consommées ; le chiffre des calories restantes s'allume dans la lumière.
 */
/** Position de la cloche à l'écran (pour que l'intro se termine exactement sur l'accueil). */
export const homeAnchor: { y?: number } = {};

export function SerreHome({ left, eaten, target, burned, planned = 0, sky }: { sky?: React.ReactNode; left: number; eaten: number; target: number; burned: number; planned?: number }) {
  const { width: W } = useWindowDimensions();
  const k = W / 390, H = VB_H * k;
  const r = useReveal({ color: c.accent, dur: 1900, point: (x, y, ww, hh) => ({ x: x + 60 * k, y: y + hh - 40 * k }) });
  const pct = Math.min(1, target ? eaten / target : 0);
  const level = Math.max(10, (FLOOR - TOP) * pct);

  // La sève monte sur le GPU (Skia) : avant, un dessin SVG de la largeur de l'écran était redessiné par le processeur à chaque image pendant l'arrivée.
  const sapH = useDerivedValue(() => level * cl(r.v.value / 0.85));
  const sapY = useDerivedValue(() => FLOOR - sapH.value);
  const sapRectH = useDerivedValue(() => sapH.value + 2);
  const sapFrom = useDerivedValue(() => vec(0, FLOOR - sapH.value));
  const sapTo = useDerivedValue(() => vec(0, FLOOR + 2));
  const waveT = useDerivedValue(() => [{ translateY: FLOOR - sapH.value }]);
  const waveO = useDerivedValue(() => (r.v.value > 0.02 ? 1 : 0));
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.45) / 0.4), transform: [{ translateY: 8 * (1 - cl((r.v.value - 0.45) / 0.4)) }] }));
  const flash = useAnimatedStyle(() => ({ opacity: 0.9 * Math.sin(Math.PI * cl((r.v.value - 0.05) / 0.5)) }));
  const Y = (y: number) => (y - VB_Y) * k;

  return (
    <View ref={r.ref} collapsable={false} onLayout={() => r.ref.current?.measureInWindow?.((_x: number, y: number) => { if (y > 0) homeAnchor.y = y; })} style={{ width: W, height: H, marginHorizontal: -16, marginBottom: 4 }}>
      {/* le décor complet (serre + paillasse) passe derrière les fioles et les repas */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: VB_FULL * k }}><Scene w={W} h={VB_FULL * k} /></View>
      <Sway items={HOME_PLANTS} k={k} W={W} H={VB_FULL * k} y0={VB_Y} v={r.v} at={0.25} />
      {/* la lumière part du haut de la page (sous l'en-tête), sinon on voit une bande à la jonction */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -HEAD, height: H * 0.85 + HEAD }}>
        <DaylightWash height={H * 0.85 + HEAD} />
        {sky}
      </View>
      <DayGlow cx={W / 2} cy={Y(234)} pct={pct} v={r.v} />
      {/* la sève d'Olos (= calories consommées) */}
      <Canvas pointerEvents="none" style={{ position: 'absolute', width: W, height: H }}>
        <Group transform={[{ scale: k }, { translateY: -VB_Y }]} clip={DOME_PATH}>
          <SkRect x={60} y={sapY} width={270} height={sapRectH}>
            <SkGradient start={sapFrom} end={sapTo} colors={['rgba(205,190,255,0.85)', 'rgba(138,107,240,0.62)', 'rgba(42,24,104,0.75)']} positions={[0, 0.15, 1]} />
          </SkRect>
          <SkPath path={WAVE} style="stroke" strokeWidth={1.2} color="#EFE8FF" opacity={waveO} transform={waveT} />
        </Group>
      </Canvas>
      {/* éclair de l'éclat quand la sève arrive */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 60 * k, top: Y(234) - 60 * k, width: 120 * k, height: 120 * k, borderRadius: 60 * k, backgroundColor: 'rgba(226,216,255,0.22)', shadowColor: '#C9B8FF', shadowOpacity: 1, shadowRadius: 30 }, flash]} />
      {/* le chiffre, dans la lumière de la cloche */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: Y(292), alignItems: 'center' }, text]}>
        <Text style={{ color: '#E9E2FF', fontFamily: font.regular, fontSize: 12.5, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8 }}>Calories restantes</Text>
        <Counted value={left} v={r.v} from={0.5} to={1}>{(shown) => (<SeamNumber value={n(shown)} size={Math.round(66 * Math.min(1.1, k))} v={r.v} />)}</Counted>
      </Animated.View>
      {/* plaque gravée du socle */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 88 * k, width: 214 * k, top: Y(418), height: 26 * k, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#E3DAFF', fontFamily: font.regular, fontSize: 11 }}>{n(eaten)} sur {n(target)} kcal aujourd'hui</Text>
      </View>
      {burned <= 0 && planned > 0 && <Text style={{ position: 'absolute', alignSelf: 'center', top: Y(452), color: c.amber, fontFamily: font.medium, fontSize: 12 }}>+{n(planned)} kcal prévus pour ta séance</Text>}
      {burned > 0 && <Text style={{ position: 'absolute', alignSelf: 'center', top: Y(452), color: c.amber, fontFamily: font.medium, fontSize: 12 }}>+{n(burned)} kcal grâce au sport</Text>}
    </View>);
}

type VialItem = { label: string; value: number; target: number; unit: string; color: string; warn?: boolean; fmt?: (v: number) => string; onPress?: () => void };

/** Les fioles sur leur support : Olos les remplit à l'arrivée de sa sève. */
export function VialRack({ items }: { items: VialItem[] }) {
  const r = useReveal({ dur: 1200 });
  return (
    <View ref={r.ref} collapsable={false} style={{ marginBottom: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 4 }}>
        {items.map((it, i) => <Vial key={it.label} it={it} v={r.v} delay={0.12 * i} />)}
      </View>
      {/* support en acier */}
      <View style={{ height: 5, borderRadius: 3, marginTop: -2, marginHorizontal: 2, backgroundColor: '#5E5A70', borderTopWidth: 1, borderTopColor: '#CFCADF' }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 }}>
        {items.map((it) => (
          <View key={it.label} style={{ width: 80, alignItems: 'center' }}>
            <Text style={{ color: '#A9B4AE', fontFamily: font.regular, fontSize: 11.5 }}>{it.label}</Text>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 21, marginTop: 1 }}>{it.fmt ? it.fmt(it.value) : Math.round(it.value)}</Text>
            <Text style={{ color: '#7F8A85', fontFamily: font.regular, fontSize: 10.5 }}>/ {it.fmt ? it.fmt(it.target) : it.target} {it.unit}</Text>
          </View>))}
      </View>
    </View>);
}
function Vial({ it, v, delay }: { it: VialItem; v: any; delay: number }) {
  const pct = Math.min(1, it.target ? it.value / it.target : 0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: `${100 * (1 - cl((v.value - 0.2 - delay) / 0.6))}%` }] }));
  // Jauge dépassée : la fiole tremble une fois, le liquide vire à l'ambre puis au rouge, deux gouttes coulent du col.
  const w = useSharedValue(0), drip = useSharedValue(0);
  React.useEffect(() => {
    if (!it.warn) { w.value = withTiming(0, { duration: 250 }); drip.value = 0; return; }
    w.value = withDelay(500, withSequence(withTiming(1, { duration: 420 }), withTiming(1, { duration: 700 })));
    drip.value = withDelay(900, withRepeat(withTiming(1, { duration: 1500, easing: Easing.in(Easing.quad) }), 3, false));
  }, [it.warn]);
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.sin(w.value * 38) * 3.5 * (1 - w.value * 0.4) * (w.value > 0.5 ? 0 : 1)}deg` }] }));
  const tint = useAnimatedStyle(() => ({ opacity: w.value }));
  const d1 = useAnimatedStyle(() => ({ opacity: drip.value > 0 ? 1 - drip.value : 0, transform: [{ translateY: drip.value * 30 }] }));
  const body = (
    <Animated.View style={[{ width: 80, alignItems: 'center' }, shake]}>
      <View style={{ width: 26, height: 8, borderRadius: 2, backgroundColor: '#8C86A6', borderTopWidth: 1, borderTopColor: '#E6E1F5' }} />
      <View style={{ width: 20, height: 64, marginTop: -1, borderRadius: 10, borderWidth: 1, borderColor: it.warn ? 'rgba(255,107,94,0.9)' : 'rgba(232,242,255,0.38)', backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden', justifyContent: 'flex-end', ...(it.warn ? { shadowColor: '#FF6B5E', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null) }}>
        <Animated.View style={[{ width: '100%', height: `${100 * Math.max(0.04, it.warn ? 1 : pct)}%`, backgroundColor: it.color, opacity: it.warn ? 1 : 0.9, borderTopWidth: 1.5, borderTopColor: '#FFFFFF' }, fill]}>
          {it.warn && <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#FF6B5E' }, tint]} />}
        </Animated.View>
        <View style={{ position: 'absolute', left: 3, top: 6, bottom: 10, width: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.35)' }} />
      </View>
      {it.warn && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 6, left: 40 + 12, width: 7, height: 11, borderRadius: 4, backgroundColor: '#FF6B5E' }, d1]} />}
      {it.warn && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 6, left: 40 - 19, width: 7, height: 11, borderRadius: 4, backgroundColor: '#FF6B5E', marginTop: 10 }, d1]} />}
    </Animated.View>);
  return it.onPress ? <PressScale scale={0.93} onPress={it.onPress}>{body}</PressScale> : body;
}

/** Étiquette de spécimen (un repas) : numéro, nom, détail, calories. */
export function SpecimenTag({ index, title, sub, kcal, empty, accent = '#9B7BFF', onPress, morph }: { index: number; title: string; sub: string; kcal?: number; empty?: boolean; accent?: string; onPress: () => void; morph?: string }) {
  const r = useReveal({ color: accent, dur: 900, point: (x, y, w, h) => ({ x: x + 2, y: y + h / 2 }) });
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleY: cl(r.v.value / 0.5) }] }));
  const body = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.3) / 0.5), transform: [{ translateX: 6 * (1 - cl((r.v.value - 0.3) / 0.5)) }] }));
  return (
    <PressScale morph={morph} onPress={onPress} style={{ marginBottom: 10 }}>
      <View ref={r.ref} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, borderTopRightRadius: 18, borderBottomRightRadius: 18, backgroundColor: 'rgba(18,16,26,0.9)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.16)', opacity: empty ? 0.75 : 1 }}>
        <Animated.View style={[{ position: 'absolute', left: -1, top: -1, bottom: -1, width: 3, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, backgroundColor: accent }, bar]} />
        <View style={{ position: 'absolute', left: -4, top: '50%', marginTop: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#EDE5FF', shadowColor: accent, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} />
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }, body]}>
          <Text style={{ color: '#B9A3FF', fontFamily: font.num, fontSize: 13, width: 20 }}>{String(index).padStart(2, '0')}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.display, fontSize: 16.5 }}>{title}</Text>
            <Text numberOfLines={1} style={{ color: '#8C9590', fontFamily: font.regular, fontSize: 12, marginTop: 1 }}>{sub}</Text>
          </View>
          {empty
            ? <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.accentSoft, fontSize: 16, lineHeight: 18 }}>+</Text></View>
            : <Text style={{ color: c.text, fontFamily: font.num, fontSize: 22 }}>{n(kcal ?? 0)}<Text style={{ color: '#8C9590', fontFamily: font.regular, fontSize: 10.5 }}> kcal</Text></Text>}
        </Animated.View>
      </View>
    </PressScale>);
}
