import { READY_ZONES, zoneOfMuscle } from '../../data/readySessions';
import { ReadyLink } from '../../sport/ReadyLink';
import { GlassHouse } from '../../sport/GlassHouse';
import { BodyLabels } from '../../sport/BodyLabels';
import { Flames } from '../../sport/Flames';
import { LinearGradient } from 'expo-linear-gradient';
import { PAGE_END } from '../../lib/pageEnd';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { hTap, hTick } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { useStore } from '../../store';
import { Group, LIFTS } from '../../data/exercises';
import { GROUP_LOOK, info, matchesLift, useCustomLifts } from '../../data/liftInfo';
import { GEAR_CATS, GearCat, gearCat, guide } from '../../data/liftGuide';
import { BigBtn } from '../../sport/kit';
import { Mannequin } from '../../sport/Mannequin';
import { MUSCLE_LABEL, MuscleKey, liftMuscles, liftTouches } from '../../sport/muscles';
import { useMannequinPrefs } from '../../sport/mannequinPrefs';
import { pickBus } from '../../sport/pick';
import { fnum } from '../../lib/suivi';
import { Footer, useDockEnd, useFooterEnd } from '../../nav/footer';

const LEVEL = { 'Débutant': 1, 'Intermédiaire': 2, 'Avancé': 3 } as const;

const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Bibliothèque d'exercices : on touche un muscle sur le corps pour filtrer, puis le matériel.
 * Les mannequins visibles à l'écran s'animent ; un appui ouvre la fiche, qui arrive de la gauche.
 * En mode sélection, on coche plusieurs exercices puis « Ajouter ».
 */
const GEAR_ORDER: GearCat[] = ['Poids du corps', 'Haltères', 'Barre', 'Poulie', 'Machine'];
const GEAR_LABEL: Partial<Record<GearCat, string>> = { 'Poids du corps': 'Sans matériel' };
export default function Biblio({ route, navigation }: any) {
  const footerEnd = useFooterEnd(), dock = useDockEnd();
  const pick = !!route.params?.pick;
  const { sessions, settings, setSettings } = useStore();
  const prefs = useMannequinPrefs();
  const [q, setQ] = useState('');
  const [m, setM] = useState<MuscleKey | null>(route.params?.muscle ?? null);
  const [gear, setGear] = useState<GearCat | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [side, setSide] = useState<'face' | 'dos'>('face');
  const [visible, setVisible] = useState<string[]>([]);
  const cv = useCustomLifts();
  useLayoutEffect(() => {
    navigation.setOptions({
      title: pick ? 'Choisir des exercices' : 'Exercices',
      headerRight: () => <Pressable hitSlop={10} accessibilityLabel="Créer un exercice" onPress={() => { hTap(); navigation.navigate('SportNouvelExo', { pick }); }} style={st.headBtn}><Icon name="plus" size={16} color={c.text} /><Text style={st.headBtnT}>Créer</Text></Pressable>,
    });
  }, []);

  const byMuscle = useMemo(() => LIFTS.filter((l) => !m || liftTouches(l.id, m)).sort((a, b) => (m ? Number(liftMuscles(b.id).primary === m) - Number(liftMuscles(a.id).primary === m) : 0)), [m, cv]);
  const gearCount = useMemo(() => { const r = {} as Record<GearCat, number>; GEAR_CATS.forEach((g) => { r[g] = 0; }); byMuscle.forEach((l) => { r[gearCat(l.id)]++; }); return r; }, [byMuscle]);
  const list = useMemo(() => byMuscle.filter((l) => (!gear || gearCat(l.id) === gear) && matchesLift(l, q)), [byMuscle, gear, q]);
  const records = useMemo(() => {
    const r = new Map<string, number>();
    sessions.forEach((x) => x.exercises.forEach((e) => e.sets.forEach((t) => { if (t.weightKg > (r.get(e.exerciseId) ?? -1)) r.set(e.exerciseId, t.weightKg); })));
    return r;
  }, [sessions]);

  const tap = useCallback((id: string) => {
    hTap();
    if (pick) setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    else navigation.navigate('SportExercice', { id });
  }, [pick]);
  const done = () => { pickBus.onPick?.(sel); pickBus.onPick = null; navigation.goBack(); };
  const pickMuscle = useCallback((k: MuscleKey) => { hTick(); setM((p) => (p === k ? null : k)); }, []);
  const setSex = (x: 'h' | 'f') => { hTick(); setSettings({ ...settings, mannequin: x }); };
  // Seuls les mannequins visibles s'animent (4 au plus) : le défilement reste fluide.
  // on attend que le défilement se pose (250 ms) avant d'animer : pas de dessins préparés à la volée pendant le geste
  const viewT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onView = useRef(({ viewableItems }: { viewableItems: { key: string }[] }) => {
    const keys = viewableItems.slice(0, 4).map((v) => v.key);
    if (viewT.current) clearTimeout(viewT.current);
    viewT.current = setTimeout(() => setVisible(keys), 250);
  }).current;
  useEffect(() => () => { if (viewT.current) clearTimeout(viewT.current); }, []);
  // muscle touché, ou zone tapée dans la recherche (« abdos ») : on propose aussi les séances toutes faites
  const zone = m ? zoneOfMuscle(m) : q.trim().length > 2 ? READY_ZONES.find((z) => plain(z).startsWith(plain(q.trim()))) : undefined;
  const state = useMemo(() => (m ? { [m]: c.accentSoft } : {}), [m]);
  // Avant le premier calcul de visibilité : les trois premières cartes s'animent.
  const live = visible.length ? visible : list.slice(0, 3).map((l) => l.id);

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient pointerEvents="none" colors={['rgba(18,52,40,0.55)', 'rgba(11,10,16,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 460 }} />
      <FlatList overScrollMode="never" fadingEdgeLength={28}
        style={s.screen} data={list} keyExtractor={(l) => l.id}
        contentContainerStyle={{ paddingBottom: pick && sel.length > 0 ? footerEnd : PAGE_END + dock }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        initialNumToRender={6} maxToRenderPerBatch={6} windowSize={7} removeClippedSubviews extraData={[sel, live, records]}
        onViewableItemsChanged={onView} viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        ListHeaderComponent={
          <View>
            <GlassHouse count={LIFTS.length} />
            <Input placeholder="Rechercher un exercice" value={q} onChangeText={setQ} />
            {!pick && zone && !m ? <View style={{ marginTop: -4, marginBottom: 12 }}><ReadyLink zone={zone} navigation={navigation} /></View> : null}
            <View style={st.bodyCard}>
              <View style={st.between}>
                <Text style={st.cardT}>Touche un muscle</Text>
                <View style={st.seg}>
                  {(['h', 'f'] as const).map((x) => (
                    <Pressable key={x} onPress={() => setSex(x)} style={[st.segI, prefs.sex === x && st.segOn]} accessibilityRole="button" accessibilityState={{ selected: prefs.sex === x }}>
                      <Text style={[st.segT, prefs.sex === x && { color: c.ink }]}>{x === 'h' ? 'Homme' : 'Femme'}</Text>
                    </Pressable>))}
                </View>
              </View>
              <View style={st.sideRow}>
                {(['face', 'dos'] as const).map((x) => (
                  <Pressable key={x} onPress={() => { hTick(); setSide(x); }} style={[st.sideI, side === x && st.sideOn]} accessibilityRole="button" accessibilityState={{ selected: side === x }}>
                    <Text style={[st.segT, side === x && { color: c.text }]}>{x === 'face' ? 'Face' : 'Dos'}</Text>
                  </Pressable>))}
              </View>
              <BodyLabels side={side} sel={m} onPress={pickMuscle} tint={c.accentSoft} />
              <Text style={st.hintT}>{m ? `${MUSCLE_LABEL[m]}, ${byMuscle.length} exercices` : 'Touche un nom ou un muscle'}</Text>
            </View>
            {!pick && zone && m ? <ReadyLink zone={zone} navigation={navigation} /> : null}
            <View style={[st.between, { marginTop: 16, marginBottom: 8 }]}>
              <Text style={st.sectT}>{m ? MUSCLE_LABEL[m] : 'Tous les exercices'}</Text>
              {m ? <Pressable hitSlop={8} onPress={() => { hTick(); setM(null); }}><Text style={st.clear}>Tout afficher</Text></Pressable> : null}
            </View>
            <View style={{ marginBottom: 10 }}>
              <ScrollView overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingRight: 40 }}>
                {[null, ...GEAR_ORDER].map((x) => {
                  const on = gear === x, n = x ? gearCount[x] : byMuscle.length;
                  return <Pressable key={x ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { hTick(); setGear(x); }} style={[st.chip, on && st.chipOn]}><Text style={[st.chipT, on && { color: '#fff' }]}>{x ? GEAR_LABEL[x] ?? x : 'Tout'} {n}</Text></Pressable>;
                })}
              </ScrollView>
              <LinearGradient pointerEvents="none" colors={['rgba(21,19,27,0)', '#15131B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 36 }} />
            </View>
          </View>}
        ListFooterComponent={
          <Pressable onPress={() => { hTap(); navigation.navigate('SportNouvelExo', { pick }); }} style={st.create}>
            <View style={st.createIcon}><Icon name="sparkle" size={20} color={c.accentSoft} /></View>
            <View style={{ flex: 1 }}><Text style={st.createT}>Créer un exercice</Text><Text style={st.createS}>Un nom, quelques mots : Olos fait l'illustration et les astuces.</Text></View>
            <Icon name="chevron" size={18} color={c.mute} />
          </Pressable>}
        ListEmptyComponent={<Text style={[st.createS, { textAlign: 'center', marginVertical: 24 }]}>Aucun exercice avec ces filtres.</Text>}
        renderItem={({ item: l }) => <Cell l={l} on={sel.includes(l.id)} pick={pick} animate={live.includes(l.id)} rec={records.get(l.id)} onTap={tap} />}
      />
      {pick && sel.length > 0 && <Footer><BigBtn icon="plus" title={`Ajouter ${sel.length} exercice${sel.length > 1 ? 's' : ''}`} onPress={done} /></Footer>}
    </View>);
}

/** Une carte d'exercice : grand mannequin (animé s'il est à l'écran), muscles, matériel, niveau, record. */
const Cell = memo(function Cell({ l, on, pick, animate, rec, onTap }: { l: { id: string; name: string; group: Group }; on: boolean; pick: boolean; animate: boolean; rec?: number; onTap: (id: string) => void }) {
  const col = GROUP_LOOK[l.group].color;
  const inf = info(l.id), lv = LEVEL[guide(l.id).level];
  return (
    <Pressable onPress={() => onTap(l.id)} style={({ pressed }) => [st.cell, on && { borderColor: col, backgroundColor: `${col}14` }, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <View style={[st.thumb, { borderColor: `${col}33`, backgroundColor: `${col}12` }]}><Mannequin id={l.id} size={100} animate={animate} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.name} numberOfLines={2}>{l.name}</Text>
        <Text style={st.mus} numberOfLines={1}>{inf.muscles || l.group}</Text>
        <View style={st.meta}>
          <Text style={st.gear} numberOfLines={1}>{gearCat(l.id)}</Text>
          <Flames level={lv} />
        </View>
        <Text style={[st.rec, { color: rec != null ? col : '#A29DB3' }]}>{rec != null ? (rec > 0 ? `Record ${fnum(rec)} kg` : 'Déjà fait') : 'Jamais fait'}</Text>
      </View>
      {pick ? <View style={[st.check, on && { backgroundColor: col, borderColor: col }]}>{on && <Icon name="check" size={14} color="#fff" stroke={2.4} />}</View> : <Icon name="chevron" size={18} color={c.mute} />}
    </Pressable>);
});

const st = StyleSheet.create({
  headBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 14, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: c.border },
  headBtnT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bodyCard: { marginTop: 10, padding: 12, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(160,230,200,0.2)', backgroundColor: 'rgba(190,255,230,0.05)' },
  sideRow: { flexDirection: 'row', gap: 6, marginTop: 8, marginBottom: 4 },
  sideI: { paddingHorizontal: 13, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: c.border },
  sideOn: { borderColor: c.accentSoft, backgroundColor: 'rgba(201,184,255,0.14)' },
  cardT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  seg: { flexDirection: 'row', padding: 3, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  segI: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 9 },
  segOn: { backgroundColor: c.light },
  segT: { color: c.mute, fontFamily: font.medium, fontSize: 12 },
  bodies: { flexDirection: 'row', justifyContent: 'center', gap: 34, marginTop: 6 },
  hintT: { color: c.mute, fontFamily: font.regular, fontSize: 12, textAlign: 'center', marginTop: 6 },
  sectT: { color: c.text, fontFamily: font.display, fontSize: 19 },
  clear: { color: c.accentSoft, fontFamily: font.medium, fontSize: 12.5 },
  count: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  chipOn: { backgroundColor: 'rgba(201,184,255,0.16)', borderColor: c.accentSoft },
  chipT: { color: c.mute, fontFamily: font.medium, fontSize: 12.5 },
  cell: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 12, marginBottom: 8, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  thumb: { width: 104, height: 104, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 19 },
  mus: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  gear: { color: '#D9D4E6', fontFamily: font.regular, fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  rec: { fontFamily: font.medium, fontSize: 12, marginTop: 6 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  create: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)', backgroundColor: 'rgba(155,123,255,0.08)', marginTop: 6 },
  createIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.18)' },
  createT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 },
  createS: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 },
});
