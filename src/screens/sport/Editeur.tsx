import { BenchScene } from '../../sport/decors';
import React, { useLayoutEffect, useState } from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { uid, useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { Input, c, font, s } from '../../ui';
import { ProgramExercise } from '../../types';
import { info, liftName } from '../../data/liftInfo';
import { aimText, holdSecs, holdValue, isHold } from '../../data/holds';
import { BigBtn, IconBtn, Stepper, Thumb } from '../../sport/kit';
import { estMinutes, fmt } from '../../sport/live';
import { pickBus } from '../../sport/pick';
import { useOrbActions } from '../../orb/OrbContext';
import { alert } from '../../kit';
import { Card } from '../../ui';
import { finisher, suggestFinisher } from '../../data/finishers';
import { BLOCK_COLOR, BlockHead, Check, DrillRow, Flames, LinkBtn, Timeline } from '../../sport/blockKit';
import { cooldownPreview, musclesText, warmupPreview } from '../../sport/blocks';
import { finisherBus, reviewBus } from '../../sport/pick';
import { reviewSession } from '../../lib/sessionReview';
import { FinisherPlan } from '../../types';
import { Footer, useFooterEnd } from '../../nav/footer';

/**
 * Création / modification d'une séance type en 4 blocs : échauffement généré pour les muscles du jour, corps de séance
 * (séries, reps, charge, repos, supersets), finisher du catalogue, retour au calme.
 */
export default function Editeur({ route, navigation }: any) {
  const footerEnd = useFooterEnd();
  const { programs, setPrograms } = useStore();
  const { say } = useOrbActions();
  const existing = programs.find((x) => x.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [ex, setEx] = useState<ProgramExercise[]>(existing?.exercises ?? []);
  const [open, setOpen] = useState<number | null>(existing ? null : 0);
  const { sessions } = useStore();
  const [warm, setWarm] = useState<'auto' | 'off'>(existing?.warmup ?? 'auto');
  const [fin, setFin] = useState<FinisherPlan | null>(existing?.finisher ?? null);
  const [cool, setCool] = useState<boolean>(existing?.cooldown ?? true);
  useLayoutEffect(() => { navigation.setOptions({ title: existing ? 'Modifier la séance' : 'Nouvelle séance' }); }, []);

  const add = () => {
    pickBus.onPick = (ids) => {
      setEx((p) => { const n = [...p, ...ids.map((id) => ({ exerciseId: id, name: liftName(id), sets: 3, reps: holdSecs(id) ?? 10, restSec: info(id).rest }))]; setOpen(n.length - 1); return n; });
    };
    navigation.navigate('SportBiblio', { pick: true });
  };
  const upd = (i: number, patch: Partial<ProgramExercise>) => setEx((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) => setEx((p) => { const j = i + d; if (j < 0 || j >= p.length) return p; const n = p.slice(); [n[i], n[j]] = [n[j], n[i]]; setOpen(j); return n; });
  /** Lie l'exercice au suivant en superset (ou retire le lien). */
  const linkNext = (i: number) => setEx((p) => {
    if (i >= p.length - 1) return p;
    const n = p.map((x) => ({ ...x }));
    const a = n[i], b2 = n[i + 1];
    if (a.superset && a.superset === b2.superset) { b2.superset = undefined; if (!n.some((x, k) => k !== i && x.superset === a.superset)) a.superset = undefined; }
    else { const g = a.superset ?? b2.superset ?? uid(); a.superset = g; b2.superset = g; }
    return n;
  });
  const pickFin = () => {
    finisherBus.onPick = (x) => setFin(x);
    navigation.navigate('SportFinishers', { pick: true, exercises: ex, current: fin ?? suggestFinisher(ex) });
  };
  const wp = warmupPreview(ex, 'full', sessions);
  const cp = cooldownPreview(ex);
  const f = fin ? finisher(fin.id) : null;
  const mins = { warmup: warm === 'auto' && ex.length ? wp.minutes : 0, main: estMinutes(ex), finisher: f ? f.minutes : 0, cooldown: cool && ex.length ? cp.minutes : 0 };
  const ssLetter = (i: number) => { const g = ex[i].superset; if (!g) return null; const grp = ex.map((x, k) => ({ x, k })).filter((y) => y.x.superset === g); if (grp.length < 2) return null; const gi = Array.from(new Set(ex.filter((y) => y.superset).map((y) => y.superset))).indexOf(g); return `${String.fromCharCode(65 + gi)}${grp.findIndex((y) => y.k === i) + 1}`; };

  const store = (list: ProgramExercise[], back: number) => {
    const nm = name.trim() || `Séance ${programs.length + 1}`;
    const blocks = { warmup: warm, finisher: fin, cooldown: cool };
    if (existing) setPrograms((p) => p.map((x) => (x.id === existing.id ? { ...x, name: nm, exercises: list, ...blocks } : x)));
    else setPrograms((p) => [...p, { id: uid(), name: nm, exercises: list, ...blocks }]);
    hSuccess(); say(`« ${nm} » enregistrée.`, 'ok'); navigation.pop(back);
  };
  /** Olos relit une séance nouvelle ou dont les exercices ont changé. Sans rien à dire, il l'enregistre directement. */
  const save = () => {
    if (!ex.length) { say('Ajoute au moins un exercice.', 'warn'); return; }
    const same = existing && JSON.stringify(existing.exercises.map((e) => [e.exerciseId, e.sets, e.superset])) === JSON.stringify(ex.map((e) => [e.exerciseId, e.sets, e.superset]));
    if (same || !reviewSession(ex).length) { store(ex, 1); return; }
    reviewBus.onDone = (list) => store(list, 2);
    navigation.navigate('SportRelecture', { ex, name: name.trim() });
  };
  const remove = () => alert('Supprimer cette séance ?', 'Ton historique reste intact.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => { setPrograms((p) => p.filter((x) => x.id !== existing!.id)); navigation.popTo('Tabs', { screen: 'Sport' }); } }]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: footerEnd }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={st.label}>Nom de la séance</Text>
        <Input placeholder="Push, Pull, Jambes, Haut du corps…" value={name} onChangeText={setName} style={{ fontSize: 17, fontFamily: font.semi }} />
        <BenchScene bays={ex.slice(0, 8).map((e) => ({ name: e.name, sub: aimText(e.exerciseId, e.sets, e.reps) }))} sets={ex.reduce((t, e) => t + e.sets, 0)} minutes={mins.warmup + mins.main + mins.finisher + mins.cooldown} onAdd={add} />
        {ex.length > 0 && <View style={{ marginTop: 10 }}><Timeline parts={[{ key: 'warmup', min: mins.warmup }, { key: 'main', min: mins.main }, { key: 'finisher', min: mins.finisher }, { key: 'cooldown', min: mins.cooldown }]} /></View>}

        <Card pad={14} style={{ marginTop: 14 }}>
          <BlockHead n={1} kind="warmup" sub={ex.length ? `Préparé pour ${musclesText(wp.muscles)}` : 'Préparé dès que tu ajoutes des exercices'}
            right={<Pressable hitSlop={8} onPress={() => { hTap(); setWarm((w) => (w === 'auto' ? 'off' : 'auto')); }} style={[st.auto, warm === 'auto' && { borderColor: BLOCK_COLOR.warmup, backgroundColor: `${BLOCK_COLOR.warmup}1F` }]}><Text style={[st.autoT, warm === 'auto' && { color: BLOCK_COLOR.warmup }]}>{warm === 'auto' ? 'Auto' : 'Aucun'}</Text></Pressable>} />
          {warm === 'auto' && ex.length > 0 && (
            <View style={{ marginTop: 8 }}>
              {wp.lines.map((x, k) => <DrillRow key={k} name={x.name} detail={x.detail} pose={x.pose} color={BLOCK_COLOR.warmup} />)}
              {wp.heavy ? <DrillRow id={wp.heavy.exerciseId} name={`Série légère : ${wp.heavy.name}`} sub={`${String(wp.heavy.light.kg).replace('.', ',')} kg × ${wp.heavy.light.reps}, la moitié de ta charge`} color={BLOCK_COLOR.warmup} />
                : <Text style={st.hint}>Une série légère s'ajoute au premier exercice lourd dès qu'il a une charge.</Text>}
            </View>)}
        </Card>

        <View style={{ marginTop: 16, marginBottom: 2 }}><BlockHead n={2} kind="main" sub="Touche un exercice pour régler séries, reps, charge, repos et superset." /></View>

        {ex.map((e, i) => {
          const on = open === i;
          return (
            <View key={i} style={[st.card, on && { borderColor: 'rgba(201,184,255,0.5)' }, ssLetter(i) ? st.ss : null, ssLetter(i) && ex[i + 1]?.superset === e.superset ? { marginBottom: -6 } : null]}>
              <Pressable onPress={() => { hTap(); setOpen(on ? null : i); }} style={st.head}>
                <Thumb id={e.exerciseId} size={52} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {ssLetter(i) && <Text style={st.ssTag}>{ssLetter(i)}</Text>}
                    <Text style={[st.name, { flexShrink: 1 }]} numberOfLines={1}>{e.name}</Text>
                  </View>
                  <Text style={st.meta}>{ssLetter(i) && ex[i + 1]?.superset === e.superset ? 'Superset, ' : ''}{aimText(e.exerciseId, e.sets, e.reps)}{e.weightKg ? `, ${e.weightKg} kg` : ''}, repos {fmt(e.restSec ?? info(e.exerciseId).rest)}</Text>
                </View>
                <Icon name={on ? 'up' : 'down'} size={18} color={c.mute} />
              </Pressable>
              {on && (<>
                <View style={st.grid}>
                  <Stepper label="Séries" value={e.sets} min={1} max={12} onChange={(v) => upd(i, { sets: v })} />
                  <View style={{ width: 10 }} />
                  <Stepper label={isHold(e.exerciseId) ? 'Durée' : 'Reps'} value={holdValue(e.exerciseId, e.reps)} min={isHold(e.exerciseId) ? 15 : 1} max={isHold(e.exerciseId) ? 180 : 50} step={isHold(e.exerciseId) ? 5 : 1} format={isHold(e.exerciseId) ? (v) => `${v} s` : undefined} onChange={(v) => upd(i, { reps: v })} />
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
                  {i < ex.length - 1 && <IconBtn name="link" size={36} color={c.accentSoft} tint={e.superset && e.superset === ex[i + 1].superset ? c.accentSoft : undefined} onPress={() => linkNext(i)} label="Superset avec l'exercice suivant" />}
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
        {ex.length > 1 && <Text style={[st.hint, { textAlign: 'center' }]}>Pour un superset, ouvre un exercice et touche le maillon : il s'enchaîne avec le suivant, sans repos.</Text>}

        <Card pad={14} style={{ marginTop: 16 }}>
          <BlockHead n={3} kind="finisher" sub={f && fin ? `${f.name}, ${liftName(fin.exerciseId)}` : 'Un dernier effort court et intense, en option'} right={f ? <Flames n={f.flames} /> : undefined} />
          {f && <Text style={[st.hint, { marginTop: 8 }]}>{f.short}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <LinkBtn icon={f ? 'swap' : 'flame'} title={f ? 'Changer de finisher' : 'Ajouter un finisher'} onPress={pickFin} color={BLOCK_COLOR.finisher} />
            {f && <LinkBtn icon="close" title="Aucun" onPress={() => setFin(null)} color={c.mute} />}
          </View>
        </Card>

        <Pressable onPress={() => { hTap(); setCool((v) => !v); }}>
          <Card pad={14} style={{ marginTop: 12 }}>
            <BlockHead n={4} kind="cooldown" sub={ex.length ? `${cp.lines.length} étirements, ${cp.minutes} min, proposés à la fin` : 'Étirements des muscles travaillés'} right={<Check on={cool} color={BLOCK_COLOR.cooldown} />} />
            {cool && ex.length > 0 && <View style={{ marginTop: 8 }}>{cp.lines.map((x, k) => <DrillRow key={k} name={x.name} detail={x.detail} pose={x.pose} color={BLOCK_COLOR.cooldown} />)}</View>}
          </Card>
        </Pressable>
        {existing && <Pressable onPress={remove} style={{ alignSelf: 'center', marginTop: 22 }}><Text style={{ color: c.coral, fontFamily: font.semi }}>Supprimer la séance</Text></Pressable>}
      </ScrollView>
      <Footer><BigBtn icon="check" title="Enregistrer" onPress={save} /></Footer>
    </View>);
}

const st = StyleSheet.create({
  label: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginBottom: 4 },
  summary: { color: c.accentSoft, fontFamily: font.medium, fontSize: 13, marginTop: 6, marginBottom: 4 },
  card: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(21,19,27,0.94)', padding: 10, marginTop: 10 },
  head: { flexDirection: 'row', alignItems: 'center' },
  name: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  meta: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  grid: { flexDirection: 'row', marginTop: 14 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14, alignItems: 'center' },
  add: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.5)', marginTop: 12 },
  addT: { color: c.accentSoft, fontFamily: font.semi, fontSize: 15 },
  auto: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: c.border },
  autoT: { color: c.mute, fontFamily: font.semi, fontSize: 12.5 },
  hint: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 6, lineHeight: 17 },
  ss: { borderLeftWidth: 3, borderLeftColor: c.accentSoft },
  ssTag: { color: c.ink, backgroundColor: c.accentSoft, fontFamily: font.bold, fontSize: 11, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' },
});
