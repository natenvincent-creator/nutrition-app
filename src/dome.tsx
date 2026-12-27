import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, font, Counted, useCountUp, useReveal } from './ui';
import { SeamNumber, useDaylight } from './serre';

const APath = Animated.createAnimatedComponent(Path);
const AG = Animated.createAnimatedComponent(G);
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

// Le dôme est dessiné dans un repère 340 x 250 (base à y = 238), puis mis à l'échelle de l'écran.
const VW = 340, VH = 252, BASE = 238;
const OUTER = `M0 ${BASE} C0 88 75 0 170 0 C265 0 340 88 340 ${BASE}`;
const ARC = `M24 ${BASE - 6} C24 108 88 26 170 26 C252 26 316 108 316 ${BASE - 6}`;
const RIBS = [
  `M57 ${BASE} C57 98 108 6 170 0`, `M283 ${BASE} C283 98 232 6 170 0`,
  `M114 ${BASE} C114 88 140 4 170 0`, `M226 ${BASE} C226 88 200 4 170 0`, `M170 ${BASE} V0`,
];
const RINGS = [`M8 168 C80 156 260 156 332 168`, `M30 98 C90 86 250 86 310 98`, `M74 38 C120 30 220 30 266 38`];

/** Longueur approchée d'une suite de courbes de Bézier cubiques (pour tracer au trait). */
function pathLen(d: string) {
  const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  let [x, y] = [nums[0], nums[1]], L = 0;
  for (let i = 2; i + 5 < nums.length; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = nums.slice(i, i + 6);
    let px = x, py = y;
    for (let k = 1; k <= 24; k++) {
      const t = k / 24, u = 1 - t;
      const qx = u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
      const qy = u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
      L += Math.hypot(qx - px, qy - py); px = qx; py = qy;
    }
    x = x3; y = y3;
  }
  return L;
}

/**
 * La serre de l'accueil : Olos trace le dôme, pose le verre, puis allume l'arc des calories consommées.
 * Le grand chiffre (calories restantes) vit sous la coupole ; la lumière derrière suit l'heure du jour.
 */
export function SerreDome({ left, eaten, target, burned }: { left: number; eaten: number; target: number; burned: number }) {
  const [w, setW] = useState(0);
  const day = useDaylight();
  const r = useReveal({ color: c.accent, dur: 1700, point: (x, y, ww, hh) => ({ x: x + ww * 0.08, y: y + hh - 10 }) });
  const pct = Math.min(1, target ? eaten / target : 0);
  const Lo = useMemo(() => pathLen(OUTER), []), La = useMemo(() => pathLen(ARC), []);
  const k = w / VW, h = VH * k;

  const outer = useAnimatedProps(() => ({ strokeDashoffset: Lo * (1 - cl(r.v.value / 0.45)) }));
  const glass = useAnimatedProps(() => ({ opacity: cl((r.v.value - 0.3) / 0.35) }));
  const arc = useAnimatedProps(() => ({ strokeDashoffset: La * (1 - Math.max(0.012, pct) * cl((r.v.value - 0.45) / 0.55)) }));
  const text = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.5) / 0.4), transform: [{ translateY: 8 * (1 - cl((r.v.value - 0.5) / 0.4)) }] }));

  return (
    <View ref={r.ref} collapsable={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h || 260, marginTop: 6, marginBottom: 18 }}>
      {w > 0 && (
        <Svg width={w} height={h} viewBox={`0 0 ${VW} ${VH}`} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id="dl" cx={day.lightX > 0.5 ? '70%' : '30%'} cy="80%" r="60%">
              <Stop offset="0" stopColor={day.light} stopOpacity={0.32 + 0.25 * pct} />
              <Stop offset="0.5" stopColor={day.second} stopOpacity={0.12} />
              <Stop offset="1" stopColor={day.second} stopOpacity={0} />
            </RadialGradient>
            <SvgLinear id="pane" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.08} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.015} />
              <Stop offset="1" stopColor={c.accentSoft} stopOpacity={0.06} />
            </SvgLinear>
            <SvgLinear id="arc" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#8E6BFF" /><Stop offset="0.7" stopColor={c.accentSoft} /><Stop offset="1" stopColor="#FFF4E2" />
            </SvgLinear>
          </Defs>
          {/* lumière de l'heure derrière la serre */}
          <Ellipse cx={170} cy={200} rx={190} ry={120} fill="url(#dl)" />
          {/* le verre et sa structure */}
          <AG animatedProps={glass}>
            <Path d={`${OUTER} Z`} fill="url(#pane)" />
            {RIBS.map((d, i) => <Path key={i} d={d} stroke="#E9E2FF" strokeOpacity={0.16} strokeWidth={0.9} fill="none" />)}
            {RINGS.map((d, i) => <Path key={i} d={d} stroke="#E9E2FF" strokeOpacity={0.09} strokeWidth={0.9} fill="none" />)}
            <Path d="M22 170 C24 90 64 36 122 12" stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <Rect x={-8} y={BASE + 3} width={VW + 16} height={9} fill="#140F1E" />
            <Rect x={-8} y={BASE + 12} width={VW + 16} height={0.8} fill={c.amber} opacity={0.4} />
          </AG>
          {/* contour tracé par Olos */}
          <APath d={OUTER} stroke="#EDE7FF" strokeOpacity={0.55} strokeWidth={1.2} fill="none" strokeDasharray={`${Lo} ${Lo}`} animatedProps={outer} />
          <Rect x={-8} y={BASE} width={VW + 16} height={2.4} fill="#E9E2FF" opacity={0.4} />
          {/* l'arc des calories consommées */}
          <Path d={ARC} stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={5} fill="none" strokeLinecap="round" />
          <APath d={ARC} stroke={c.accent} strokeOpacity={0.3} strokeWidth={13} fill="none" strokeLinecap="round" strokeDasharray={`${La} ${La}`} animatedProps={arc} />
          <APath d={ARC} stroke="url(#arc)" strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${La} ${La}`} animatedProps={arc} />
        </Svg>)}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: (h || 260) * 0.36, alignItems: 'center' }, text]}>
        <Text style={{ color: '#CFC9DE', fontFamily: font.regular, fontSize: 13.5 }}>Calories restantes</Text>
        <Counted value={left} v={r.v} from={0.45} to={1}>{(shown) => (<SeamNumber value={n(shown)} size={Math.round(84 * Math.min(1.1, (k || 1)))} v={r.v} />)}</Counted>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 4 }}>{n(eaten)} consommées, objectif du jour {n(target)}</Text>
        {burned > 0 && <Text style={{ color: c.amber, fontFamily: font.medium, fontSize: 12.5, marginTop: 3 }}>+{n(burned)} kcal grâce au sport</Text>}
      </Animated.View>
    </View>);
}

/** Macronutriments lus comme un instrument : trois colonnes séparées par des filets, un tube fin par colonne. */
export function MacroLine({ items }: { items: { label: string; value: number; target: number; color: string }[] }) {
  const r = useReveal({ dur: 900 });
  return (
    <View ref={r.ref} collapsable={false} style={{ flexDirection: 'row' }}>
      {items.map((m, i) => <MacroCol key={m.label} m={m} v={r.v} first={i === 0} />)}
    </View>);
}
function MacroCol({ m, v, first }: { m: { label: string; value: number; target: number; color: string }; v: any; first: boolean }) {
  const pct = Math.min(1, m.target ? m.value / m.target : 0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: `${100 * (1 - cl((v.value - 0.2) / 0.8))}%` }] }));
  const txt = useAnimatedStyle(() => ({ opacity: cl((v.value - 0.35) / 0.5) }));
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingLeft: first ? 0 : 12, borderLeftWidth: first ? 0 : 1, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
      <View style={{ width: 6, height: 42, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Animated.View style={[{ width: 6, height: `${100 * Math.max(0.05, pct)}%`, borderRadius: 3, backgroundColor: m.color, shadowColor: m.color, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, fill]} />
      </View>
      <Animated.View style={txt}>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}>{m.label}</Text>
        <Text style={{ color: c.text, fontFamily: font.num, fontSize: 22, marginTop: 1 }}>{Math.round(m.value)}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}> / {m.target} g</Text></Text>
      </Animated.View>
    </View>);
}

/**
 * Le réacteur du Sport : anneaux de confinement ambrés, cœur lumineux. Olos trace les anneaux puis allume
 * l'arc des séances de la semaine ; le chiffre vit au centre.
 */
export function Reactor({ done, goal }: { done: number; goal: number }) {
  const r = useReveal({ color: c.amber, dur: 1500, point: (x, y, ww, hh) => ({ x: x + ww / 2, y: y + hh / 2 }) });
  const pct = Math.min(1, goal ? done / goal : 0);
  const R = 86, Lc = 2 * Math.PI * R, Lr = 2 * Math.PI * 112;
  const rings = useAnimatedProps(() => ({ strokeDashoffset: Lr * (1 - cl(r.v.value / 0.5)) }));
  const orbit = useAnimatedProps(() => ({ opacity: cl((r.v.value - 0.25) / 0.4) }));
  const prog = useAnimatedProps(() => ({ strokeDashoffset: Lc * (1 - Math.max(0.01, pct) * cl((r.v.value - 0.45) / 0.55)) }));
  const core = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.35) / 0.5), transform: [{ scale: 0.92 + 0.08 * cl((r.v.value - 0.35) / 0.5) }] }));
  const S = 300;
  return (
    <View ref={r.ref} collapsable={false} style={{ height: S - 20, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
      <Svg width={S} height={S} viewBox="-150 -150 300 300" style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="core" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFE7C2" stopOpacity={0.55 + 0.3 * pct} />
            <Stop offset="0.2" stopColor="#E9A35E" stopOpacity={0.35} />
            <Stop offset="0.55" stopColor="#9B4F7A" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#7C52FF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <AG animatedProps={orbit}>
          <Ellipse rx={150} ry={150} fill="url(#core)" />
          <Ellipse rx={146} ry={40} stroke={c.amber} strokeOpacity={0.32} fill="none" transform="rotate(-14)" />
          <Ellipse rx={126} ry={34} stroke={c.amber} strokeOpacity={0.2} fill="none" transform="rotate(18)" />
          <APath d="M0 -100 v-8 M100 0 h8 M0 100 v8 M-100 0 h-8" stroke={c.amber} strokeOpacity={0.4} />
        </AG>
        <APath d="M0 -112 A112 112 0 1 1 -0.01 -112" stroke={c.amber} strokeOpacity={0.22} strokeDasharray={`${Lr} ${Lr}`} fill="none" animatedProps={rings} />
        <Path d={`M0 -${R} A${R} ${R} 0 1 1 -0.01 -${R}`} stroke={c.amber} strokeOpacity={0.45} strokeWidth={1.3} fill="none" />
        <APath d={`M0 -${R} A${R} ${R} 0 1 1 -0.01 -${R}`} stroke="#E9A35E" strokeOpacity={0.35} strokeWidth={12} strokeLinecap="round" fill="none" strokeDasharray={`${Lc} ${Lc}`} animatedProps={prog} />
        <APath d={`M0 -${R} A${R} ${R} 0 1 1 -0.01 -${R}`} stroke="#FFE7C2" strokeWidth={5} strokeLinecap="round" fill="none" strokeDasharray={`${Lc} ${Lc}`} animatedProps={prog} />
      </Svg>
      <Animated.View style={[{ alignItems: 'center' }, core]}>
        <Text style={{ color: '#D9CFC2', fontFamily: font.regular, fontSize: 13 }}>Cette semaine</Text>
        <Counted value={done} v={r.v} from={0.45} to={1}>{(shown) => (<Text style={{ color: '#FBF3E8', fontFamily: font.num, fontSize: 76, lineHeight: 86, textShadowColor: 'rgba(233,163,94,0.55)', textShadowRadius: 18 }}>{shown}<Text style={{ fontSize: 32, color: '#C9A87A' }}>/{goal}</Text></Text>)}</Counted>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>séances</Text>
      </Animated.View>
    </View>);
}

/** Rangée de chiffres séparés par des filets (lecture « instrument »). */
export function StatLine({ items }: { items: { v: string; u?: string; l: string }[] }) {
  const r = useReveal({ dur: 800 });
  const st = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.2) / 0.6) }));
  return (
    <Animated.View ref={r.ref} collapsable={false} style={[{ flexDirection: 'row' }, st]}>
      {items.map((x, i) => (
        <View key={x.l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
          <Text style={{ color: c.text, fontFamily: font.num, fontSize: 23 }}>{x.v}{x.u ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}> {x.u}</Text> : null}</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 1 }}>{x.l}</Text>
        </View>))}
    </Animated.View>);
}

/**
 * Le Journal : la course du soleil sur la journée. Olos trace l'arc de l'aube à la nuit, chaque repas est une
 * étape qui s'allume quand il est rempli ; le total du jour défile au centre.
 */
export function DayArc({ total, target, steps }: { total: number; target: number; steps: { name: string; kcal: number }[] }) {
  const [w, setW] = useState(0);
  const r = useReveal({ color: c.accent, dur: 1500, point: (x, y, ww, hh) => ({ x: x + 20, y: y + hh - 20 }) });
  const H = 214, pad = 26, base = 186, top = 26;
  const d = w ? `M${pad} ${base} C${pad + (w - 2 * pad) * 0.18} ${top - 10} ${w - pad - (w - 2 * pad) * 0.18} ${top - 10} ${w - pad} ${base}` : '';
  const L = useMemo(() => (w ? pathLen(d) : 1), [w]);
  const pct = Math.min(1, target ? total / target : 0);
  const draw = useAnimatedProps(() => ({ strokeDashoffset: L * (1 - cl(r.v.value / 0.6)) }));
  const lit = useAnimatedProps(() => ({ strokeDashoffset: L * (1 - Math.max(0.01, pct) * cl((r.v.value - 0.35) / 0.65)) }));
  const txt = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.3) / 0.5) }));
  // position des étapes sur la courbe (Bézier cubique)
  const at = (t: number) => {
    const x0 = pad, x1 = pad + (w - 2 * pad) * 0.18, x2 = w - pad - (w - 2 * pad) * 0.18, x3 = w - pad, y0 = base, y1 = top - 10, y2 = top - 10, y3 = base, u = 1 - t;
    return { x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3 };
  };
  const N = steps.length;
  return (
    <View ref={r.ref} collapsable={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H, marginBottom: 8 }}>
      {w > 0 && (
        <Svg width={w} height={H} style={{ position: 'absolute' }}>
          <Defs>
            <SvgLinear id="sunp" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#F2A6C0" /><Stop offset="0.5" stopColor="#FFF0D6" /><Stop offset="0.8" stopColor="#E9A35E" /><Stop offset="1" stopColor="#8E6BFF" />
            </SvgLinear>
          </Defs>
          <Rect x={pad - 6} y={base + 0.5} width={w - 2 * pad + 12} height={1} fill="#FFFFFF" opacity={0.12} />
          <APath d={d} stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={1} strokeDasharray={`${L} ${L}`} fill="none" animatedProps={draw} />
          <APath d={d} stroke="url(#sunp)" strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${L} ${L}`} fill="none" animatedProps={lit} />
          <APath d={d} stroke="url(#sunp)" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${L} ${L}`} fill="none" animatedProps={lit} />
        </Svg>)}
      {w > 0 && steps.map((st, i) => {
        const p = at(N > 1 ? 0.08 + (0.84 * i) / (N - 1) : 0.5);
        return <Step key={i} x={p.x} y={p.y} on={st.kcal > 0} v={r.v} delay={0.3 + (0.6 * i) / Math.max(1, N)} name={st.name} above={p.y < base - 70} />;
      })}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 104, alignItems: 'center' }, txt]}>
        <Text style={{ color: '#CFC9DE', fontFamily: font.regular, fontSize: 13 }}>Total du jour</Text>
        <Counted value={total} v={r.v} from={0.4} to={1}>{(shown) => (<Text style={{ color: c.text, fontFamily: font.num, fontSize: 52, lineHeight: 60 }}>{n(shown)}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14 }}> kcal</Text></Text>)}</Counted>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>objectif {n(target)}</Text>
      </Animated.View>
    </View>);
}
function Step({ x, y, on, v, delay, name, above }: { x: number; y: number; on: boolean; v: any; delay: number; name: string; above: boolean }) {
  const st = useAnimatedStyle(() => { const t = cl((v.value - delay) / 0.25); return { opacity: t, transform: [{ scale: 0.4 + 0.6 * t + (on ? 0.25 * Math.sin(Math.PI * t) : 0) }] }; });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - 40, top: above ? y - 25 : y - 7, width: 80, alignItems: 'center', flexDirection: above ? 'column-reverse' : 'column' }, st]}>
      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.2, borderColor: on ? '#FFF4E2' : 'rgba(255,255,255,0.35)', backgroundColor: on ? '#FFF0D6' : '#0D0A14', shadowColor: '#FFD9A0', shadowOpacity: on ? 1 : 0, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }} />
      <Text numberOfLines={1} style={{ color: on ? '#E7E2F2' : c.mute, fontFamily: font.regular, fontSize: 11, marginTop: above ? 0 : 5, marginBottom: above ? 5 : 0 }}>{name}</Text>
    </Animated.View>);
}

/**
 * Progrès : la règle graduée du labo, du poids de départ à l'objectif. Olos balaie la règle, le curseur
 * glisse jusqu'au poids actuel et le chiffre défile.
 */
export function WeightRule({ start, now, target }: { start: number; now: number; target: number }) {
  const [w, setW] = useState(0);
  const r = useReveal({ color: c.accent, dur: 1500, point: (x, y, ww, hh) => ({ x: x + 16, y: y + hh - 18 }) });
  const lo = Math.floor(Math.min(start, target, now) - 1), hi = Math.ceil(Math.max(start, target, now) + 1);
  const X = (kg: number) => 8 + ((kg - lo) / Math.max(1, hi - lo)) * (w - 16);
  const H = 150, y0 = 108;
  const ticks: number[] = []; for (let t = lo; t <= hi + 0.001; t += 0.5) ticks.push(t);
  const x0 = w ? X(start) : 0, dx = w ? X(now) - X(start) : 0;
  const fillSt = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.0001, cl((r.v.value - 0.35) / 0.65)) }] }));
  const cursor = useAnimatedStyle(() => ({ transform: [{ translateX: x0 + dx * cl((r.v.value - 0.35) / 0.65) - 7 }], opacity: cl((r.v.value - 0.25) / 0.2) }));
  const scale = useAnimatedStyle(() => ({ opacity: cl(r.v.value / 0.4) }));
  return (
    <View ref={r.ref} collapsable={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      <View style={{ alignItems: 'flex-start' }}>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>Poids actuel</Text>
        <Counted value={Math.round(now * 10)} v={r.v} from={0.35} to={1}>{(shown) => (<Text style={{ color: c.text, fontFamily: font.num, fontSize: 54, lineHeight: 62 }}>{(shown / 10).toFixed(1).replace('.', ',')}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 15 }}> kg</Text></Text>)}</Counted>
      </View>
      {w > 0 && (<>
        <Animated.View style={[{ position: 'absolute', left: 0, top: y0 - 14, width: w, height: 40 }, scale]}>
          <Svg width={w} height={40}>
            {ticks.map((t) => { const major = Math.abs(t - Math.round(t)) < 0.01 && Math.round(t) % 2 === 0; return <Path key={t} d={`M${X(t)} ${major ? 4 : 9} V14`} stroke="#FFFFFF" strokeOpacity={major ? 0.4 : 0.18} strokeWidth={1} />; })}
            <Path d={`M${X(target)} 0 V20`} stroke={c.amber} strokeWidth={1.5} />
          </Svg>
          {ticks.filter((t) => Math.abs(t - Math.round(t)) < 0.01 && Math.round(t) % 2 === 0).map((t) => (
            <Text key={t} style={{ position: 'absolute', left: X(t) - 14, width: 28, textAlign: 'center', top: 22, color: c.mute, fontFamily: font.displayLight, fontSize: 10 }}>{t}</Text>))}
        </Animated.View>
        <View style={{ position: 'absolute', left: X(start), top: y0, height: 3, width: Math.max(1, X(target) - X(start)), borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <Animated.View style={[{ position: 'absolute', left: X(start), top: y0, width: Math.max(0, dx), transformOrigin: 'left center', height: 3, borderRadius: 2, backgroundColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }, fillSt]} />
        <Animated.View style={[{ position: 'absolute', left: 0, top: y0 - 5.5, width: 14, height: 14, borderRadius: 7, backgroundColor: '#F2EDFF', borderWidth: 3, borderColor: '#2A1F45', shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, cursor]} />
        <Text style={{ position: 'absolute', right: 0, top: 0, color: c.amber, fontFamily: font.medium, fontSize: 12.5 }}>Objectif {String(target).replace('.', ',')} kg</Text>
      </>)}
    </View>);
}
