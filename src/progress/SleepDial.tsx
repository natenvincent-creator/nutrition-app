import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import { hTick } from '../haptics';
import { c, font } from '../ui';

const AC = Animated.createAnimatedComponent(Circle);
const AP = Animated.createAnimatedComponent(Path);
const DAY = 1440;
const fmt = (m: number) => { const x = ((Math.round(m) % DAY) + DAY) % DAY; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const dur = (bed: number, wake: number) => { const d = ((((wake - bed) % DAY) + DAY) % DAY); return `${Math.floor(d / 60)} h ${String(d % 60).padStart(2, '0')}`; };

/**
 * Cadran de sommeil : anneau de 24 h (minuit en haut), deux poignées (coucher / réveil) à déplacer au doigt, précision à la minute.
 * Pendant le geste tout passe par des valeurs partagées (UI thread) ; le parent n'est prévenu qu'à la fin du geste.
 */
export function SleepDial({ bed, wake, onChange, size = 270 }: { bed: number; wake: number; onChange: (bed: number, wake: number) => void; size?: number }) {
  const cx = size / 2, r = size / 2 - 30, sw = 16;
  const bedV = useSharedValue(bed), wakeV = useSharedValue(wake), active = useSharedValue(0); // 0 aucune, 1 coucher, 2 réveil
  const [shown, setShown] = useState({ bed, wake });
  const cb = useRef(onChange); cb.current = onChange;
  useEffect(() => { bedV.value = bed; wakeV.value = wake; setShown({ bed, wake }); }, [bed, wake]);

  const tick = (b: number, w: number) => { hTick(); setShown({ bed: b, wake: w }); };
  const done = (b: number, w: number) => { setShown({ bed: b, wake: w }); cb.current(b, w); };

  const pan = Gesture.Pan().minDistance(0)
    .onBegin((e) => {
      'worklet';
      const a = Math.atan2(e.x - cx, -(e.y - cx));
      const m = ((a / (2 * Math.PI)) * DAY + DAY) % DAY;
      const dist = (p: number) => { const d = Math.abs(p - m) % DAY; return Math.min(d, DAY - d); };
      active.value = dist(bedV.value) <= dist(wakeV.value) ? 1 : 2;
    })
    .onUpdate((e) => {
      'worklet';
      const a = Math.atan2(e.x - cx, -(e.y - cx));
      const m = Math.round((((a / (2 * Math.PI)) * DAY) + DAY) % DAY) % DAY;
      const cur = active.value === 1 ? bedV.value : wakeV.value;
      if (m === cur) return;
      if (active.value === 1) bedV.value = m; else wakeV.value = m;
      runOnJS(tick)(bedV.value, wakeV.value);
    })
    .onFinalize(() => {
      'worklet';
      if (active.value !== 0) { active.value = 0; runOnJS(done)(bedV.value, wakeV.value); }
    });

  const ang = (m: number) => { 'worklet'; return (m / DAY) * 2 * Math.PI; };
  const arcProps = useAnimatedProps(() => {
    const a1 = ang(bedV.value), a2 = ang(wakeV.value);
    const span = ((((wakeV.value - bedV.value) % DAY) + DAY) % DAY);
    const x1 = cx + r * Math.sin(a1), y1 = cx - r * Math.cos(a1), x2 = cx + r * Math.sin(a2), y2 = cx - r * Math.cos(a2);
    return { d: `M ${x1} ${y1} A ${r} ${r} 0 ${span > DAY / 2 ? 1 : 0} 1 ${x2} ${y2}` };
  });
  const bedProps = useAnimatedProps(() => ({ cx: cx + r * Math.sin(ang(bedV.value)), cy: cx - r * Math.cos(ang(bedV.value)) }));
  const wakeProps = useAnimatedProps(() => ({ cx: cx + r * Math.sin(ang(wakeV.value)), cy: cx - r * Math.cos(ang(wakeV.value)) }));

  const ticks = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, big = i % 6 === 0; const r1 = r - sw / 2 - 5, r2 = r1 - (big ? 8 : 4); return <Path key={i} d={`M ${cx + r1 * Math.sin(a)} ${cx - r1 * Math.cos(a)} L ${cx + r2 * Math.sin(a)} ${cx - r2 * Math.cos(a)}`} stroke={big ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.2)'} strokeWidth={big ? 1.5 : 1} />; });
  const lab = (i: number, t: string) => { const a = (i / 24) * 2 * Math.PI, rr = r + sw / 2 + 12; return <SvgText key={t} x={cx + rr * Math.sin(a)} y={cx - rr * Math.cos(a) + 4} fill="rgba(255,255,255,0.45)" fontSize={11} textAnchor="middle">{t}</SvgText>; };

  return (
    <View style={{ alignItems: 'center' }}>
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }} collapsable={false}>
          <Svg width={size} height={size}>
            <Defs><RadialGradient id="sg" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c.accent} stopOpacity="0.16" /><Stop offset="1" stopColor={c.accent} stopOpacity="0" /></RadialGradient></Defs>
            <Circle cx={cx} cy={cx} r={r - 8} fill="url(#sg)" />
            <Circle cx={cx} cy={cx} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={sw} fill="none" />
            {ticks}
            {lab(0, '0 h')}{lab(6, '6 h')}{lab(12, '12 h')}{lab(18, '18 h')}
            <AP animatedProps={arcProps} stroke={c.accent} strokeOpacity={0.35} strokeWidth={sw + 10} strokeLinecap="round" fill="none" />
            <AP animatedProps={arcProps} stroke={c.accentSoft} strokeWidth={sw} strokeLinecap="round" fill="none" />
            <AC animatedProps={bedProps} r={19} fill={c.indigo} fillOpacity={0.3} />
            <AC animatedProps={bedProps} r={12} fill="#fff" stroke={c.indigo} strokeWidth={3} />
            <AC animatedProps={wakeProps} r={19} fill={c.amber} fillOpacity={0.3} />
            <AC animatedProps={wakeProps} r={12} fill="#fff" stroke={c.amber} strokeWidth={3} />
          </Svg>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 34 }}>{dur(shown.bed, shown.wake)}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>de sommeil</Text>
          </View>
        </View>
      </GestureDetector>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6, width: '100%' }}>
        <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: c.indigo, fontFamily: font.semi, fontSize: 12 }}>COUCHÉ</Text><Text style={{ color: c.text, fontFamily: font.bold, fontSize: 24 }}>{fmt(shown.bed)}</Text></View>
        <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 12 }}>RÉVEILLÉ</Text><Text style={{ color: c.text, fontFamily: font.bold, fontSize: 24 }}>{fmt(shown.wake)}</Text></View>
      </View>
      <Text style={{ color: 'rgba(255,255,255,0.4)', fontFamily: font.regular, fontSize: 12, marginTop: 6 }}>Glisse les deux points sur le cercle (minuit en haut)</Text>
    </View>
  );
}
