import { PAGE_END } from '../../lib/pageEnd';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { Card, c, font, s } from '../../ui';
import { Icon } from '../../icons';
import { hTap, hTick } from '../../haptics';
import { Bar, Head, h } from '../../hubKit';
import { etaText, pctColor, pctText } from '../../lib/recovery';
import { today } from '../../lib/nutrition';
import { MUSCLE_KEYS, MUSCLE_LABEL, MUSCLE_SHORT, MuscleKey } from '../../sport/muscles';
import { BodyPair, Chip, RecLegend, ScoreRing, rankRoutines, recState, scoreColor, useRecovery } from '../../sport/recoveryKit';
import { routineSecs } from '../../data/routines';
import { PainCard } from '../../pain/PainCard';
import { CycleCard } from '../../program/CycleCard';
import { Mannequin } from '../../sport/Mannequin';

const FACTOR_ICON = { sleep: 'moon', protein: 'leaf', kcal: 'flame', water: 'drop' } as const;
const FACTOR_COL = { sleep: c.cyan, protein: c.accentSoft, kcal: c.amber, water: c.cyan };
const SORE = ['', 'légères', 'moyennes', 'fortes'];

/**
 * Récupération : forme du jour, carte des 15 muscles, ce qui aide (sommeil, protéines, calories, eau, charge),
 * courbatures du matin, routines guidées, muscle par muscle, les 48 prochaines heures et les conseils du jour.
 */
export default function Recup({ navigation }: any) {
  const r = useRecovery();
  const { settings, setSettings } = useStore();
  const { width } = useWindowDimensions();
  const state = useMemo(() => recState(r), [r]);
  const openMuscle = (m: MuscleKey) => { hTap(); navigation.navigate('SportMuscle', { m }); };
  const sore = settings.soreness?.date === today() ? settings.soreness.m : {};
  const setSore = (m: Record<string, number>) => setSettings({ ...settings, soreness: { date: today(), m } });
  const cycle = (k: MuscleKey) => { hTick(); const v = ((sore[k] ?? 0) + 1) % 4; const n = { ...sore }; if (v) n[k] = v; else delete n[k]; setSore(n); };
  // Muscles proposés pour les courbatures : ceux travaillés ces derniers jours d'abord.
  const soreList = useMemo(() => {
    const t = r.muscles.filter((x) => x.last || x.sore).sort((a, b) => a.pct - b.pct).map((x) => x.m);
    return [...t, ...MUSCLE_KEYS.filter((k) => !t.includes(k))].slice(0, 9);
  }, [r]);
  const tired = r.muscles.filter((x) => x.hoursLeft > 0).sort((a, b) => b.hoursLeft - a.hoursLeft);
  const list = r.muscles.slice().sort((a, b) => a.pct - b.pct || (b.last ?? 0) - (a.last ?? 0));
  const routines = rankRoutines(r);
  const doneToday = (id: string) => settings.routinesDone?.some((x) => x.id === id && x.date === today());
  const maxLoad = Math.max(1, ...r.load.days);
  const bw = Math.min(132, (width - 90) / 2);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
      <Card pad={18}>
        <View style={{ alignItems: 'center' }}>
          <ScoreRing value={r.score / 100} size={168} stroke={10} color={scoreColor(r.score)}>
            <Text style={st.bigNum}>{r.score}</Text>
            <Text style={h.muted}>forme du jour</Text>
          </ScoreRing>
          <Text style={st.headline}>{r.headline}</Text>
          <Text style={[h.muted, { textAlign: 'center', marginTop: 4, lineHeight: 18 }]}>{r.sub}</Text>
          <View style={st.infoRow}><Icon name="info" size={14} color={c.mute} /><Text style={[h.muted, { fontSize: 11.5 }]}>Calculé avec tes séances, ton sommeil et ta nutrition</Text></View>
        </View>
      </Card>

      <Head title="Muscles" action="Touche un muscle" />
      <Card pad={14}>
        <BodyPair state={state} width={bw} onPress={openMuscle} gap={24} />
        <RecLegend />
      </Card>

      <Head title="Ce qui t'aide à récupérer" />
      <View style={st.grid}>
        {r.factors.map((f) => (
          <View key={f.key} style={st.factor}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={FACTOR_ICON[f.key]} size={15} color={FACTOR_COL[f.key]} /><Text style={h.muted}>{f.label}</Text></View>
            <Text style={st.factorV}>{f.value}</Text>
            <Text style={[h.muted, { fontSize: 11.5 }]}>{f.sub}</Text>
            <View style={{ marginTop: 8 }}><Bar pct={f.pct ?? 0} color={FACTOR_COL[f.key]} /></View>
          </View>))}
      </View>
      <Card pad={14} style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Text style={h.muted}>Charge d'entraînement, 7 jours</Text>
            <Text style={st.loadT}>{r.load.label}{r.load.ratio != null ? <Text style={h.muted}>{`, ratio ${r.load.ratio.toFixed(1).replace('.', ',')}`}</Text> : null}</Text>
          </View>
          <View style={st.loadBars}>
            {r.load.days.map((d, i) => <View key={i} style={[st.loadBar, { height: 4 + (d / maxLoad) * 30, backgroundColor: d ? c.accentSoft : 'rgba(255,255,255,0.1)' }]} />)}
          </View>
        </View>
        <Text style={[h.muted, { fontSize: 11.5, marginTop: 10, lineHeight: 17 }]}>Tes séries des 7 derniers jours comparées à ta moyenne sur 4 semaines. Entre 0,8 et 1,3, tu progresses sans accumuler trop de fatigue.</Text>
      </Card>

      <Head title="Courbatures" />
      <Card pad={16}>
        <Text style={st.q}>Où as-tu des courbatures ce matin ?</Text>
        <Text style={[h.muted, { marginTop: 2 }]}>Touche un muscle pour régler l'intensité. Ton ressenti ajuste l'estimation.</Text>
        <View style={st.chips}>
          {soreList.map((k) => {
            const v = sore[k] ?? 0, col = v === 3 ? c.coral : v ? c.amber : c.accentSoft;
            return <Chip key={k} label={v ? `${MUSCLE_SHORT[k]}, ${SORE[v]}` : MUSCLE_SHORT[k]} on={!!v} color={col} onPress={() => cycle(k)} />;
          })}
          <Chip label="Aucune" on={!Object.keys(sore).length && settings.soreness?.date === today()} color={c.mint} onPress={() => { hTick(); setSore({}); }} />
        </View>
      </Card>

      <PainCard navigation={navigation} />

      <CycleCard navigation={navigation} />

      <Head title="Récupération active" />
      <Card pad={10}>
        {routines.map((x, i) => (
          <Pressable key={x.id} onPress={() => { hTap(); navigation.navigate('SportRoutine', { id: x.id }); }} style={[st.routine, i > 0 && st.line]}>
            <View style={[st.thumb, { borderColor: `${x.color}40`, backgroundColor: `${x.color}12` }]}><Mannequin pose={x.pose} size={54} bare /></View>
            <View style={{ flex: 1 }}>
              <Text style={h.rowT}>{x.title}</Text>
              <Text style={h.rowS}>{Math.round(routineSecs(x) / 60)} min, {x.moves.length} mouvements{i === 0 && r.trained ? ', conseillée' : ''}</Text>
            </View>
            {doneToday(x.id) ? <Icon name="check" size={20} color={c.mint} stroke={2.2} /> : <View style={st.play}><Icon name="play" size={16} color={c.ink} /></View>}
          </Pressable>))}
      </Card>

      <Head title="Muscle par muscle" />
      <Card pad={14}>
        {list.map((x, i) => (
          <Pressable key={x.m} onPress={() => openMuscle(x.m)} style={[st.mRow, i > 0 && st.line]}>
            <Text style={st.mName}>{MUSCLE_LABEL[x.m]}</Text>
            <View style={{ flex: 1 }}><Bar pct={x.pct} color={x.last || x.sore ? pctColor(x.pct) : 'rgba(143,217,182,0.35)'} /></View>
            <Text style={[st.mEta, { color: x.hoursLeft ? pctColor(x.pct) : c.mute }]}>{x.hoursLeft ? pctText(x.pct) : x.last ? 'Prêt' : 'Reposé'}</Text>
          </Pressable>))}
      </Card>

      <Head title="Prochaines 48 h" />
      <Card pad={16}>
        {tired.length ? (<>
          <View style={st.axis}>{['Maintenant', '+24 h', '+48 h'].map((l) => <Text key={l} style={[h.muted, { fontSize: 11 }]}>{l}</Text>)}</View>
          {tired.slice(0, 6).map((x) => (
            <View key={x.m} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <Text style={[st.mName, { width: 86 }]} numberOfLines={1}>{MUSCLE_SHORT[x.m]}</Text>
              <View style={st.track}><View style={[st.trackFill, { width: `${Math.min(100, (x.hoursLeft / 48) * 100)}%`, backgroundColor: pctColor(x.pct) }]} /></View>
            </View>))}
          <Text style={[h.muted, { fontSize: 11.5, marginTop: 12, lineHeight: 17 }]}>La couleur s'arrête quand le muscle est prêt. {etaText(tired[0].hoursLeft)} pour {MUSCLE_SHORT[tired[0].m].toLowerCase()}.</Text>
        </>) : <Text style={h.muted}>Rien à attendre : tous tes muscles sont prêts.</Text>}
      </Card>

      <Head title="Conseils du jour" />
      <Card pad={14}>
        {r.advice.map((a, i) => (
          <View key={i} style={[{ flexDirection: 'row', gap: 12, paddingVertical: 10, alignItems: 'flex-start' }, i > 0 && st.line]}>
            <Icon name={a.icon} size={18} color={c.accentSoft} /><Text style={st.adv}>{a.text}</Text>
          </View>))}
      </Card>
      <Text style={st.disc}>Estimation à partir de tes données, pas un avis médical. Douleur vive ou articulaire : repos et avis d'un professionnel.</Text>
    </ScrollView>);
}

const st = StyleSheet.create({
  bigNum: { color: c.text, fontFamily: font.num, fontSize: 54, lineHeight: 58 },
  headline: { color: c.text, fontFamily: font.semi, fontSize: 17, marginTop: 14, textAlign: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  factor: { width: '48.5%', flexGrow: 1, flexBasis: '45%', padding: 14, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  factorV: { color: c.text, fontFamily: font.num, fontSize: 26, marginTop: 6 },
  loadT: { color: c.text, fontFamily: font.semi, fontSize: 15, marginTop: 2 },
  loadBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 36 },
  loadBar: { width: 9, borderRadius: 3 },
  q: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  routine: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 6 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.09)' },
  thumb: { width: 60, height: 60, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  play: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
  mRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  mName: { width: 112, color: c.text, fontFamily: font.regular, fontSize: 13.5 },
  mEta: { width: 52, textAlign: 'right', fontFamily: font.medium, fontSize: 12.5 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 96 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(143,217,182,0.2)', overflow: 'hidden' },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 5 },
  adv: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  disc: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, textAlign: 'center', marginTop: 16, lineHeight: 17, paddingHorizontal: 12 },
});
