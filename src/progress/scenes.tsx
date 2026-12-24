import { PAGE_END } from '../lib/pageEnd';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Ellipse, G, Line, LinearGradient as SvgLinear, Path, Stop, Text as SText } from 'react-native-svg';
import Animated, { SharedValue, useAnimatedStyle, useDerivedValue, withTiming, Easing } from 'react-native-reanimated';
import { Counted, SheetCtx, c, font, useReveal } from '../ui';
import { Icon } from '../icons';
import { hTick } from '../haptics';
import { fnum } from '../lib/suivi';
import { gradScale, onScale, plateLoad } from '../lib/scenes';
import { Tuft } from '../plants';
import { WeekCloche } from '../review/parts';

/**
 * « Une scène par page » : chaque sous-page s'ouvre sur un objet de la serre qui porte la vraie donnée,
 * posé sur une tablette d'acier. Pas de halo ni de dégradé de couleur : un fond uni, un trait net, et des
 * animations en transformation seule, lancées une fois par la lumière d'Olos.
 */
const SOFT = '#B9B4C8', GLASS = '#8F8B9E', STEEL = ['#55515F', '#D9D5E6', '#55515F'] as const, SAP = '#8E6BFF';
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };

const Shelf = () => <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5 }} />;

/** Scène pleine largeur, posée sur sa tablette. `h` est la hauteur au-dessus de la tablette. */
function Scene({ h, label, children }: { h: number; label: string; children: (v: SharedValue<number>, W: number) => React.ReactNode }) {
  const { width: W } = useWindowDimensions();
  const r = useReveal({ dur: 1500 });
  return (
    <View ref={r.ref} collapsable={false} accessible={false} accessibilityLabel={label} style={{ marginHorizontal: -16 }}>
      <View style={{ height: h }}>{children(r.v, W)}</View>
      <Shelf />
      <View style={{ height: 16, backgroundColor: '#121017' }} />
    </View>);
}

/** La feuille unie sous la scène : les blocs s'y écrivent directement, sans boîte dans la boîte. */
export function Sheet({ children }: { children: React.ReactNode }) {
  return <SheetCtx.Provider value={true}><View style={st.sheet}>{children}</View></SheetCtx.Provider>;
}

/** La sève s'éclaire en surface et s'assombrit au fond, comme sous la lumière d'Olos. */
const LIQ: Record<string, readonly [string, string, string]> = { [SAP]: ['#C3AEFF', '#8E6BFF', '#5636C4'] };
/** Liquide qui monte jusqu'à `pct` de la hauteur `h`. */
function Sap({ v, h, pct, color = SAP, delay = 0 }: { v: SharedValue<number>; h: number; pct: number; color?: string; delay?: number }) {
  // le niveau glisse quand la valeur change (activité, durée), au lieu de sauter
  const lvl = useDerivedValue(() => withTiming(pct, { duration: 380, easing: Easing.out(Easing.cubic) }), [pct]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: h * (1 - cl((v.value - delay) / (1 - delay)) * lvl.value) }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h, borderTopWidth: 2, borderTopColor: '#F6F1FF', overflow: 'hidden' }, a]}><LinearGradient colors={LIQ[color] ?? [color, color]} locations={[0, 0.35, 1]} style={{ height: 170 }} /><View style={{ flex: 1, backgroundColor: (LIQ[color] ?? [color, color, color])[2] }} /></Animated.View>;
}

/** Poids : le pèse-personne de verre et d'acier, posé sur la tablette, avec le poids du jour allumé sur le verre. */
export function WeightScene({ start, now, target, since }: { start: number; now: number; target: number; since?: string }) {
  const d = now - start, span = target - start, pct = Math.abs(span) < 0.1 ? 1 : Math.max(0, Math.min(1, (now - start) / span));
  return (
    <Scene h={268} label={`Poids actuel ${fnum(now)} kilos, objectif ${fnum(target)} kilos`}>{(v, W) => {
      const cx = W / 2, T = { x: cx, y: 40 }, R = { x: cx + 132, y: 92 }, B = { x: cx, y: 148 }, Lf = { x: cx - 132, y: 92 }, th = 16;
      const top = `M${T.x},${T.y} L${R.x},${R.y} L${B.x},${B.y} L${Lf.x},${Lf.y}Z`;
      const left = `M${Lf.x},${Lf.y} L${B.x},${B.y} L${B.x},${B.y + th} L${Lf.x},${Lf.y + th}Z`, right = `M${B.x},${B.y} L${R.x},${R.y} L${R.x},${R.y + th} L${B.x},${B.y + th}Z`;
      const a = useAnimatedStyle(() => ({ opacity: cl(v.value * 3), transform: [{ translateY: 14 * (1 - cl(v.value * 1.6)) }] }));
      const lit = useAnimatedStyle(() => ({ opacity: cl((v.value - 0.3) / 0.4) }));
      // texte posé à plat sur le verre : l'axe de lecture suit l'arête arrière droite, la ligne suit l'arête gauche
      const flat = (x: number, y: number, sz: number) => `matrix(1 0.394 -0.9 0.355 ${x} ${y})`;
      const rail = W - 80, rx = 40;
      return (<>
        <Tuft v={v} kind="b" cx={W - 6} h={92} /><Tuft v={v} kind="c" cx={22} h={84} flip />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 6 }, a]}>
          <Svg width={W} height={200}>
            <Defs>
              <SvgLinear id="sg" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#3A3744" /><Stop offset=".5" stopColor="#8D8A9B" /><Stop offset="1" stopColor="#4A4756" /></SvgLinear>
              <SvgLinear id="sr" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#D9D5E6" /><Stop offset="1" stopColor="#5E5A6C" /></SvgLinear>
              <SvgLinear id="gl" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#262244" /><Stop offset="1" stopColor="#0B0914" /></SvgLinear>
              <SvgLinear id="sh" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#fff" stopOpacity={0} /><Stop offset=".5" stopColor="#fff" stopOpacity={0.14} /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></SvgLinear>
            </Defs>
            <Ellipse cx={cx} cy={B.y + th + 8} rx={128} ry={9} fill="#000" fillOpacity={0.32} />
            <Path d={left} fill="url(#sg)" /><Path d={right} fill="url(#sg)" fillOpacity={0.8} />
            <Path d={top} fill="url(#gl)" stroke="url(#sr)" strokeWidth={3} strokeLinejoin="round" />
            <Path d={`M${cx - 96},${Lf.y - 6} L${cx - 40},${T.y + 12} L${cx - 14},${T.y + 3} L${cx - 76},${Lf.y + 12}Z`} fill="url(#sh)" />
          </Svg>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 6 }, lit]}>
          <Svg width={W} height={200}>
            <G transform={flat(cx - 55, 80, 0)}>
              <SText x={0} y={0} fill="#8E6BFF" fillOpacity={0.35} stroke="#8E6BFF" strokeOpacity={0.22} strokeWidth={6} fontFamily={font.num} fontSize={38}>{fnum(now)}</SText>
              <SText x={0} y={0} fill="#F2EEFF" fontFamily={font.num} fontSize={38}>{fnum(now)}</SText>
              <SText x={fnum(now).length * 21 + 6} y={0} fill="#C3AEFF" fontFamily={font.semi} fontSize={15}>kg</SText>
            </G>
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', left: 20, right: 20, top: 204 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
            <Text style={st.soft}>Départ {fnum(start)} kg</Text><Text style={st.soft}>Objectif {fnum(target)} kg</Text>
          </View>
          <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5, borderRadius: 3, opacity: 0.55 }} />
          <View style={{ position: 'absolute', left: 0, top: 24, width: `${Math.max(2, pct * 100)}%`, height: 5, borderRadius: 3, backgroundColor: SAP }} />
          <Text style={[st.strong, { marginTop: 12 }]}>{!since ? 'Ajoute une pesée pour suivre' : `${Math.abs(d) < 0.05 ? 'Stable' : `${d > 0 ? '+' : '−'}${fnum(Math.abs(d))} kg`} depuis le ${since}`}</Text>
        </View>
      </>);
    }}</Scene>);
}

const plateH = (kg: number) => (kg >= 20 ? 100 : kg >= 15 ? 88 : kg >= 10 ? 74 : kg >= 5 ? 56 : kg >= 2.5 ? 44 : 36);
const plateW = (kg: number) => (kg >= 20 ? 14 : kg >= 10 ? 11 : 8);
function Plates({ side, v, list }: { side: 1 | -1; v: SharedValue<number>; list: number[] }) {
  const a = useAnimatedStyle(() => { const t = cl((v.value - 0.25) / 0.75); return { opacity: cl(t * 2.5), transform: [{ translateX: side * 80 * (1 - t) }] }; });
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, flexDirection: side > 0 ? 'row' : 'row-reverse', alignItems: 'center', gap: 1.5 }, side > 0 ? { left: '50%', marginLeft: 84 } : { right: '50%', marginRight: 84 }, a]}>
      {list.map((p, i) => <View key={i} style={{ width: plateW(p), height: plateH(p), borderRadius: 3.5, backgroundColor: p >= 20 ? '#575069' : p >= 10 ? '#4A4459' : '#3D384A', borderLeftWidth: 1.5, borderLeftColor: '#7C748F' }} />)}
    </Animated.View>);
}
/** Force : la barre chargée au record, disque par disque. */
export function ForceScene({ name, kg }: { name?: string; kg?: number }) {
  const list = kg ? plateLoad(kg) : [];
  return (
    <Scene h={234} label={kg ? `${name} : ${Math.round(kg)} kilos de maximum estimé` : 'Barre vide'}>{(v, W) => (<>
      <Tuft v={v} kind="c" cx={26} h={96} /><Tuft v={v} kind="a" cx={W - 24} h={104} flip />
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        {kg ? <Counted value={Math.round(kg)} v={v} from={0.3}>{(n) => <Text allowFontScaling={false} style={[st.big, { fontSize: 46, lineHeight: 54 }]}>{n} kg</Text>}</Counted> : <Text style={[st.big, { fontSize: 26, lineHeight: 54 }]}>Barre à charger</Text>}
        <Text numberOfLines={1} style={[st.soft, { maxWidth: W - 60 }]}>{kg ? `${name}, maximum estimé` : 'Ton premier record s\'affichera ici'}</Text>
      </View>
      {[-58, 48].map((dx) => <View key={dx} style={{ position: 'absolute', left: W / 2 + dx, bottom: 0, width: 10, height: 104, backgroundColor: '#3E3A49', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />)}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 46, height: 104, justifyContent: 'center' }}>
        <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 8, borderRadius: 4, marginHorizontal: Math.max(14, W / 2 - 162) }} />
        <Plates side={-1} v={v} list={list} /><Plates side={1} v={v} list={list} />
      </View>
      {[-66, 58].map((dx) => <View key={dx} style={{ position: 'absolute', left: W / 2 + dx, bottom: 84, width: 8, height: 24, borderRadius: 2, backgroundColor: GLASS }} />)}
    </>)}</Scene>);
}

/** Nutrition : une fiole par jour, remplie à hauteur de l'objectif. Toucher une fiole affiche le jour. */
export function NutritionScene({ days, target, avg }: { days: { key: string; short: string; long: string; kcal: number }[]; target: number; avg: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const H = 116, goal = 0.76, one = sel == null ? null : days[sel];
  const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
  return (
    <Scene h={236} label={`Moyenne de ${nf(avg)} kilocalories par jour`}>{(v, W) => {
      const step = (W - 32) / 7;
      return (<>
        <View style={{ paddingHorizontal: 20, paddingTop: 4 }}>
          <Text style={st.soft}>{one ? one.long : 'Moyenne par jour noté'}</Text>
          {one ? <Text allowFontScaling={false} style={[st.big, { fontSize: 42, lineHeight: 50 }]}>{one.kcal ? nf(one.kcal) : '–'}</Text>
            : !avg ? <Text allowFontScaling={false} style={[st.big, { fontSize: 42, lineHeight: 50 }]}>–</Text>
            : <Counted value={Math.round(avg)} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.big, { fontSize: 42, lineHeight: 50 }]}>{nf(n)}</Text>}</Counted>}
          <Text style={st.soft}>kcal, objectif {nf(target)}</Text>
        </View>
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 0, height: H + 20, flexDirection: 'row' }}>
          {days.map((d, i) => (
            <Pressable key={d.key} accessibilityRole="button" accessibilityLabel={`${d.long} : ${nf(d.kcal)} kilocalories`} onPress={() => { hTick(); setSel(sel === i ? null : i); }} style={{ width: step, alignItems: 'center' }}>
              <Text allowFontScaling={false} style={[st.tick, { height: 20, color: sel === i ? c.text : SOFT }]}>{d.short}</Text>
              <View style={{ width: 16, height: 6, borderRadius: 2, backgroundColor: sel === i ? '#F0ECFA' : GLASS }} />
              <View style={{ width: Math.min(32, step - 10), height: H - 6, borderRadius: 9, borderWidth: 1.5, borderColor: sel === i ? '#F0ECFA' : GLASS, backgroundColor: '#14121B', overflow: 'hidden' }}>
                {d.kcal > 0 ? <Sap v={v} h={H - 9} pct={Math.min(0.97, (d.kcal / Math.max(1, target)) * goal)} delay={i * 0.07} /> : null}
              </View>
            </Pressable>))}
          <Svg pointerEvents="none" width={W - 32} height={2} style={{ position: 'absolute', left: 0, bottom: 1.5 + (H - 9) * goal }}><Line x1={0} x2={W - 32} y1={1} y2={1} stroke="#F0ECFA" strokeWidth={1.4} strokeDasharray="4 5" /></Svg>
        </View>
      </>);
    }}</Scene>);
}

/** Corps : un flacon à deux couches, masse maigre et masse grasse en vraies proportions. */
export function BodyScene({ fatPct, leanKg, fatKg }: { fatPct?: number; leanKg?: number; fatKg?: number }) {
  const has = fatPct != null, H = 168, f = (fatPct ?? 0) / 100, full = 0.92;
  return (
    <Scene h={222} label={has ? `Masse grasse ${fnum(fatPct!)} pour cent` : 'Composition à mesurer'}>{(v, W) => {
      const x = W / 2 - 52, fatY = H * full * f;
      return (<>
        <Tuft v={v} kind="a" cx={12} h={92} /><Tuft v={v} kind="c" cx={W - 14} h={84} flip />
        <View style={{ position: 'absolute', left: x + 30, bottom: H - 2, width: 44, height: 26, borderWidth: 1.5, borderBottomWidth: 0, borderColor: GLASS, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
        <View style={{ position: 'absolute', left: x, bottom: 0, width: 104, height: H, borderRadius: 22, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, borderWidth: 1.5, borderColor: GLASS, backgroundColor: '#14121B', overflow: 'hidden' }}>
          {has ? <><Sap v={v} h={H} pct={full} color={c.coral} /><Sap v={v} h={H} pct={full * (1 - f)} color={SAP} /></> : null}
          <View style={{ position: 'absolute', left: 11, top: 26, height: 84, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        </View>
        {has ? (<>
          <View style={{ position: 'absolute', left: 20, bottom: H * full * (1 - f) + fatY / 2 - 26, width: x - 34 }}><Text allowFontScaling={false} style={st.mid}>{fnum(fatPct!)} %</Text><Text style={st.soft}>de gras, {fnum(fatKg!)} kg</Text></View>
          <View style={{ position: 'absolute', left: x + 118, bottom: (H * full * (1 - f)) / 2 - 20, right: 8 }}><Text allowFontScaling={false} style={st.mid}>{fnum(leanKg!)} kg</Text><Text style={st.soft}>de masse maigre</Text></View>
        </>) : <View style={{ position: 'absolute', left: x, width: 104, bottom: 60, alignItems: 'center' }}><Text style={[st.soft, { textAlign: 'center' }]}>À mesurer</Text></View>}
      </>);
    }}</Scene>);
}

/** Activité : un flacon gradué en kilocalories, qui se remplit avec la durée et l'intensité choisies. */
export function EffortScene({ kcal, name, time }: { kcal: number; name: string; time: string }) {
  const H = 172, full = 0.92, max = Math.max(1000, Math.ceil(kcal / 500) * 500), marks = [1, 2, 3, 4].map((i) => (max / 4) * i);
  return (
    <Scene h={226} label={`${name}, ${time} : environ ${kcal} kilocalories`}>{(v, W) => {
      const x = W - 168;
      return (<>
        <Tuft v={v} kind="c" cx={W - 8} h={86} flip /><Tuft v={v} kind="b" cx={x - 26} h={80} />
        <View style={{ position: 'absolute', left: 20, top: 34, width: x - 34 }}>
          <Text numberOfLines={2} style={[st.soft, { color: c.text }]}>{name}</Text>
          <Text allowFontScaling={false} style={st.big}>{kcal}</Text>
          <Text style={st.soft}>kcal environ, en {time}</Text>
        </View>
        <View style={{ position: 'absolute', left: x + 23, bottom: H - 2, width: 38, height: 26, borderWidth: 1.5, borderBottomWidth: 0, borderColor: GLASS, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
        <View style={{ position: 'absolute', left: x, bottom: 0, width: 84, height: H, borderRadius: 22, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, borderWidth: 1.5, borderColor: GLASS, backgroundColor: '#14121B', overflow: 'hidden' }}>
          <Sap v={v} h={H} pct={(kcal / max) * full} />
          <View style={{ position: 'absolute', left: 10, top: 26, height: 84, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        </View>
        {marks.map((m) => (
          <View key={m} style={{ position: 'absolute', left: x + 90, bottom: H * full * (m / max) - 8, height: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 1.5, backgroundColor: GLASS }} /><Text allowFontScaling={false} style={st.tick}>{m}</Text>
          </View>))}
      </>);
    }}</Scene>);
}

/** Photos : deux cadres posés, verrouillés ou non. Les images restent dans le comparateur, jamais ici. */
export function PhotosScene({ locked, first, last, count }: { locked: boolean; first?: string; last?: string; count: number }) {
  const Frame = ({ title, date }: { title: string; date?: string }) => (
    <View style={{ width: 118, height: 150, borderWidth: 5, borderColor: '#4A4657', backgroundColor: '#14121B', alignItems: 'center', justifyContent: 'center', borderRadius: 4 }}>
      {date ? <Icon name={locked ? 'lock' : 'check'} size={24} color={c.text} stroke={1.5} /> : <Icon name="camera" size={24} color={GLASS} stroke={1.5} />}
      <Text style={[st.strong, { marginTop: 10 }]}>{title}</Text><Text style={[st.soft, { fontSize: 12 }]}>{date ?? 'À prendre'}</Text>
    </View>);
  return (
    <Scene h={190} label={`${count} photos`}>{(v, W) => (<>
      <Tuft v={v} kind="b" cx={22} h={104} /><Tuft v={v} kind="c" cx={W - 22} h={90} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', gap: 22 }}><Frame title="Avant" date={first} /><Frame title="Après" date={last} /></View>
    </>)}</Scene>);
}

/** Bilan : la note de la semaine sous sa cloche, la même que dans le bilan hebdo. */
export function ScoreScene({ score, color, label, sub }: { score: number; color: string; label: string; sub: string }) {
  return (
    <Scene h={172} label={`Note de la semaine : ${score} sur 100, ${label}`}>{(v, W) => (<>
      <Tuft v={v} kind="a" cx={W - 18} h={66} />
      <View style={{ position: 'absolute', left: 14, bottom: 0 }}><WeekCloche score={score} color={color} on /></View>
      <View style={{ position: 'absolute', left: 178, right: 20, top: 48 }}><Text style={{ color: c.text, fontFamily: font.display, fontSize: 24 }}>{label}</Text><Text style={[st.soft, { marginTop: 6, lineHeight: 19 }]}>{sub}</Text></View>
    </>)}</Scene>);
}

/** Rendez-vous de pesée : la lampe éclaire le jour choisi ; toucher une étiquette déplace la lampe. */
export function DayLamp({ day, names, onPick }: { day: number; names: string[]; onPick: (i: number) => void }) {
  const [w, setW] = useState(0), step = w / 7;
  const pos = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(step * (day + 0.5) - 40, { duration: 420, easing: Easing.out(Easing.cubic) }) }] }), [day, step]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 176, marginTop: 4 }}>
      <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 4, borderRadius: 2 }} />
      {w > 0 ? <>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 4, width: 80 }, pos]}>
          <Svg width={80} height={168}>
            <Path d="M40 0V26" stroke={GLASS} strokeWidth={2} /><Path d="M31 52L6 168H74L49 52z" fill="#B79CFF" opacity={0.15} />
            <Path d="M26 52q0-26 14-26t14 26z" fill="#3A3548" stroke={GLASS} strokeWidth={1.5} /><Path d="M30 52a10 3.5 0 1 0 20 0a10 3.5 0 1 0 -20 0" fill="#F0ECFA" />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 4, flexDirection: 'row' }}>
          {names.map((n, i) => (
            <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: i === day }} accessibilityLabel={n} onPress={() => { hTick(); onPick(i); }} style={{ width: step, height: 54, paddingHorizontal: 3 }}>
              <View style={{ flex: 1, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderWidth: 1, borderBottomWidth: 0, alignItems: 'center', justifyContent: 'center', borderColor: i === day ? '#C9B8FF' : '#4A4756', backgroundColor: i === day ? 'rgba(151,120,255,0.28)' : '#1B1922' }}>
                <Text allowFontScaling={false} style={{ color: i === day ? c.text : SOFT, fontFamily: font.medium, fontSize: 12.5 }}>{n.slice(0, 3)}</Text>
              </View>
            </Pressable>))}
        </View>
        <LinearGradient colors={STEEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, borderRadius: 2 }} />
      </> : null}
    </View>);
}

const st = StyleSheet.create({
  sheet: { flexGrow: 1, marginHorizontal: -16, paddingHorizontal: 16, paddingTop: 4, paddingBottom: PAGE_END, borderTopLeftRadius: 22, borderTopRightRadius: 22, marginTop: -16, backgroundColor: '#15131B' },
  soft: { color: SOFT, fontFamily: font.regular, fontSize: 13 },
  strong: { color: c.text, fontFamily: font.medium, fontSize: 13.5, marginTop: 8 },
  big: { color: c.text, fontFamily: font.num, fontSize: 52, lineHeight: 60 },
  mid: { color: c.text, fontFamily: font.display, fontSize: 21 },
  tick: { color: SOFT, fontFamily: font.regular, fontSize: 12 },
});
