import { PAGE_END } from '../lib/pageEnd';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { hSuccess, hTick } from '../haptics';
import { Icon } from '../icons';
import { AddedBar } from '../home/parts';
import { StageOlos, useStagePerch } from '../orb/StageOlos';
import { BigBtn } from '../sport/kit';
import { Card, c, s } from '../ui';
import { surplus } from '../lib/nutrition';
import { fnum, goalInfo } from '../lib/suivi';
import { MONTH, SIM_MAX, advice, arrival, canApply, expenditure, firstRate, gainAfter } from '../lib/simulate';
import { LIGHT, StageTitle } from '../sport/capsule';
import { Pick, g } from '../gadgets/kit';

const FERN = require('../../assets/plants/fougere.webp');
const TUBE = 330, TW = 78, OLOS = 64, BLOCK = 116;
const signed = (n: number) => `${n > 0 ? '+ ' : n < 0 ? '− ' : ''}${Math.abs(n).toLocaleString('fr-FR')}`;

const Round = ({ icon, label, off, onPress }: { icon: 'plus' | 'minus'; label: string; off: boolean; onPress: () => void }) => (
  <Pressable disabled={off} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.round, { opacity: off ? 0.35 : pressed ? 0.7 : 1 }]}><Icon name={icon} size={24} color={c.light} /></Pressable>);

/** Simulateur de poids : tu règles tes calories, le tube montre ton poids dans 1, 3 ou 6 mois. */
export default function Simulateur({ navigation }: any) {
  const { profile, setProfile, weighIns } = useStore(), { width: W } = useWindowDimensions();
  const now = useMemo(() => Math.round(goalInfo(profile, weighIns).nowKg * 10) / 10, [profile, weighIns]), target = profile.targetKg;
  const latest = useRef(profile); latest.current = profile;
  const plan = surplus(profile), spend = expenditure(profile);
  const [delta, setDelta] = useState(() => Math.max(-SIM_MAX, Math.min(SIM_MAX, Math.round(plan / 100) * 100)));
  const [m, setM] = useState<1 | 3 | 6>(6);
  const [undo, setUndo] = useState<{ text: string; back: () => void } | null>(null);
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Simulateur" sub="Et si je changeais mes calories ?" /> }); }, []);

  const kg = now + gainAfter(delta, m * MONTH), tip = advice(now, profile.heightCm, delta, now + gainAfter(delta, 6 * MONTH)), ok = canApply(now, target, delta, tip.tone);
  const arr = arrival(now, target, delta), rate = firstRate(delta);
  // l'échelle du tube reste fixe pendant qu'on règle, sinon le niveau ne voudrait plus rien dire
  const up = target >= now, lo = up ? now - 6 : Math.min(now - 15, target - 2), hi = up ? Math.max(now + 15, target + 2) : now + 6;
  const part = (v: number) => Math.max(0.03, Math.min(1, (v - lo) / (hi - lo)));
  const lvl = useSharedValue(part(now));
  useEffect(() => { lvl.value = withTiming(part(kg), { duration: 700, easing: Easing.out(Easing.cubic) }); }, [kg, lo, hi]);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: TUBE * (1 - lvl.value) }] }));
  const change = (d: number) => { hTick(); setUndo(null); setDelta((x) => Math.max(-SIM_MAX, Math.min(SIM_MAX, x + d))); };
  const month = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const when = arr.kind === 'date' ? (arr.days > 1100 ? 'Objectif dans plus de 3 ans' : `Objectif vers ${month(arr.date)}`) : arr.kind === 'here' ? 'Tu es à ton objectif' : arr.kind === 'never' ? `Ton poids se stabiliserait vers ${fnum(arr.plateau, 0)} kg` : delta ? 'Ça t\'éloigne de ton objectif' : 'Ton poids ne bouge pas';

  const apply = () => {
    const before = profile.gainKgPerWeek;
    setProfile({ ...profile, gainKgPerWeek: rate }); hSuccess();
    setUndo({ text: `Objectif : ${(spend + delta).toLocaleString('fr-FR')} kcal par jour`, back: () => setProfile({ ...latest.current, gainKgPerWeek: before }) });
  };
  const olos = useStagePerch('Simulateur'), headH = useHeaderHeight(), ins = useSafeAreaInsets(), at = useRef(0);
  const spot = () => olos.spot(16 + OLOS / 2, headH - ins.top - 4 + at.current + OLOS / 2);
  const mark = (v: number) => TUBE * (1 - part(v));
  const near = Math.abs(mark(target) - mark(now)) < 26;
  // le grand chiffre se place dans le plus grand espace libre entre les deux repères
  const ys = (near ? [mark(target)] : [mark(target), mark(now)]).sort((a, z) => a - z), stops = [-26, ...ys, TUBE + 8];
  const gap = stops.slice(1).map((y, i) => ({ from: stops[i] + 26, h: y - stops[i] - 26 })).sort((a, z) => z.h - a.h)[0], boxTop = 8 + gap.from + Math.max(-4, (gap.h - BLOCK) / 2);

  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => olos.scroll(e.nativeEvent.contentOffset.y)}>
      <View style={{ height: TUBE + 26 }}>
        <Image source={FERN} fadeDuration={0} style={{ position: 'absolute', right: -40, bottom: 0, width: 130, height: 226, opacity: 0.28 }} />
        <View style={st.tube}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: TUBE }, fill]}><LinearGradient colors={['#D9CCFF', '#8B5CF6', '#5B3BCF']} locations={[0, 0.6, 1]} style={{ flex: 1 }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: '#fff' }} /></Animated.View>
          <View style={st.shine} />
        </View>
        {near ? null : <View style={[st.mark, { top: 8 + mark(now), borderColor: 'rgba(233,223,255,0.55)' }]}><Text style={[g.small, { color: '#D5D0E2' }]}>{fnum(now)} kg, aujourd'hui</Text></View>}
        <View style={[st.mark, { top: 8 + mark(target), borderColor: LIGHT.mint }]}><Text style={[g.small, { color: LIGHT.mint, fontFamily: g.head.fontFamily }]}>{fnum(target)} kg, objectif</Text></View>
        <View accessible accessibilityLabel={`Dans ${m} mois : ${fnum(kg)} kilos. ${when}`} style={{ position: 'absolute', left: TW + 40, right: 0, top: boxTop }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.text, fontFamily: g.num.fontFamily, fontSize: 58, lineHeight: 62 }}>{kg.toFixed(1).replace('.', ',')}<Text style={{ fontSize: 18, color: '#D5D0E2' }}> kg</Text></Text>
          <Text style={[g.head, { color: '#D9CCFF' }]}>{delta ? `${rate < 0 ? '−' : '+'} ${fnum(Math.abs(rate), 2)} kg par semaine au début` : 'Poids stable'}</Text>
          <Text style={[g.body, { marginTop: 2 }]}>{when}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {([1, 3, 6] as const).map((x) => <Pick key={x} flex label={x === 1 ? 'Dans 1 mois' : `${x} mois`} on={m === x} onPress={() => setM(x)} />)}
      </View>

      <Card pad={14} style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Round icon="minus" label="Moins 100 kcal" off={delta <= -SIM_MAX} onPress={() => change(-100)} />
          <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }}>
            <Text style={g.num}>{signed(delta)}</Text>
            <Text style={[g.small, { textAlign: 'center' }]}>{delta < 0 ? 'kcal de moins que ta dépense' : 'kcal de plus que ta dépense'}</Text>
          </View>
          <Round icon="plus" label="Plus 100 kcal" off={delta >= SIM_MAX} onPress={() => change(100)} />
        </View>
        <Text style={[g.body, st.total]}>Soit {(spend + delta).toLocaleString('fr-FR')} kcal par jour. Les jours de séance, Holmos ajoute ce que tu brûles en plus.</Text>
      </Card>

      <View onLayout={(e) => { at.current = e.nativeEvent.layout.y; spot(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: OLOS, marginBottom: 12 }}>
        <StageOlos route="Simulateur" size={OLOS} />
        <View style={st.say}><Text style={g.body}>{tip.text}</Text></View>
      </View>

      {undo ? <AddedBar text={undo.text} onUndo={() => { undo.back(); setUndo(null); }} />
        : ok && Math.abs(delta - plan) > 50 ? <BigBtn style={{ marginBottom: 12 }} icon="target" title="En faire mon objectif" onPress={apply} /> : null}

      <Card pad={16}>
        <Text style={g.head}>Pourquoi ça ralentit avec le temps ?</Text>
        <Text style={[g.body, { marginTop: 4 }]}>{delta < 0 ? 'Un corps plus léger dépense moins : environ 24 kcal par jour pour chaque kilo perdu.' : 'Un corps plus lourd dépense plus : environ 24 kcal par jour pour chaque kilo pris.'} À calories fixes, l'écart se réduit peu à peu. Le bilan de la semaine ajuste tes calories pour garder le rythme.</Text>
        <Text style={[g.small, { marginTop: 8 }]}>Estimation : ton vrai poids dépend aussi de ton activité et de l'eau. Pèse-toi pour la vérifier.</Text>
      </Card>
    </ScrollView>);
}

const st = StyleSheet.create({
  tube: { position: 'absolute', left: 14, top: 8, width: TW, height: TUBE, borderRadius: TW / 2, borderWidth: 2, borderColor: 'rgba(233,223,255,0.7)', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.05)' },
  shine: { position: 'absolute', left: 14, top: 30, bottom: 40, width: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.35)' },
  mark: { position: 'absolute', left: TW + 20, borderTopWidth: 2, borderStyle: 'dashed', paddingTop: 4, paddingRight: 8 },
  round: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)', backgroundColor: 'rgba(155,123,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  total: { textAlign: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)' },
  say: { flex: 1, borderWidth: 1, borderColor: 'rgba(201,184,255,0.28)', borderRadius: 17, backgroundColor: 'rgba(21,19,27,0.94)', paddingVertical: 11, paddingHorizontal: 14 },
});
