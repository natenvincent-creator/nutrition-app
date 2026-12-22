import React, { memo, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, SharedValue, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import { hSuccess, hTap } from './haptics';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, font, Counted, useCountUp, useReveal } from './ui';
import { LinearGradient } from 'expo-linear-gradient';
import { useDaylight } from './serre';
import { perf } from './perf';
import { SvgImage } from './SvgImage';
import { SERRE_JOURNAL_SVG, SERRE_JOURNAL_SWAY } from './scenes/serreJournal';
import { SERRE_SPORT_SVG, SERRE_SPORT_SWAY } from './scenes/serreSport';
import { SERRE_PROGRES_SVG, SERRE_PROGRES_SWAY } from './scenes/serreProgres';

const ARect = Animated.createAnimatedComponent(Rect);
const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const AG = Animated.createAnimatedComponent(G);
const AEllipse = Animated.createAnimatedComponent(Ellipse);
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');
const f1 = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/** Décor fixe dessiné une fois (les chaînes SVG viennent de scripts/serre/export.py). */
const Scene = memo(({ xml, w, h }: { xml: string; w: number; h: number }) => <SvgImage xml={xml} width={w} height={h} />);

/** La lumière de l'heure (aube rosée, jour clair, crépuscule ambré, nuit violette) traverse la verrière. */
export function DaylightWash({ height }: { height: number }) {
  const d = useDaylight();
  return <LinearGradient pointerEvents="none" colors={[`${d.light}38`, `${d.light}12`, `${d.light}00`]} locations={[0, 0.4, 1]} start={{ x: d.lightX, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height }} />;
}

type SwayItem = { x: number; y: number; bx: number; by: number; bw: number; bh: number; xml: string };

/** Un groupe de plantes qui frémit une fois quand la lumière d'Olos arrive, puis s'immobilise (pas d'effet en boucle). */
function Plant({ it, i, k, y0, t }: { it: SwayItem; i: number; k: number; y0: number; t: SharedValue<number> }) {
  const amp = (i % 2 ? -1 : 1) * (2.4 + (i % 3) * 0.8), ph = 0.6 * i;
  const w = it.bw * k, h = it.bh * k;
  const dx = (it.x - it.bx) * k - w / 2, dy = (it.y - it.by) * k - h / 2;
  const st = useAnimatedStyle(() => {
    const s = t.value * 3.2;
    const a = t.value <= 0 || t.value >= 1 ? 0 : amp * Math.exp(-s * 1.4) * Math.sin(s * 7 + ph) * Math.min(1, s * 4);
    return { transform: [{ translateX: dx }, { translateY: dy }, { rotate: `${a}deg` }, { translateX: -dx }, { translateY: -dy }] };
  });
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid shouldRasterizeIOS style={[{ position: 'absolute', left: it.bx * k, top: (it.by - y0) * k, width: w, height: h }, st]}>
      <Scene xml={it.xml} w={w} h={h} />
    </Animated.View>);
}
export function Sway({ items, k, y0, v, at = 0.3 }: { items: SwayItem[]; k: number; W?: number; H?: number; y0: number; v: SharedValue<number>; at?: number }) {
  const t = useSharedValue(0);
  const light = perf.light;
  useAnimatedReaction(() => v.value >= at, (on, was) => { if (on && !was && !light) { t.value = 0; t.value = withTiming(1, { duration: 2600, easing: Easing.linear }); } });
  return <>{items.map((it, i) => <Plant key={i} it={it} i={i} k={k} y0={y0} t={t} />)}</>;
}

/** La serre s'éclaire avec la journée : plus tu as mangé, plus la lumière de l'éclat porte loin. */
export function DayGlow({ cx, cy, pct, v }: { cx: number; cy: number; pct: number; v: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ opacity: (0.08 + 0.5 * Math.min(1, pct)) * Math.min(1, Math.max(0, (v.value - 0.2) / 0.6)) }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - 260, top: cy - 260, width: 520, height: 520 }, st]}>
      <Svg width={520} height={520}><Defs><RadialGradient id="dglow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#E6DBFF" stopOpacity={0.55} /><Stop offset="0.35" stopColor="#9B7BFF" stopOpacity={0.22} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0} /></RadialGradient></Defs><Circle cx={260} cy={260} r={260} fill="url(#dglow)" /></Svg>
    </Animated.View>);
}

/** Cadre commun : le décor passe en plein écran derrière la page, la bande [y0, y0+band] sert de héros. */
function Stage({ xml, y0, band, full, rref, sway, v, children }: { xml: string; y0: number; band: number; full: number; rref: any; sway?: SwayItem[]; v?: SharedValue<number>; children: (k: number, Y: (y: number) => number, W: number) => React.ReactNode }) {
  const { width: W } = useWindowDimensions();
  const k = W / 390;
  const Y = (y: number) => (y - y0) * k;
  return (
    <View ref={rref} collapsable={false} style={{ width: W, height: band * k, marginHorizontal: -16, marginBottom: 6 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: full * k }}><Scene xml={xml} w={W} h={full * k} /></View>
      {sway && v && <Sway items={sway} k={k} W={W} H={full * k} y0={y0} v={v} />}
      <DaylightWash height={band * k * 0.8} />
      {children(k, Y, W)}
    </View>);
}

const SapGrad = ({ id }: { id: string }) => (
  <SvgLinear id={id} x1="0" y1="0" x2="0" y2="1">
    <Stop offset="0" stopColor="#CDBEFF" stopOpacity={0.9} /><Stop offset="0.18" stopColor="#8A6BF0" stopOpacity={0.65} /><Stop offset="1" stopColor="#2A1868" stopOpacity={0.8} />
  </SvgLinear>);

// ───────────── JOURNAL : la paillasse, un bocal par repas ─────────────
type Jar = { id: string; name: string; kcal: number; color: string };
export type RecentFood = { key: string; name: string; kcal: number };
const JAR_Y = 318, JAR_H = 96, CHIP_Y = 478;

/**
 * Journal : la paillasse, un bocal par repas. Les aliments récents se glissent d'un geste dans un bocal :
 * une goutte de sève tombe de la lampe d'Olos et le bocal monte.
 */
export function SerreJournal({ total, target, jars, onJar, recent = [], onDrop }: { total: number; target: number; jars: Jar[]; onJar?: (id: string) => void; recent?: RecentFood[]; onDrop?: (slotId: string, key: string) => void }) {
  const r = useReveal({ color: c.accent, dur: 1800, point: (x, y, w) => ({ x: x + w / 2, y: y + 140 }) });
  const list = jars.slice(0, 5);
  const per = target / Math.max(1, jars.length);
  const jw = list.length > 4 ? 54 : 60;
  const jx = (i: number) => 390 * (i + 0.5) / list.length;
  const [hover, setHover] = useState(-1);
  const org = useRef({ x: 0, y: 0 });
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.25) / 0.4) }));
  const band = recent.length ? 545 : 400;
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={70} band={band} full={490} rref={r.ref} sway={SERRE_JOURNAL_SWAY} v={r.v}>
      {(k, Y, W) => {
        const hit = (ax: number, ay: number) => { const x = ax - org.current.x, y = ay - org.current.y; return list.findIndex((_, i) => Math.abs(x / k - jx(i)) < jw / 2 + 14 && y > Y(JAR_Y - 30) && y < Y(JAR_Y + JAR_H + 50)); };
        const locate = () => r.ref.current?.measureInWindow?.((x: number, y: number) => { org.current = { x, y }; });
        return (<>
          <DayGlow cx={195 * k} cy={Y(160)} pct={target ? total / target : 0} v={r.v} />
          <Svg width={W} height={400 * k} viewBox="0 70 390 400" style={{ position: 'absolute' }} pointerEvents="none">
            <Defs><RadialGradient id="ovg" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFE9B0" stopOpacity={0.9} /><Stop offset="0.45" stopColor="#FFC857" stopOpacity={0.35} /><Stop offset="1" stopColor="#FFC857" stopOpacity={0} /></RadialGradient>{list.map((j, i) => <SvgLinear key={`g${j.id}`} id={`jg${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={JAR_Y} x2="0" y2={JAR_Y + JAR_H}><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} /><Stop offset="0.12" stopColor={j.color} stopOpacity={0.95} /><Stop offset="1" stopColor={j.color} stopOpacity={0.55} /></SvgLinear>)}{list.map((j, i) => <ClipPath key={j.id} id={`jc${i}`}><Rect x={jx(i) - jw / 2} y={JAR_Y} width={jw} height={JAR_H} rx={12} /></ClipPath>)}</Defs>
            {list.map((j, i) => <JarShape key={j.id} i={i} x={jx(i)} w={jw} pct={Math.min(1, per ? j.kcal / per : 0)} over={per > 0 && j.kcal > per * 1.02} color={j.color} v={r.v} hot={hover === i} />)}
          </Svg>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: Y(228), alignItems: 'center' }, text]}>
            <Text style={{ color: '#C9C2DD', fontFamily: font.regular, fontSize: 12 }}>Total du jour · objectif {n(target)}</Text>
            <Counted value={total} v={r.v} from={0.35} to={0.95}>{(shown) => (<Text style={{ color: c.text, fontFamily: font.num, fontSize: Math.round(46 * Math.min(1.1, k)), textShadowColor: 'rgba(155,123,255,0.6)', textShadowRadius: 18 }}>{n(shown)}<Text style={{ color: '#8C9590', fontFamily: font.regular, fontSize: 13 }}> kcal</Text></Text>)}</Counted>
          </Animated.View>
          {list.map((j, i) => (
            <Pressable key={j.id} onPress={onJar ? () => onJar(j.id) : undefined} style={{ position: 'absolute', left: (jx(i) - 44) * k, width: 88 * k, top: Y(JAR_Y - 12), height: (JAR_H + 60) * k, alignItems: 'center', justifyContent: 'flex-end' }}>
              <Text numberOfLines={1} style={{ color: '#A9B4AE', fontFamily: font.regular, fontSize: 11 }}>{j.name}</Text>
              <Text style={{ color: c.text, fontFamily: font.num, fontSize: 17 }}>{n(j.kcal)}</Text>
            </Pressable>))}
          {recent.length > 0 && (
            <View style={{ position: 'absolute', left: 16, right: 16, top: Y(CHIP_Y) }}>
              <Text style={{ color: '#8C9590', fontFamily: font.regular, fontSize: 11.5, marginBottom: 8, marginLeft: 2 }}>Récents · maintiens puis glisse sur un repas</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {recent.slice(0, 4).map((f) => (
                  <DragChip key={f.key} f={f} locate={locate} hit={hit}
                    onHover={setHover} onDrop={(i) => { if (i >= 0 && list[i]) onDrop?.(list[i].id, f.key); }} />))}
              </View>
            </View>)}
        </>);
      }}
    </Stage>);
}

/** Aliment récent : maintenir, glisser, lâcher sur un bocal. */
function DragChip({ f, locate, hit, onHover, onDrop }: { f: RecentFood; locate: () => void; hit: (x: number, y: number) => number; onHover: (i: number) => void; onDrop: (i: number) => void }) {
  const tx = useSharedValue(0), ty = useSharedValue(0), lift = useSharedValue(0), gone = useSharedValue(1);
  const last = useRef(-1);
  const move = (ax: number, ay: number) => { const i = hit(ax, ay); if (i !== last.current) { last.current = i; onHover(i); if (i >= 0) hTap(); } };
  const end = (ax: number, ay: number) => {
    const i = hit(ax, ay); last.current = -1; onHover(-1);
    if (i >= 0) { hSuccess(); onDrop(i); tx.value = 0; ty.value = 0; gone.value = 0; gone.value = withDelay(500, withTiming(1, { duration: 350 })); }
    else { tx.value = withSpring(0, { damping: 16 }); ty.value = withSpring(0, { damping: 16 }); }
  };
  const pan = Gesture.Pan().activateAfterLongPress(160)
    .onStart(() => { lift.value = withSpring(1); runOnJS(locate)(); runOnJS(hTap)(); })
    .onUpdate((e) => { tx.value = e.translationX; ty.value = e.translationY; runOnJS(move)(e.absoluteX, e.absoluteY); })
    .onEnd((e) => { runOnJS(end)(e.absoluteX, e.absoluteY); })
    .onFinalize(() => { lift.value = withSpring(0); });
  const st = useAnimatedStyle(() => ({
    opacity: gone.value, zIndex: lift.value > 0.01 ? 10 : 0,
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: 1 + 0.08 * lift.value }],
    shadowOpacity: 0.6 * lift.value,
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ flex: 1, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 14, backgroundColor: 'rgba(22,19,32,0.92)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.22)', shadowColor: '#9B7BFF', shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }, st]}>
        <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.medium, fontSize: 12 }}>{f.name}</Text>
        <Text style={{ color: '#B9A3FF', fontFamily: font.num, fontSize: 13, marginTop: 1 }}>{n(f.kcal)}<Text style={{ color: '#7F8A85', fontFamily: font.regular, fontSize: 10 }}> kcal</Text></Text>
      </Animated.View>
    </GestureDetector>);
}

function JarShape({ i, x, w, pct, over, color, v, hot }: { i: number; x: number; w: number; pct: number; over?: boolean; color: string; v: any; hot?: boolean }) {
  const d = 0.1 * i;
  const lv = useSharedValue(pct), drop = useSharedValue(1), glow = useSharedValue(0);
  const first = useRef(true);
  // Dépassement de la part du repas : le bocal rayonne, le couvercle se soulève, quelques étincelles s'échappent (transformations et opacité seulement, boucle lente).
  const ov = useSharedValue(0);
  // trois respirations quand la page est affichée, puis repos (une boucle sans fin redessinait tout le SVG des bocaux à chaque image, même onglet caché)
  const focused = useIsFocused();
  const sparkOn = useSharedValue(0);
  useEffect(() => {
    if (!over || !focused) { ov.value = 0; sparkOn.value = 0; return; }
    sparkOn.value = 1; ov.value = 0;
    ov.value = withRepeat(withTiming(1, { duration: 2400 }), 3, false, (fin) => { if (fin) sparkOn.value = 0; });
  }, [over, focused]);
  const ovHalo = useAnimatedProps(() => ({ opacity: over ? 0.45 + 0.4 * Math.sin(ov.value * Math.PI) : 0 }));
  const lidUp = useAnimatedProps(() => ({ y: JAR_Y - 9 - (over ? 5 * Math.sin(ov.value * Math.PI) : 0) }));
  const spark = (k: number) => useAnimatedProps(() => { const t = (ov.value + k / 3) % 1; return { cx: x + (k - 1) * w * 0.22 + (k - 1) * 8 * t, cy: JAR_Y - 6 - 46 * t, opacity: over ? sparkOn.value * Math.sin(t * Math.PI) * 0.9 : 0 }; });
  const sp0 = spark(0), sp1 = spark(1), sp2 = spark(2);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (pct > lv.value + 0.001) {
      // une goutte de sève tombe de la lampe d'Olos, puis le bocal monte
      drop.value = 0; drop.value = withTiming(1, { duration: 620 });
      lv.value = withDelay(520, withTiming(pct, { duration: 800 }));
      glow.value = withDelay(520, withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 900 })));
    } else lv.value = withTiming(pct, { duration: 500 });
  }, [pct]);
  const H = () => { 'worklet'; return JAR_H * 0.9 * lv.value * cl((v.value - 0.05 - 0.04 * i) / 0.35); };
  const fill = useAnimatedProps(() => { const y = JAR_Y + JAR_H - H(); return { d: `M${x - w / 2} ${y} H${x + w / 2} V${JAR_Y + JAR_H + 1} H${x - w / 2}Z`, opacity: lv.value > 0 ? 1 : 0 }; });
  const tint = useAnimatedProps(() => { const y = JAR_Y + JAR_H - H(); return { d: `M${x - w / 2} ${y} H${x + w / 2} V${JAR_Y + JAR_H + 1} H${x - w / 2}Z`, opacity: lv.value > 0 ? 1 : 0 }; });
  const surf = useAnimatedProps(() => { const y = JAR_Y + JAR_H - H(); return { d: `M${x - w / 2} ${y} q${w / 4} -3 ${w / 2} 0 t${w / 2} 0`, opacity: lv.value > 0 && v.value > 0.1 + 0.04 * i ? 1 : 0 }; });
  const sprout = useAnimatedProps(() => ({ opacity: lv.value > 0 ? cl((v.value - 0.6 - d) / 0.3) : 0 }));
  const dropP = useAnimatedProps(() => {
    const t = drop.value, y1 = JAR_Y + JAR_H - H();
    const px = 195 + (x - 195) * t, py = 214 + (y1 - 214) * t * t;
    return { cx: px, cy: py, opacity: t < 1 ? 1 : 0 };
  });
  const ring = useAnimatedProps(() => ({ ry: 2 + 4 * glow.value, rx: 6 + (w / 2 - 6) * (1 - glow.value), opacity: glow.value, cy: JAR_Y + JAR_H - H() }));
  const halo = useAnimatedProps(() => ({ opacity: 0.16 * glow.value }));
  const sh = 22 + 46 * pct, by = JAR_Y + JAR_H - 4;
  return (
    <G>
      <Ellipse cx={x} cy={JAR_Y + JAR_H + 2} rx={w / 2 + 4} ry={5} fill="#000" opacity={0.5} />
      <ACircle cx={x} cy={JAR_Y + JAR_H / 2} r={w * 0.7} fill={color} animatedProps={halo} />
      <ACircle cx={x} cy={JAR_Y + JAR_H / 2} r={w * 1.15} fill="url(#ovg)" animatedProps={ovHalo} />
      <G clipPath={`url(#jc${i})`}>
        <APath fill={`url(#jg${i})`} animatedProps={fill} />
        <G opacity={0.18}><APath fill={color} animatedProps={tint} /></G>
        <APath stroke="#EFE8FF" strokeWidth={1} fill="none" animatedProps={surf} />
        <AEllipse cx={x} fill="none" stroke="#F3EEFF" strokeWidth={1} animatedProps={ring} />
        <AG animatedProps={sprout}>
          <Path d={`M${x - 3} ${by} C${x - 5} ${by - sh * 0.4} ${x + 2} ${by - sh * 0.7} ${x} ${by - sh}`} stroke="#4FA582" strokeWidth={1.6} fill="none" />
          <Path d={`M${x - 2} ${by - sh * 0.55} c-10 -4 -14 -12 -12 -18 c8 2 13 9 12 18Z`} fill="#4FA582" />
          <Path d={`M${x - 1} ${by - sh * 0.8} c9 -5 15 -4 18 -1 c-6 6 -13 5 -18 1Z`} fill="#3E8A6C" />
        </AG>
      </G>
      <Rect x={x - w / 2} y={JAR_Y} width={w} height={JAR_H} rx={12} fill="rgba(220,235,245,0.05)" stroke={hot ? '#EDE5FF' : '#B9C2C8'} strokeOpacity={hot ? 0.95 : 0.42} strokeWidth={hot ? 1.6 : 1} />
      <Rect x={x - w / 2 + 6} y={JAR_Y + 8} width={3} height={JAR_H - 26} rx={1.5} fill="#fff" opacity={0.22} />
      <ARect x={x - w / 2 + 4} width={w - 8} height={10} rx={3} fill="#8C86A6" animatedProps={lidUp} />
      <ARect x={x - w / 2 + 4} width={w - 8} height={2} rx={1} fill="#E6E1F5" opacity={0.7} animatedProps={lidUp} />
      <ACircle r={2.2} fill="#FFE2A0" animatedProps={sp0} /><ACircle r={2.2} fill="#FFE2A0" animatedProps={sp1} /><ACircle r={2.2} fill="#FFE2A0" animatedProps={sp2} />
      <ACircle r={3.4} fill="#F3EEFF" animatedProps={dropP} />
    </G>);
}

// ───────────── SPORT : la chambre du réacteur ─────────────
const RX = 195, RY = 272, RR = 104, RL = 2 * Math.PI * RR;

export function SerreSport({ done, goal }: { done: number; goal: number }) {
  const r = useReveal({ color: c.amber, dur: 1900, point: (x, y, w) => ({ x: x + w / 2, y: y + 150 }) });
  const pct = Math.min(1, goal ? done / goal : 0);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: RL * (1 - Math.max(0.002, pct) * cl((r.v.value - 0.2) / 0.7)) }));
  const arc2 = useAnimatedProps(() => ({ strokeDashoffset: RL * (1 - Math.max(0.002, pct) * cl((r.v.value - 0.2) / 0.7)) }));
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.35) / 0.4) }));
  const ignite = useAnimatedStyle(() => ({ opacity: 0.8 * Math.sin(Math.PI * cl((r.v.value - 0.1) / 0.6)) }));
  return (
    <Stage xml={SERRE_SPORT_SVG} y0={60} band={392} full={500} rref={r.ref} sway={SERRE_SPORT_SWAY} v={r.v}>
      {(k, Y, W) => (<>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 110 * k, top: Y(RY) - 110 * k, width: 220 * k, height: 220 * k, borderRadius: 110 * k, backgroundColor: 'rgba(233,184,114,0.10)', shadowColor: '#E9B872', shadowOpacity: 1, shadowRadius: 40 }, ignite]} />
        <Svg width={W} height={392 * k} viewBox="0 60 390 392" style={{ position: 'absolute' }} pointerEvents="none">
          <ACircle cx={RX} cy={RY} r={RR} fill="none" stroke="#9B7BFF" strokeWidth={14} strokeLinecap="round" strokeDasharray={`${RL} ${RL}`} opacity={0.22} rotation={-90} origin={`${RX}, ${RY}`} animatedProps={arc} />
          <ACircle cx={RX} cy={RY} r={RR} fill="none" stroke="#C9B8FF" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${RL} ${RL}`} rotation={-90} origin={`${RX}, ${RY}`} animatedProps={arc2} />
        </Svg>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: Y(286), alignItems: 'center' }, text]}>
          <Counted value={done} v={r.v} from={0.4} to={1}>{(shown) => (<Text style={{ color: c.text, fontFamily: font.num, fontSize: Math.round(50 * Math.min(1.1, k)), textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 10 }}>{Math.round(shown)}<Text style={{ color: '#B9A3FF', fontSize: 26 }}>/{goal}</Text></Text>)}</Counted>
          <Text style={{ color: '#C9C2DD', fontFamily: font.regular, fontSize: 12, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 8 }}>séances cette semaine</Text>
        </Animated.View>
      </>)}
    </Stage>);
}

// ───────────── PROGRÈS : la colonne graduée ─────────────
const CX = 100, CY = 120, CH = 300;

export function SerreProgres({ start, now, target, children }: { start: number; now: number; target: number; children?: React.ReactNode }) {
  const r = useReveal({ color: c.accent, dur: 1900, point: (x, y) => ({ x: x + 120, y: y + 300 }) });
  const lo0 = Math.floor(Math.min(start, now, target)) - 1, hi0 = Math.ceil(Math.max(start, now, target)) + 1;
  const span = 14 * Math.max(1, Math.ceil((hi0 - lo0) / 14));
  const lo = lo0 - Math.floor((span - (hi0 - lo0)) / 2);
  const yOf = (kg: number) => CY + CH - CH * Math.max(0, Math.min(1, (kg - lo) / span));
  const lvl = CY + CH - yOf(now), ty = yOf(target);
  const fill = useAnimatedProps(() => { const h = lvl * cl((r.v.value - 0.15) / 0.7); return { y: CY + CH - h, height: h + 2 }; });
  const surf = useAnimatedProps(() => { const y = CY + CH - lvl * cl((r.v.value - 0.15) / 0.7); return { d: `M${CX} ${y} q10 -3 20 0 t20 0`, opacity: r.v.value > 0.16 ? 1 : 0 }; });
  const dot = useAnimatedProps(() => ({ cy: CY + CH - lvl * cl((r.v.value - 0.15) / 0.7) - 18, opacity: cl((r.v.value - 0.2) / 0.3) }));
  const dot2 = useAnimatedProps(() => ({ cy: CY + CH - lvl * cl((r.v.value - 0.15) / 0.7) - 18, opacity: cl((r.v.value - 0.2) / 0.3) }));
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.3) / 0.4), transform: [{ translateX: 8 * (1 - cl((r.v.value - 0.3) / 0.4)) }] }));
  return (
    <Stage xml={SERRE_PROGRES_SVG} y0={90} band={350} full={470} rref={r.ref} sway={SERRE_PROGRES_SWAY} v={r.v}>
      {(k, Y, W) => (<>
        <Svg width={W} height={350 * k} viewBox="0 90 390 350" style={{ position: 'absolute' }} pointerEvents="none">
          <Defs><SapGrad id="psap" /><ClipPath id="pcol"><Rect x={CX + 2} y={CY + 2} width={36} height={CH - 4} rx={18} /></ClipPath></Defs>
          <G clipPath="url(#pcol)">
            <ARect x={CX} width={40} fill="url(#psap)" animatedProps={fill} />
            <APath stroke="#EFE8FF" fill="none" animatedProps={surf} />
          </G>
          <Path d={`M${CX - 8} ${ty} H${CX + 52}`} stroke="#C9B8FF" strokeWidth={1.4} strokeDasharray="3 3" />
          <ACircle cx={CX + 20} r={14} fill="#9B7BFF" opacity={0.25} animatedProps={dot} />
          <ACircle cx={CX + 20} r={5} fill="#F3EEFF" animatedProps={dot2} />
        </Svg>
        {Array.from({ length: 8 }, (_, i) => i * 2).map((t) => (
          <Text key={t} style={{ position: 'absolute', left: (CX + 56) * k, top: Y(CY + CH - CH * t / 14) - 6, color: '#8C9590', fontFamily: font.display, fontSize: 9 }}>{lo + t * span / 14}</Text>))}
        <Animated.View style={[{ position: 'absolute', left: 186 * k, right: 16, top: Y(126) }, text]}>
          <Text style={{ color: '#C9C2DD', fontFamily: font.regular, fontSize: 12 }}>Poids actuel</Text>
          <Counted value={now * 10} v={r.v} from={0.4} to={1}>{(shown) => (<Text style={{ color: c.text, fontFamily: font.num, fontSize: Math.round(46 * Math.min(1.1, k)), textShadowColor: 'rgba(155,123,255,0.5)', textShadowRadius: 16 }}>{f1(shown / 10)}<Text style={{ color: '#8C9590', fontFamily: font.regular, fontSize: 15 }}> kg</Text></Text>)}</Counted>
          <Text style={{ color: '#A9B4AE', fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Objectif {f1(target).replace(',0', '')} kg</Text>
          {children}
        </Animated.View>
      </>)}
    </Stage>);
}

// ───────────── RECHERCHE / FICHE : l'aliment sous la lampe d'Olos ─────────────
/** Bandeau de la paillasse : l'éclat solaire pend dans sa capsule et éclaire le plan de travail (page de recherche). */
export function SerreBench({ band = 190, children }: { band?: number; children?: React.ReactNode }) {
  const r = useReveal({ color: c.accent, dur: 1500, point: (x, y, w) => ({ x: x + w / 2, y: y + 90 }) });
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={70} band={band} full={490} rref={r.ref} sway={SERRE_JOURNAL_SWAY} v={r.v}>
      {() => <>{children}</>}
    </Stage>);
}

/** Fiche produit : la capsule suspendue éclaire l'aliment (photo du produit ou illustration), comme un spécimen sous la lampe. */
export function SerreSpecimen({ children, label, sub }: { children: React.ReactNode; label: string; sub?: string }) {
  const r = useReveal({ color: c.accent, dur: 1700, point: (x, y, w) => ({ x: x + w / 2, y: y + 120 }) });
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.35) / 0.4) }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.9 * cl((r.v.value - 0.1) / 0.5), transform: [{ scale: 0.85 + 0.15 * cl((r.v.value - 0.1) / 0.5) }] }));
  return (
    <Stage xml={SERRE_JOURNAL_SVG} y0={70} band={300} full={490} rref={r.ref} sway={SERRE_JOURNAL_SWAY} v={r.v}>
      {(k, Y, W) => (<>
        {/* fil de suspension et halo */}
        <View pointerEvents="none" style={{ position: 'absolute', left: W / 2 - 0.5, top: 0, width: 1, height: Y(104), backgroundColor: 'rgba(205,200,225,0.55)' }} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 120 * k, top: Y(190) - 120 * k, width: 240 * k, height: 240 * k, borderRadius: 120 * k, backgroundColor: 'rgba(155,123,255,0.16)', shadowColor: '#9B7BFF', shadowOpacity: 1, shadowRadius: 40, shadowOffset: { width: 0, height: 0 } }, halo]} />
        <View style={{ position: 'absolute', left: W / 2 - 62, top: Y(190) - 62, width: 124, height: 124, borderRadius: 30, backgroundColor: 'rgba(10,12,13,0.92)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 16, right: 16, top: Y(290), alignItems: 'center' }, text]}>
          <Text numberOfLines={2} style={{ color: c.text, fontFamily: font.display, fontSize: 20, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 8 }}>{label}</Text>
          {!!sub && <Text style={{ color: '#B8B2CC', fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>{sub}</Text>}
        </Animated.View>
      </>)}
    </Stage>);
}
