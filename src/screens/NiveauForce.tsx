import { PAGE_END } from '../lib/pageEnd';
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { Row } from '../hubKit';
import { Card, c, s } from '../ui';
import { fnum, frDate, goalInfo } from '../lib/suivi';
import { LEVELS, LiftKey, STRENGTH_LIFTS, StrengthLevel, bestLift, strengthLevel, thresholds } from '../lib/strength';
import { BodyMap } from '../sport/BodyMap';
import { MuscleKey } from '../sport/muscles';
import { LIGHT, StageTitle, tint } from '../sport/capsule';
import { Dome, DOME_BASE } from '../gadgets/Dome';
import { Pick, g } from '../gadgets/kit';

/** Une couleur par niveau, du gris-bleu à la braise. */
export const LEVEL_COL = ['#8E9BB5', LIGHT.blue, LIGHT.mint, LIGHT.violet, LIGHT.coral];
const MUSCLES: Record<LiftKey, MuscleKey[]> = { bench: ['pecs', 'triceps'], squat: ['quads', 'glutes', 'adductors'], deadlift: ['ischios', 'lombaires'], 'row-bar': ['lats', 'traps', 'biceps', 'forearms'], ohp: ['delts'] };

/** Les cinq niveaux, avec un repère qui glisse jusqu'à ta place. */
function Scale({ lv, marks }: { lv: StrengthLevel | null; marks: number[] }) {
  const [w, setW] = useState(0), x = useSharedValue(0);
  useEffect(() => { x.value = withTiming(lv?.at ?? 0, { duration: 800, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }); }, [lv?.at]);
  const seg = (w + 4) / 5;
  const cur = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * seg - 3 }] }));
  return (
    <View style={{ marginTop: 22 }} accessible accessibilityLabel={lv ? `Niveau ${LEVELS[lv.level]}, ${lv.level + 1} sur 5` : 'Niveau pas encore connu'}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', gap: 4, height: 9 }}>
        {LEVELS.map((l, i) => <View key={l} style={{ flex: 1, borderRadius: 5, backgroundColor: LEVEL_COL[i], opacity: lv && i <= lv.level ? 1 : 0.26 }} />)}
        {lv && w ? <Animated.View style={[st.cursor, cur]} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
        {LEVELS.map((l, i) => (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[g.small, { fontSize: 12 }, lv?.level === i && { color: c.text, fontFamily: g.head.fontFamily }]}>{l}</Text>
            <Text numberOfLines={1} style={[g.small, { fontSize: 11.5 }]}>{i ? `${marks[i]} kg` : ' '}</Text>
          </View>))}
      </View>
    </View>);
}

/** Niveau de force : ta meilleure répétition estimée sur cinq mouvements, comparée aux repères de ton poids et de ton sexe. */
export default function NiveauForce({ navigation, route }: any) {
  const { sessions, profile, weighIns } = useStore(), { width: W } = useWindowDimensions();
  const kg = useMemo(() => goalInfo(profile, weighIns).nowKg, [profile, weighIns]);
  const all = useMemo(() => STRENGTH_LIFTS.map((l) => {
    const best = bestLift(sessions, l.id);
    return { ...l, best, lv: best ? strengthLevel(l.id, profile.sex, kg, best.kg) : null };
  }), [sessions, profile.sex, kg]);
  const [sel, setSel] = useState<LiftKey>(() => route.params?.lift ?? all.filter((x) => x.best).sort((a, b) => b.lv!.at - a.lv!.at)[0]?.id ?? 'bench');
  const cur = all.find((x) => x.id === sel)!, lv = cur.lv, col = lv ? LEVEL_COL[lv.level] : LIGHT.violet;
  const marks = lv?.marks ?? thresholds(sel, profile.sex, kg).map(Math.round);
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Niveau de force" sub={`À ton poids, ${fnum(kg)} kg`} /> }); }, [kg]);

  // Chaque muscle prend la couleur du niveau de son mouvement ; ceux du mouvement choisi brillent, les autres restent en retrait.
  const lit = useMemo(() => {
    const m: Partial<Record<MuscleKey, string>> = {};
    all.forEach((x) => { const on = x.id === sel; if (x.lv || on) MUSCLES[x.id].forEach((k) => { m[k] = `${x.lv ? LEVEL_COL[x.lv.level] : LIGHT.violet}${on ? 'FF' : '66'}`; }); });
    return m;
  }, [all, sel]);
  const tap = (k: MuscleKey) => { const x = STRENGTH_LIFTS.find((l) => MUSCLES[l.id].includes(k)); if (x) setSel(x.id); };
  const dw = W - 32, dh = Math.min(400, dw * 0.98), body = (dh * DOME_BASE - 62) * (120 / 272);

  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <Dome w={dw} h={dh} col={LIGHT.violet}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: dh * (1 - DOME_BASE) + 8, flexDirection: 'row', justifyContent: 'center', gap: dw * 0.05 }}>
          <BodyMap side="face" state={lit} width={body} onPress={tap} /><BodyMap side="dos" state={lit} width={body} onPress={tap} />
        </View>
      </Dome>
      <ScrollView overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {all.map((x) => <Pick key={x.id} label={x.name} on={x.id === sel} onPress={() => setSel(x.id)} />)}
      </ScrollView>

      <Card pad={16} accent={col} style={{ marginBottom: 10 }}>
        {lv && cur.best ? (<>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Text style={g.num}>{Math.round(cur.best.kg)} kg</Text><Text style={[g.title, { color: col }]}>{LEVELS[lv.level]}</Text>
          </View>
          <Text style={g.small}>{cur.best.reps === 1 ? 'Ta meilleure répétition' : `Ta meilleure répétition estimée, d'après ${fnum(cur.best.weightKg)} kg × ${cur.best.reps}`}, {frDate(cur.best.date)}</Text>
        </>) : (<>
          <Text style={g.title}>Pas encore de niveau</Text>
          <Text style={[g.body, { marginTop: 4 }]}>Note une série de 3 à 10 répétitions {cur.the} : ton niveau s'affichera ici.</Text>
        </>)}
        <Scale lv={lv} marks={marks} />
        {lv ? <Text style={[g.body, { marginTop: 14 }]}>{lv.next
          ? `Encore ${lv.next.missing} kg pour passer ${LEVELS[lv.next.level].toLowerCase()}, soit ${lv.next.kg} kg sur une répétition, ou ${fnum(lv.next.five)} kg sur 5.`
          : 'Tu es au dernier niveau. Il ne te reste que tes propres records à battre.'}</Text> : null}
      </Card>

      {lv ? <Card pad={16} style={{ marginBottom: 10 }}>
        <Text style={g.head}>{lv.pct >= 95 ? 'Dans les 5 % les plus forts' : lv.pct < 5 ? 'Le début du chemin' : `Plus fort qu'environ ${lv.pct} % des pratiquants`}</Text>
        <Text style={[g.small, { marginTop: 4 }]}>Parmi {profile.sex === 'female' ? 'les femmes' : 'les hommes'} de ton poids qui notent leurs charges sur Strength Level. Ce sont des gens qui s'entraînent, pas la population générale.</Text>
      </Card> : null}

      <Card pad={14}>
        {all.map((x, i) => <Row key={x.id} first={i === 0} title={x.name} color={x.lv ? LEVEL_COL[x.lv.level] : c.mute} sub={x.lv ? LEVELS[x.lv.level] : 'Pas encore de série notée'} right={x.best ? `${Math.round(x.best.kg)} kg` : '–'} onPress={() => setSel(x.id)} />)}
      </Card>
      <Text style={[g.small, { marginTop: 4 }]}>Estimation sur tes séries de 12 répétitions ou moins : au-delà, le calcul n'est plus fiable.</Text>
    </ScrollView>);
}

const st = StyleSheet.create({ cursor: { position: 'absolute', left: 0, top: -10, width: 3, height: 29, borderRadius: 2, backgroundColor: '#fff' } });
