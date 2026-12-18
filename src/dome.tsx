import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, font, useCountUp, useReveal } from './ui';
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
  const shown = useCountUp(left, r.v, 0.45, 1);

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
        <SeamNumber value={n(shown)} size={Math.round(84 * Math.min(1.1, (k || 1)))} v={r.v} />
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 4 }}>{n(eaten)} consommées · objectif {n(target)}</Text>
        {burned > 0 && <Text style={{ color: c.amber, fontFamily: font.medium, fontSize: 12.5, marginTop: 3 }}>+{n(burned)} kcal grâce au sport</Text>}
      </Animated.View>
    </View>);
}

/** Macronutriments lus comme un instrument : trois colonnes séparées par des filets, un tube fin par colonne. */
export function MacroLine({ items }: { items: { label: string; value: number; target: number; color: string }[] }) {
  const r = useReveal({ dur: 900 });
  return (
    <View ref={r.ref} collapsable={false} style={{ flexDirection: 'row', marginBottom: 22 }}>
      {items.map((m, i) => <MacroCol key={m.label} m={m} v={r.v} first={i === 0} />)}
    </View>);
}
function MacroCol({ m, v, first }: { m: { label: string; value: number; target: number; color: string }; v: any; first: boolean }) {
  const pct = Math.min(1, m.target ? m.value / m.target : 0);
  const fill = useAnimatedStyle(() => ({ height: `${100 * Math.max(0.05, pct) * cl((v.value - 0.2) / 0.8)}%` }));
  const txt = useAnimatedStyle(() => ({ opacity: cl((v.value - 0.35) / 0.5) }));
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingLeft: first ? 0 : 12, borderLeftWidth: first ? 0 : 1, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
      <View style={{ width: 6, height: 42, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Animated.View style={[{ width: 6, borderRadius: 3, backgroundColor: m.color, shadowColor: m.color, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }, fill]} />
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
  const shown = useCountUp(done, r.v, 0.45, 1);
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
        <Text style={{ color: '#FBF3E8', fontFamily: font.num, fontSize: 76, lineHeight: 86, textShadowColor: 'rgba(233,163,94,0.55)', textShadowRadius: 18 }}>{shown}<Text style={{ fontSize: 32, color: '#C9A87A' }}>/{goal}</Text></Text>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>séances</Text>
      </Animated.View>
    </View>);
}

/** Rangée de chiffres séparés par des filets (lecture « instrument »). */
export function StatLine({ items }: { items: { v: string; u?: string; l: string }[] }) {
  const r = useReveal({ dur: 800 });
  const st = useAnimatedStyle(() => ({ opacity: cl((r.v.value - 0.2) / 0.6) }));
  return (
    <Animated.View ref={r.ref} collapsable={false} style={[{ flexDirection: 'row', marginBottom: 18 }, st]}>
      {items.map((x, i) => (
        <View key={x.l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(255,255,255,0.08)' }}>
          <Text style={{ color: c.text, fontFamily: font.num, fontSize: 23 }}>{x.v}{x.u ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}> {x.u}</Text> : null}</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 1 }}>{x.l}</Text>
        </View>))}
    </Animated.View>);
}
