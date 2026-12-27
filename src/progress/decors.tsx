import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Counted, c, font, useReveal } from '../ui';
import { hTick } from '../haptics';
import { fnum } from '../lib/suivi';
import { plateLoad } from '../lib/scenes';
import { Decor } from './Decor';
import { DECOR } from './decorMap';
import { SDECOR } from '../sport/decorMap';
import { Tuft } from '../plants';
import { SAP, SOFT, STEEL, Shelf } from './scenes';

/**
 * Les décors en volume des sous-pages de Progrès. L'objet est une image pré-rendue (scripts/progres/render.cjs) ; seules
 * les valeurs sont dessinées ici, dans le même repère de 390 de large, et bougent en transformation seule.
 */
const SIZE: Record<string, number> = { ...Object.fromEntries(Object.entries(DECOR).map(([k, v]) => [k, v.h])), ...Object.fromEntries(Object.entries(SDECOR).map(([k, v]) => [k, v.h])) };
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
type Layer = (v: SharedValue<number>, k: number) => React.ReactNode;

/** L'objet posé dans la page. `under` passe derrière le verre, `over` devant. */
export function Stand({ img, label, head, under, over, shelf = true, plants }: { img: React.ComponentProps<typeof Decor>['name']; label: string; head?: Layer; under?: Layer; over?: Layer; shelf?: boolean; plants?: Layer }) {
  const { width: W } = useWindowDimensions(), k = W / 390, h = SIZE[img];
  const r = useReveal({ dur: 1500 });
  return (
    <View ref={r.ref} collapsable={false} accessible={false} accessibilityLabel={label} style={{ marginHorizontal: -16 }}>
      {head?.(r.v, k)}
      <View style={{ height: h * k }}>
        {plants?.(r.v, k)}
        {under?.(r.v, k)}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><Decor name={img} k={k} /></View>
        {over?.(r.v, k)}
      </View>
      {shelf ? <Shelf /> : null}
      <View style={{ height: 16, backgroundColor: shelf ? '#121017' : 'transparent' }} />
    </View>);
}

export function Fade({ v, from = 0.25, style, children }: { v: SharedValue<number>; from?: number; style?: any; children: React.ReactNode }) {
  const a = useAnimatedStyle(() => ({ opacity: cl((v.value - from) / 0.35) }));
  return <Animated.View pointerEvents="none" style={[style, a]}>{children}</Animated.View>;
}

/** Liquide derrière le verre : il monte une fois jusqu'à `lvl` (unités du dessin). */
export function Liquid({ v, k, x, w, bottom, max, lvl, r, colors, delay = 0 }: { v: SharedValue<number>; k: number; x: number; w: number; bottom: number; max: number; lvl: number; r: number; colors: readonly [string, string, string]; delay?: number }) {
  const H = max * k, up = Math.min(max, lvl) * k;
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: H - up * cl((v.value - 0.1 - delay) / 0.6) }] }), [H, up, delay]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: (x - w / 2) * k, top: bottom * k - H, width: w * k, height: H, overflow: 'hidden', borderBottomLeftRadius: r * k, borderBottomRightRadius: r * k }}>
      {lvl > 0 ? <Animated.View style={[{ height: H }, a]}><LinearGradient colors={colors} locations={[0, 0.3, 1]} style={{ flex: 1, borderTopWidth: 2, borderTopColor: 'rgba(255,255,255,0.85)' }} /></Animated.View> : null}
    </View>);
}

/** Poids : le pèse-personne, le poids allumé sur le verre, puis le chemin du départ à l'objectif. */
export function WeightScene({ start, now, target, since }: { start: number; now: number; target: number; since?: string }) {
  const d = now - start, span = target - start, pct = Math.abs(span) < 0.1 ? 1 : cl((now - start) / span);
  return (
    <Stand img="pese" label={`Poids actuel ${fnum(now)} kilos, objectif ${fnum(target)} kilos`}
      plants={(v, k) => <><Tuft v={v} kind="b" cx={372 * k} h={92 * k} /><Tuft v={v} kind="c" cx={18 * k} h={84 * k} flip /></>}
      over={(v, k) => (
        <Fade v={v} style={{ position: 'absolute', left: 0, right: 0, top: 72 * k, flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline' }}>
          <Counted value={Math.round(now * 10)} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.lit, { fontSize: 60 * k, lineHeight: 72 * k }]}>{fnum(n / 10)}</Text>}</Counted>
          <Text allowFontScaling={false} style={{ color: '#C3AEFF', fontFamily: font.semi, fontSize: 18 * k, marginLeft: 6 }}>kg</Text>
        </Fade>)}
      head={() => (
        <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
          <View style={st.line}><Text style={st.soft}>Départ {fnum(start)} kg</Text><Text style={st.soft}>Objectif {fnum(target)} kg</Text></View>
          <View style={{ height: 6, borderRadius: 3, marginTop: 8, backgroundColor: '#2B2839', overflow: 'hidden' }}><View style={{ width: `${Math.max(2, pct * 100)}%`, height: 6, borderRadius: 3, backgroundColor: SAP }} /></View>
          <Text style={st.strong}>{!since ? 'Ajoute une pesée pour suivre' : `${Math.abs(d) < 0.05 ? 'Stable' : `${d > 0 ? '+' : '−'}${fnum(Math.abs(d))} kg`} depuis le ${since}`}</Text>
        </View>)} />);
}

const ring = (a: number, b: number, r = 103) => {
  const p = (t: number) => `${(195 + r * Math.cos((t * Math.PI) / 180)).toFixed(2)} ${(150 + r * Math.sin((t * Math.PI) / 180)).toFixed(2)}`;
  return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`;
};
/** Mes chiffres : le cadran. Chaque segment est une note de la semaine, à sa vraie part des 100 points. */
export function DialScene({ total, label, parts }: { total: number | null; label: string; parts: { label: string; got: number; max: number }[] }) {
  const sum = parts.reduce((a, p) => a + p.max, 0) || 1, gap = 2.4;
  let at = 135;
  const segs = parts.map((p) => { const w = (270 * p.max) / sum, a = at + gap / 2, b = at + w - gap / 2; at += w; return { a, b, f: a + (b - a) * cl(p.got / p.max) }; });
  return (
    <Stand img="cadran" label={total == null ? 'Score pas encore calculé' : `Score des 7 derniers jours : ${total} sur 100, ${label}`}
      plants={(v, k) => <><Tuft v={v} kind="a" cx={26 * k} h={100 * k} /><Tuft v={v} kind="b" cx={366 * k} h={112 * k} flip /></>}
      over={(v, k) => (<>
        <Fade v={v} from={0.1} style={StyleSheet.absoluteFill}>
          <Svg width={390 * k} height={306 * k} viewBox="0 0 390 306">
            {segs.map((g, i) => <React.Fragment key={i}>
              <Path d={ring(g.a, g.b)} stroke="#46416A" strokeWidth={11} fill="none" />
              {total != null && g.f - g.a > 0.6 ? <><Path d={ring(g.a, g.f)} stroke="#8E6BFF" strokeWidth={11} fill="none" /><Path d={ring(g.a, g.f, 106)} stroke="#D9CCFF" strokeWidth={3} fill="none" /></> : null}
            </React.Fragment>)}
          </Svg>
        </Fade>
        <View pointerEvents="none" style={{ position: 'absolute', left: 125 * k, width: 140 * k, top: 104 * k, alignItems: 'center' }}>
          {total == null ? <Text allowFontScaling={false} style={[st.lit, { fontSize: 58 * k, lineHeight: 66 * k }]}>–</Text>
            : <Counted value={total} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.lit, { fontSize: 62 * k, lineHeight: 68 * k }]}>{n}</Text>}</Counted>}
          <Text allowFontScaling={false} style={[st.soft, { fontSize: 13 * k }]}>{total == null ? 'À remplir' : 'sur 100'}</Text>
        </View>
        <Text pointerEvents="none" allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', left: 105 * k, width: 180 * k, top: 226 * k, textAlign: 'center', color: c.text, fontFamily: font.semi, fontSize: 14 * k }}>{total == null ? '' : label}</Text>
      </>)} />);
}

export type Callout = { key: string; label: string; value?: string; delta?: string; color?: string };
/** Repères du corps dans la vitrine : côté du texte, et point touché. */
const SPOT: Record<string, { left: boolean; x: number; y: number }> = {
  neckCm: { left: true, x: 194, y: 69 }, armCm: { left: true, x: 162, y: 122 }, waistCm: { left: true, x: 181, y: 174 },
  chestCm: { left: false, x: 214, y: 101 }, hipCm: { left: false, x: 219, y: 170 }, thighCm: { left: false, x: 214, y: 232 },
};
/** Corps : la sculpture dans sa vitrine, chaque mensuration reliée à son endroit. */
export function BodyScene({ marks }: { marks: Callout[] }) {
  return (
    <Stand img="vitrine" label={marks.map((m) => `${m.label} ${m.value ?? 'à mesurer'}`).join(', ')}
      plants={(v, k) => <><Tuft v={v} kind="c" cx={36 * k} h={104 * k} /><Tuft v={v} kind="a" cx={358 * k} h={92 * k} flip /></>}
      over={(v, k) => (
        <Fade v={v} from={0.3} style={StyleSheet.absoluteFill}>
          <Svg width={390 * k} height={372 * k} viewBox="0 0 390 372" style={StyleSheet.absoluteFill}>
            {marks.map((m) => { const p = SPOT[m.key]; return <React.Fragment key={m.key}><Path d={`M${p.left ? 92 : 298} ${p.y}H${p.x}`} stroke="#E9E4FF" strokeOpacity={0.55} strokeWidth={1} /><Circle cx={p.x} cy={p.y} r={6} fill="#8E6BFF" fillOpacity={0.35} /><Circle cx={p.x} cy={p.y} r={3} fill="#fff" /></React.Fragment>; })}
          </Svg>
          {marks.map((m) => { const p = SPOT[m.key]; return (
            <View key={m.key} style={[{ position: 'absolute', top: p.y * k - 20, width: 80 * k }, p.left ? { left: 6 * k, alignItems: 'flex-end' } : { left: 304 * k }]}>
              <Text allowFontScaling={false} numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{m.value ?? '–'}</Text>
              <Text allowFontScaling={false} numberOfLines={1} style={{ color: SOFT, fontFamily: font.regular, fontSize: 12.5 }}>{m.label}{m.delta ? <Text style={{ color: m.color }}> {m.delta}</Text> : null}</Text>
            </View>); })}
        </Fade>)} />);
}

const BLUE = ['#D6EFFF', '#7FB8E6', '#2B5C92'] as const, VIO = ['#CDBCFF', '#8E6BFF', '#4C2FB4'] as const;
const FX = (i: number) => 41 + i * 51.4, JX = (i: number) => 48 + i * 122;
const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
export type NDay = { key: string; short: string; long: string; kcal: number; water: number };
/** Nutrition : l'armoire. Une fiole et un verre par jour, un bocal par macronutriment. Toucher un jour l'affiche en haut. */
export function NutritionScene({ days, target, avg, waterGoal, macros, waterText }: { days: NDay[]; target: number; avg: number; waterGoal: number; waterText: string; macros: { label: string; value: number; target: number; color: string }[] }) {
  const [sel, setSel] = useState<number | null>(null), one = sel == null ? null : days[sel];
  // hauteur de l'objectif dans chaque verre ; au-dessus, il reste un quart de place pour voir un dépassement
  const FG = 62, WG = 54, MG = 50;
  const dash = (k: number, x0: number, x1: number, y: number) => <Svg key={`${x0}${y}`} pointerEvents="none" width={(x1 - x0) * k} height={2} style={{ position: 'absolute', left: x0 * k, top: y * k }}><Path d={`M0 1H${(x1 - x0) * k}`} stroke="#fff" strokeOpacity={0.85} strokeWidth={1.3} strokeDasharray="4 5" /></Svg>;
  return (
    <Stand img="armoire" shelf={false} label={`Moyenne de ${nf(avg)} kilocalories par jour noté`}
      head={() => (
        <View style={{ paddingHorizontal: 20, paddingTop: 2, marginBottom: -66, height: 122 }}>
          <Text style={st.soft}>{one ? one.long : days.some((d) => d.kcal > 0) ? 'Moyenne par jour noté, 7 derniers jours' : 'Aucun repas noté ces 7 derniers jours'}</Text>
          <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 44, lineHeight: 52 }}>{one ? (one.kcal ? nf(one.kcal) : '–') : days.some((d) => d.kcal > 0) ? nf(avg) : '–'}<Text style={{ fontFamily: font.regular, fontSize: 14, color: SOFT }}>  kcal par jour, objectif moyen {nf(target)}{one ? `, eau ${fnum(one.water / 1000, 1)} L` : ''}</Text></Text>
        </View>)}
      under={(v, k) => (<>
        {days.map((d, i) => <React.Fragment key={d.key}>
          <View pointerEvents="none" style={{ position: 'absolute', left: (FX(i) - 17) * k, top: 112 * k, width: 34 * k, height: 74 * k, borderRadius: 8 * k, backgroundColor: 'rgba(12,10,20,0.75)' }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: (FX(i) - 16) * k, top: 240 * k, width: 32 * k, height: 77 * k, borderRadius: 8 * k, backgroundColor: 'rgba(12,10,20,0.75)' }} />
          <Liquid v={v} k={k} x={FX(i)} w={37} bottom={187} max={76} r={9} lvl={d.kcal > 0 ? Math.max(3, (d.kcal / Math.max(1, target)) * FG) : 0} colors={VIO} delay={i * 0.04} />
          <Liquid v={v} k={k} x={FX(i)} w={32} bottom={316.5} max={70} r={8} lvl={d.water > 0 ? Math.max(3, (d.water / Math.max(1, waterGoal)) * WG) : 0} colors={BLUE} delay={i * 0.04 + 0.05} />
        </React.Fragment>)}
        {macros.map((m, i) => <React.Fragment key={m.label}>
          <View pointerEvents="none" style={{ position: 'absolute', left: (JX(i) - 23) * k, top: 372 * k, width: 46 * k, height: 68 * k, borderRadius: 9 * k, backgroundColor: 'rgba(12,10,20,0.75)' }} />
          <Liquid v={v} k={k} x={JX(i)} w={46} bottom={440} max={66} r={9} lvl={m.value > 0 ? Math.max(3, (m.value / Math.max(1, m.target)) * MG) : 0} colors={[m.color, m.color, `${m.color}88`]} delay={0.1 + i * 0.05} />
        </React.Fragment>)}
      </>)}
      over={(v, k) => (<>
        {dash(k, 12, 378, 187 - FG)}{dash(k, 12, 378, 316.5 - WG)}{macros.map((m, i) => dash(k, JX(i) - 24, JX(i) + 24, 440 - MG))}
        {sel != null ? <View pointerEvents="none" style={{ position: 'absolute', left: (FX(sel) - 25) * k, width: 50 * k, top: 68 * k, height: 144 * k, borderRadius: 12, backgroundColor: 'rgba(233,228,255,0.09)' }} /> : null}
        {days.map((d, i) => <Text key={d.key} pointerEvents="none" allowFontScaling={false} style={{ position: 'absolute', left: (FX(i) - 25) * k, width: 50 * k, top: 193 * k, textAlign: 'center', color: sel === i ? c.text : SOFT, fontFamily: sel === i ? font.semi : font.medium, fontSize: 12.5 * k }}>{d.short}</Text>)}
        <View pointerEvents="none" style={[st.plate, { top: 323 * k }]}><Text allowFontScaling={false} style={[st.engr, { fontSize: 12.5 * k }]}>Eau</Text><Text allowFontScaling={false} style={[st.soft, { fontSize: 12.5 * k }]}>{waterText}</Text></View>
        <View pointerEvents="none" style={[st.plate, { top: 447 * k }]}><Text allowFontScaling={false} style={[st.engr, { fontSize: 12.5 * k }]}>Macronutriments</Text><Text allowFontScaling={false} style={[st.soft, { fontSize: 12.5 * k }]}>Moyenne par jour noté</Text></View>
        {macros.map((m, i) => (
          <View key={m.label} accessible accessibilityLabel={`${m.label}, ${m.value} grammes sur ${m.target}`} style={{ position: 'absolute', left: (JX(i) + 30) * k, width: 66 * k, top: 366 * k }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: SOFT, fontFamily: font.regular, fontSize: 12 * k }}>{m.label}</Text>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: c.text, fontFamily: font.num, fontSize: 24 * k, lineHeight: 30 * k }}>{m.value}<Text style={{ fontFamily: font.regular, fontSize: 12 * k }}> g</Text></Text>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: SOFT, fontFamily: font.regular, fontSize: 12 * k }}>sur {m.target}</Text>
          </View>))}
        {days.map((d, i) => <Pressable key={d.key} accessibilityRole="button" accessibilityState={{ selected: sel === i }} accessibilityLabel={`${d.long}, ${d.kcal ? `${nf(d.kcal)} kilocalories` : 'rien de noté'}, ${fnum(d.water / 1000, 1)} litres d'eau`} onPress={() => { hTick(); setSel(sel === i ? null : i); }} style={{ position: 'absolute', left: (FX(i) - 25.7) * k, width: 51.4 * k, top: 66 * k, height: 254 * k }} />)}
      </>)} />);
}

const PW = (kg: number) => (kg >= 20 ? 17 : kg >= 15 ? 14 : kg >= 10 ? 12 : kg >= 5 ? 9 : 7);
const PH = (kg: number) => (kg >= 20 ? 132 : kg >= 15 ? 116 : kg >= 10 ? 100 : kg >= 5 ? 78 : kg >= 2.5 ? 58 : 46);
function Plates({ side, v, k, list }: { side: 1 | -1; v: SharedValue<number>; k: number; list: number[] }) {
  const a = useAnimatedStyle(() => { const t = cl((v.value - 0.2) / 0.6), e = 1 - (1 - t) * (1 - t); return { opacity: cl(t * 2.5), transform: [{ translateX: side * 70 * (1 - e) }] }; });
  const sum = list.reduce((x, p) => x + PW(p) + 1, 0), z = Math.min(1, 84 / Math.max(1, sum));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 52 * k, height: 200 * k, gap: k, alignItems: 'center', flexDirection: side > 0 ? 'row' : 'row-reverse' }, side > 0 ? { left: 265.5 * k } : { right: 265.5 * k }, a]}>
      {list.map((p, i) => (
        <View key={i} style={{ width: PW(p) * z * k, height: PH(p) * k, borderRadius: 4 * k, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <LinearGradient colors={['#5B5570', '#A79FC4', '#4A445E', '#25222F', '#121118']} locations={[0, 0.16, 0.42, 0.78, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 1.5, backgroundColor: 'rgba(255,255,255,0.22)' }} /><View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 1.5, backgroundColor: 'rgba(0,0,0,0.45)' }} />
          {p >= 10 && z > 0.8 ? <Text allowFontScaling={false} style={{ color: '#EDE8FF', fontFamily: font.semi, fontSize: 9.5 * k, width: 24 * k, textAlign: 'center' }}>{p}</Text> : null}
        </View>))}
      {list.length ? <View style={{ width: 8 * k, height: 26 * k, borderRadius: 2.5, overflow: 'hidden', marginHorizontal: k }}><LinearGradient colors={['#6D7282', '#EEF0F8', '#9AA0B2', '#1C1F27']} locations={[0, 0.22, 0.48, 1]} style={{ flex: 1 }} /></View> : null}
    </Animated.View>);
}
/** Force : la barre chargée au record, disque par disque, et le niveau gravé sur la plaque du rack. */
export function ForceScene({ name, kg, level }: { name?: string; kg?: number; level?: string }) {
  const list = kg ? plateLoad(Math.round(kg / 2.5) * 2.5) : [];
  return (
    <Stand img="rack" label={kg ? `${name} : ${Math.round(kg)} kilos de maximum estimé${level ? `, niveau ${level}` : ''}` : 'Barre vide'}
      plants={(v, k) => <><Tuft v={v} kind="c" cx={24 * k} h={76 * k} /><Tuft v={v} kind="a" cx={368 * k} h={82 * k} flip /></>}
      head={(v) => (
        <View style={{ alignItems: 'center', marginBottom: -18 }}>
          {kg ? <Counted value={Math.round(kg)} v={v} from={0.3}>{(n) => <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 48, lineHeight: 56 }}>{n} kg</Text>}</Counted> : <Text style={{ color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 40 }}>Barre à charger</Text>}
          <Text numberOfLines={1} style={[st.soft, { maxWidth: '86%' }]}>{kg ? `${name}, maximum estimé` : 'Ton premier record s\'affichera ici'}</Text>
        </View>)}
      over={(v, k) => (<>
        <Plates side={-1} v={v} k={k} list={list} /><Plates side={1} v={v} k={k} list={list} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 126 * k, width: 138 * k, top: 220 * k, height: 36 * k, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} style={{ color: '#E6E1F6', fontFamily: font.display, fontSize: 14.5 * k }}>{level ? `Niveau ${level}` : kg ? 'Record du moment' : 'Aucun record'}</Text>
        </View>
      </>)} />);
}

const st = StyleSheet.create({
  soft: { color: SOFT, fontFamily: font.regular, fontSize: 13 },
  strong: { color: c.text, fontFamily: font.medium, fontSize: 13.5, marginTop: 9 },
  lit: { color: '#F4F0FF', fontFamily: font.num, textShadowColor: 'rgba(142,107,255,0.9)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  plate: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' },
  engr: { color: c.text, fontFamily: font.semi },
});
