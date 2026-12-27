import { PAGE_END } from '../../lib/pageEnd';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Dots } from '../../kit';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { GROUPS, Group } from '../../data/exercises';
import { CustomLift, GROUP_LOOK, addCustomLift, sanitizeCustom } from '../../data/liftInfo';
import { imagineExercise } from '../../services/olos';
import { BodyMap } from '../../sport/BodyMap';
import { LinearGradient } from 'expo-linear-gradient';
import { GROUP_MUSCLES, MuscleKey } from '../../sport/muscles';
import { Mannequin } from '../../sport/Mannequin';
import { BigBtn, Pill } from '../../sport/kit';
import { fmt } from '../../sport/live';
import { pickBus } from '../../sport/pick';
import { useOrbActions } from '../../orb/OrbContext';
import { Footer, useFooterEnd } from '../../nav/footer';

/** Créer son exercice : un nom, quelques mots, Olos imagine l'illustration, les muscles et les astuces. */
export default function NouvelExo({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const pick = !!route.params?.pick;
  const { say } = useOrbActions();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [group, setGroup] = useState<Group>('Pectoraux');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Omit<CustomLift, 'id'> | null>(null);
  useLayoutEffect(() => { navigation.setOptions({ title: 'Créer un exercice' }); }, []);

  const imagine = async () => {
    if (!name.trim()) { say('Donne-lui au moins un nom.', 'warn'); return; }
    setBusy(true);
    try { setDraft(sanitizeCustom(await imagineExercise(name.trim(), desc.trim()), name.trim(), group)); say('Voilà ta fiche. Ajuste si besoin.', 'ok'); }
    catch (e: any) { setDraft(sanitizeCustom({}, name.trim(), group)); say(e?.message ?? 'Olos est injoignable : fiche simple créée.', 'warn'); }
    setBusy(false);
  };
  const save = () => {
    if (!draft) return;
    const id = addCustomLift(draft); hSuccess();
    if (pick) { pickBus.onPick?.([id]); pickBus.onPick = null; navigation.pop(2); }
    else navigation.replace('SportExercice', { id });
  };
  // le corps s'allume sur le muscle choisi ; toucher un muscle le choisit aussi
  const now = draft?.group ?? group;
  const state = useMemo(() => Object.fromEntries(GROUP_MUSCLES[now].map((m) => [m, c.accentSoft])) as Partial<Record<MuscleKey, string>>, [now]);
  const choose = (g: Group) => { hTap(); setGroup(g); setDraft((d) => (d ? { ...d, group: g } : d)); };
  const touch = (m: MuscleKey) => { const g = GROUPS.find((x) => GROUP_MUSCLES[x].includes(m)); if (g) choose(g); };
  const col = draft ? GROUP_LOOK[draft.group].color : GROUP_LOOK[group].color;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: draft ? footerEnd : PAGE_END }} keyboardShouldPersistTaps="handled">
        {!draft && <View style={{ marginHorizontal: -16, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 44 }}><BodyMap side="face" state={state} width={92} onPress={touch} /><BodyMap side="dos" state={state} width={92} onPress={touch} /></View>
          <LinearGradient pointerEvents="none" colors={['rgba(201,184,255,0)', 'rgba(201,184,255,0.22)', 'rgba(201,184,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'stretch', height: 1 }} />
        </View>}
        <Text style={[st.label, { marginTop: 0, marginBottom: 8 }]}>Muscle principal</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {GROUPS.map((g) => <Pressable key={g} onPress={() => choose(g)} style={[st.chip, (draft?.group ?? group) === g && { backgroundColor: 'rgba(201,184,255,0.16)', borderColor: c.accentSoft }]}><Text style={[st.chipT, (draft?.group ?? group) === g && { color: '#fff' }]}>{g}</Text></Pressable>)}
        </View>
        <Text style={st.label}>Nom</Text>
        <Input placeholder="Ex. Développé couché Smith, Pompes archer…" value={name} onChangeText={(v) => { setName(v); setDraft(null); }} />
        <Text style={st.label}>En quelques mots (facultatif)</Text>
        <Input placeholder="Ex. à la machine Smith, banc plat, prise large" value={desc} onChangeText={(v) => { setDesc(v); setDraft(null); }} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} />
        {!draft && (busy ? <View style={st.busy}><Dots /><Text style={st.busyT}>Olos imagine ton exercice…</Text></View> :
          <BigBtn icon="sparkle" title="Olos prépare la fiche" onPress={imagine} style={{ marginTop: 18 }} />)}
        {draft && (
          <View style={[st.card, { borderColor: `${col}55` }]}>
            <View style={{ alignItems: 'center' }}><Mannequin pose={draft.info.pose} size={180} animate /></View>
            <Text style={st.name}>{draft.name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}><Pill text={draft.group} color={col} /><Pill text={draft.info.gear} color={c.mute} /><Pill text={`Repos ${fmt(draft.info.rest)}`} color={c.cyan} /></View>
            <Text style={st.muscles}>{draft.info.muscles}</Text>
            {draft.info.tips.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Icon name="bulb" size={15} color={c.amber} /><Text style={st.tip}>{t}</Text></View>)}
            <Pressable onPress={imagine} style={{ alignSelf: 'center', marginTop: 14 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi }}>Refaire avec Olos</Text></Pressable>
          </View>)}
      </ScrollView>
      {draft && <Footer><BigBtn icon="check" title={pick ? 'Créer et ajouter' : 'Ajouter à mes exercices'} onPress={save} /></Footer>}
    </View>);
}

const st = StyleSheet.create({
  label: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginTop: 14, marginBottom: 4 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, marginRight: 6, marginBottom: 6 },
  chipT: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  busy: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 22 },
  busyT: { color: c.accentSoft, fontFamily: font.medium },
  card: { marginTop: 18, padding: 16, borderRadius: 22, borderWidth: 1, backgroundColor: 'rgba(21,19,27,0.94)' },
  name: { color: c.text, fontFamily: font.bold, fontSize: 20, marginTop: 6 },
  muscles: { color: c.text, fontFamily: font.medium, fontSize: 14, marginTop: 4 },
  tip: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
});
