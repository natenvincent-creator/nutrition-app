import React, { useLayoutEffect, useState } from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { uid, useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { ProgramExercise } from '../../types';
import { info, liftName } from '../../data/liftInfo';
import { BigBtn, IconBtn, Stepper, Thumb } from '../../sport/kit';
import { useFooter } from '../../sport/kit';
import { estMinutes, fmt } from '../../sport/live';
import { pickBus } from '../../sport/pick';
import { useOrbActions } from '../../orb/OrbContext';
import { alert } from '../../kit';

/** Création / modification d'une séance type : chaque exercice avec séries, reps, charge et repos réglables. */
export default function Editeur({ route, navigation }: any) {
  const foot = useFooter();
  const { programs, setPrograms } = useStore();
  const { say } = useOrbActions();
  const existing = programs.find((x) => x.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [ex, setEx] = useState<ProgramExercise[]>(existing?.exercises ?? []);
  const [open, setOpen] = useState<number | null>(existing ? null : 0);
  useLayoutEffect(() => { navigation.setOptions({ title: existing ? 'Modifier la séance' : 'Nouvelle séance' }); }, []);

  const add = () => {
    pickBus.onPick = (ids) => {
      setEx((p) => { const n = [...p, ...ids.map((id) => ({ exerciseId: id, name: liftName(id), sets: 3, reps: 10, restSec: info(id).rest }))]; setOpen(n.length - 1); return n; });
    };
    navigation.navigate('SportBiblio', { pick: true });
  };
  const upd = (i: number, patch: Partial<ProgramExercise>) => setEx((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) => setEx((p) => { const j = i + d; if (j < 0 || j >= p.length) return p; const n = p.slice(); [n[i], n[j]] = [n[j], n[i]]; setOpen(j); return n; });
  const save = () => {
    if (!ex.length) { say('Ajoute au moins un exercice.', 'warn'); return; }
    const nm = name.trim() || `Séance ${programs.length + 1}`;
    if (existing) setPrograms((p) => p.map((x) => (x.id === existing.id ? { ...x, name: nm, exercises: ex } : x)));
    else setPrograms((p) => [...p, { id: uid(), name: nm, exercises: ex }]);
    hSuccess(); say(`« ${nm} » enregistrée.`, 'ok'); navigation.goBack();
  };
  const remove = () => alert('Supprimer cette séance ?', 'Ton historique reste intact.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => { setPrograms((p) => p.filter((x) => x.id !== existing!.id)); navigation.navigate('Tabs', { screen: 'Sport' }); } }]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={st.label}>Nom de la séance</Text>
        <Input placeholder="Push, Pull, Jambes, Haut du corps…" value={name} onChangeText={setName} style={{ fontSize: 17, fontFamily: font.semi }} />
        {ex.length > 0 && <Text style={st.summary}>{ex.length} exercices · {ex.reduce((t, e) => t + e.sets, 0)} séries · ~{estMinutes(ex)} min</Text>}

        {ex.map((e, i) => {
          const on = open === i;
          return (
            <View key={i} style={[st.card, on && { borderColor: 'rgba(201,184,255,0.5)' }]}>
              <Pressable onPress={() => { hTap(); setOpen(on ? null : i); }} style={st.head}>
                <Thumb id={e.exerciseId} size={52} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.name}>{e.name}</Text>
                  <Text style={st.meta}>{e.sets} × {e.reps}{e.weightKg ? ` · ${e.weightKg} kg` : ''} · repos {fmt(e.restSec ?? info(e.exerciseId).rest)}</Text>
                </View>
                <Icon name={on ? 'up' : 'down'} size={18} color={c.mute} />
              </Pressable>
              {on && (<>
                <View style={st.grid}>
                  <Stepper label="Séries" value={e.sets} min={1} max={12} onChange={(v) => upd(i, { sets: v })} />
                  <View style={{ width: 10 }} />
                  <Stepper label="Reps" value={e.reps} min={1} max={50} onChange={(v) => upd(i, { reps: v })} />
                </View>
                <View style={st.grid}>
                  <Stepper label="Charge" value={e.weightKg ?? 0} step={2.5} max={400} format={(v) => (v ? `${v} kg` : 'Libre')} onChange={(v) => upd(i, { weightKg: v || undefined })} />
                  <View style={{ width: 10 }} />
                  <Stepper label="Repos" value={e.restSec ?? info(e.exerciseId).rest} step={15} min={15} max={600} format={fmt} onChange={(v) => upd(i, { restSec: v })} />
                </View>
                <View style={st.actions}>
                  <IconBtn name="up" size={36} onPress={() => move(i, -1)} label="Monter" />
                  <IconBtn name="down" size={36} onPress={() => move(i, 1)} label="Descendre" />
                  <IconBtn name="bulb" size={36} color={c.amber} onPress={() => navigation.navigate('SportExercice', { id: e.exerciseId })} label="Astuces" />
                  <View style={{ flex: 1 }} />
                  <IconBtn name="trash" size={36} color={c.coral} onPress={() => { setEx((p) => p.filter((_, j) => j !== i)); setOpen(null); }} label="Retirer" />
                </View>
              </>)}
            </View>);
        })}

        <Pressable onPress={() => { hTap(); add(); }} style={st.add}>
          <Icon name="plus" size={20} color={c.accentSoft} />
          <Text style={st.addT}>Ajouter des exercices</Text>
        </Pressable>
        {existing && <Pressable onPress={remove} style={{ alignSelf: 'center', marginTop: 22 }}><Text style={{ color: c.coral, fontFamily: font.semi }}>Supprimer la séance</Text></Pressable>}
      </ScrollView>
      <View style={foot}><BigBtn icon="check" title="Enregistrer" onPress={save} /></View>
    </View>);
}

const st = StyleSheet.create({
  label: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginBottom: 4 },
  summary: { color: c.accentSoft, fontFamily: font.medium, fontSize: 13, marginTop: 6, marginBottom: 4 },
  card: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)', padding: 10, marginTop: 10 },
  head: { flexDirection: 'row', alignItems: 'center' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  meta: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  grid: { flexDirection: 'row', marginTop: 14 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14, alignItems: 'center' },
  add: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.5)', marginTop: 12 },
  addT: { color: c.accentSoft, fontFamily: font.semi, fontSize: 15 },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 28 },
});
