import React, { useEffect, useState } from 'react';
import {Image, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useKeepAwake } from 'expo-keep-awake';
import { SvgImage } from '../../SvgImage';
import { GYM_SVG } from '../../sport/gymDecor';
import { useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { c, font } from '../../ui';
import { e1rm, today, workoutKcal } from '../../lib/nutrition';
import { info, liftName } from '../../data/liftInfo';
import { IconBtn, Stepper, Thumb, adjustRest, groupColor, startRest, stopRest } from '../../sport/kit';
import { Live as LiveT, LiveItem, LiveSet, SetType, fmt, live, makeItem, useLive } from '../../sport/live';
import { pickBus } from '../../sport/pick';
import { MUSIC_APPS, MusicId, appName, musicCommand, openMusicAccess, openMusicApp, useNowPlaying } from '../../services/music';
import { useOrbActions } from '../../orb/OrbContext';
import { play } from '../../orb/sounds';
import { alert } from '../../kit';

const KeepAwake = () => { try { useKeepAwake(); } catch {} return null; };

const TYPES: { id: SetType; short: string; name: string; color: string }[] = [
  { id: 'n', short: '', name: 'Normale', color: c.accentSoft },
  { id: 'w', short: 'É', name: 'Échauffement', color: c.amber },
  { id: 'd', short: 'D', name: 'Dégressive', color: '#7DD3FC' },
  { id: 'f', short: 'F', name: 'Échec', color: '#FB7185' },
];
const typeOf = (t?: SetType) => TYPES.find((x) => x.id === (t ?? 'n'))!;
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return isFinite(n) ? n : null; };

/** Champ numérique intégré à la ligne de série : on tape directement la charge ou les reps. */
function NumInput({ value, onChange, color, done, decimals }: { value: number; onChange: (v: number) => void; color: string; done: boolean; decimals?: boolean }) {
  const [txt, setTxt] = useState(String(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setTxt(String(value)); }, [value, focus]);
  return (
    <TextInput
      value={txt} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus maxLength={6}
      onFocus={() => setFocus(true)} onBlur={() => { setFocus(false); const n = num(txt); if (n == null) setTxt(String(value)); }}
      onChangeText={(t) => { setTxt(t); const n = num(t); if (n != null) onChange(Math.max(0, n)); }}
      style={[st.input, focus && { borderColor: color, backgroundColor: `${color}1A` }, done && { color: c.mute }]} />);
}

/** Séance en direct : une seule page. Tous les exercices sont visibles, on saisit et on coche les séries sur place. */
export default function Live({ navigation }: any) {
  const l = useLive();
  const ins = useSafeAreaInsets();
  const { sessions, addSession, profile } = useStore();
  const { say } = useOrbActions();
  const [closed, setClosed] = useState<Record<number, boolean>>({});
  const [menu, setMenu] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});
  const [, tick] = useState(0);
  const [view, setView] = useState<'focus' | 'list'>('focus');
  const [focusEx, setFocusEx] = useState<number | null>(null);
  useEffect(() => { play('start'); }, []);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!l && navigation.isFocused()) navigation.goBack(); }, [!l]);
  if (!l) return null;

  const counted = (t: LiveSet) => t.done && (t.type ?? 'n') !== 'w';
  const allSets = l.items.flatMap((it) => it.sets);
  const doneN = allSets.filter((t) => t.done).length;
  const volume = Math.round(l.items.reduce((v, it) => v + it.sets.filter(counted).reduce((a, t) => a + t.kg * t.reps, 0), 0));
  const allDone = l.items.length > 0 && allSets.every((t) => t.done);
  const elapsed = (Date.now() - l.startedAt) / 1000;
  const minutes = Math.max(1, Math.round(elapsed / 60));
  const kcal = workoutKcal(5, profile.weightKg, minutes);
  const left = l.restEnd ? Math.max(0, (l.restEnd - Date.now()) / 1000) : 0;
  const activeIdx = (() => { const i = l.items.findIndex((it) => it.sets.some((t) => !t.done)); return i < 0 ? l.idx : i; })();
  const nextSet = (() => { const it = l.items[activeIdx]; const j = it ? it.sets.findIndex((t) => !t.done) : -1; return it && j >= 0 ? `${it.name} · série ${j + 1}` : ''; })();

  const patchItem = (i: number, f: (it: LiveItem) => LiveItem) => live.set((x) => ({ ...x, items: x.items.map((it, k) => (k === i ? f(it) : it)) }));
  const patchSet = (i: number, j: number, p: Partial<LiveSet>, spread?: boolean) => patchItem(i, (it) => ({
    ...it, sets: it.sets.map((t, k) => (k === j ? { ...t, ...p } : spread && k > j && !t.done && p.kg != null ? { ...t, kg: p.kg } : t)),
  }));

  const validate = (i: number, j: number) => {
    const it = l.items[i]; const set = it.sets[j];
    const type = set.type ?? 'n';
    const prevBest = Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === it.exerciseId).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
    patchSet(i, j, { done: true });
    live.set((x) => ({ ...x, idx: i }));
    hSuccess(); play('set');
    if (type !== 'w' && prevBest > 0 && e1rm(set.kg, set.reps) > prevBest) { say(`Record sur ${it.name} : ${set.kg} kg × ${set.reps}.`, 'tap'); play('pr'); }
    const remaining = l.items.reduce((t, x, k) => t + x.sets.filter((s, m) => !s.done && !(k === i && m === j)).length, 0);
    if (remaining > 0) startRest(type === 'w' ? Math.min(it.restSec, 45) : type === 'd' ? Math.min(it.restSec, 20) : it.restSec, it.exerciseId);
  };
  const toggle = (i: number, j: number) => (l.items[i].sets[j].done ? patchSet(i, j, { done: false }) : validate(i, j));
  const cycleType = (i: number, j: number) => { hTap(); const t = l.items[i].sets[j].type ?? 'n'; patchSet(i, j, { type: TYPES[(TYPES.findIndex((x) => x.id === t) + 1) % TYPES.length].id }); };
  const addSet = (i: number) => { hTap(); patchItem(i, (it) => { const lst = it.sets[it.sets.length - 1]; return { ...it, sets: [...it.sets, { kg: lst?.kg ?? 0, reps: lst?.reps ?? it.reps, done: false }] }; }); };
  const delSet = (i: number, j: number) => alert('Supprimer cette série ?', undefined, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => patchItem(i, (it) => ({ ...it, sets: it.sets.filter((_, k) => k !== j) })) },
  ]);
  const move = (i: number, d: number) => { const k = i + d; if (k < 0 || k >= l.items.length) return; hTap(); live.set((x) => { const items = [...x.items]; [items[i], items[k]] = [items[k], items[i]]; return { ...x, items, idx: Math.min(x.idx, items.length - 1) }; }); setClosed({}); setMenu(k); };
  const removeEx = (i: number) => alert(`Retirer ${l.items[i].name} ?`, 'Ses séries ne seront pas enregistrées.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => { setMenu(null); setClosed({}); live.set((x) => ({ ...x, items: x.items.filter((_, k) => k !== i), idx: 0 })); } },
  ]);
  const addExercises = () => {
    pickBus.onPick = (ids) => live.set((x) => ({ ...x, items: [...x.items, ...ids.map((id) => makeItem({ exerciseId: id, name: liftName(id), sets: 3, reps: 10, restSec: info(id).rest }, sessions))] }));
    navigation.navigate('SportBiblio', { pick: true });
  };

  const save = (x: LiveT) => {
    stopRest();
    const exercises = x.items.map((it) => ({ exerciseId: it.exerciseId, name: it.name, sets: it.sets.filter(counted).map((t) => ({ reps: t.reps, weightKg: t.kg })) })).filter((e) => e.sets.length);
    const mins = Math.max(1, Math.round((Date.now() - x.startedAt) / 60000));
    const records = exercises.filter((e) => {
      const prev = Math.max(0, ...sessions.flatMap((s) => s.exercises.filter((y) => y.exerciseId === e.exerciseId).flatMap((y) => y.sets.map((t) => e1rm(t.weightKg, t.reps)))));
      return prev > 0 && Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))) > prev;
    }).map((e) => e.name);
    const kc = workoutKcal(5, profile.weightKg, mins);
    if (exercises.length) addSession({ date: today(), title: x.title, minutes: mins, kcal: kc, exercises });
    setTimeout(() => live.set(null), 300);
    navigation.replace('SportBilan', { title: x.title, minutes: mins, kcal: kc, exercises, records, programId: x.programId, saved: exercises.length > 0 });
  };
  const finish = () => {
    const n = allSets.filter(counted).length;
    if (allDone) return save(l);
    alert('Terminer la séance ?', n ? `${n} série${n > 1 ? 's' : ''} validée${n > 1 ? 's' : ''}. Seules les séries cochées sont enregistrées.` : 'Aucune série cochée pour l\'instant.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Abandonner', style: 'destructive', onPress: () => { stopRest(); live.set(null); } },
      ...(n ? [{ text: 'Terminer et enregistrer', onPress: () => save(l) }] : []),
    ]);
  };

  const Stat = ({ v, u, label }: { v: string | number; u?: string; label: string }) => (
    <View style={st.stat}><Text style={st.statV}>{v}<Text style={st.statU}>{u ? ' ' + u : ''}</Text></Text><Text style={st.statL}>{label}</Text></View>);

  return (
    <View style={{ flex: 1, paddingTop: ins.top + 6 }}>
      <KeepAwake />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}><SvgImage xml={GYM_SVG} slice /></View>
      <LinearGradient pointerEvents="none" colors={[`${l.items[activeIdx] ? groupColor(l.items[activeIdx].exerciseId) : c.accentSoft}22`, 'transparent']} style={[StyleSheet.absoluteFill, { height: 300 }]} />
      <View style={st.top}>
        <IconBtn name="down" onPress={() => navigation.goBack()} label="Réduire la séance" />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={st.topTitle} numberOfLines={1}>{l.title}</Text>
          <Text style={st.topTime}>{fmt(elapsed)}</Text>
        </View>
        <Pressable onPress={() => { hTap(); finish(); }} style={st.finish}><Text style={st.finishT}>Terminer</Text></Pressable>
      </View>
      {view === 'list' && <View style={st.stats}>
        <Stat v={volume.toLocaleString('fr-FR')} u="kg" label="Volume" />
        <View style={st.sep} />
        <Stat v={`${doneN}/${allSets.length}`} label="Séries" />
        <View style={st.sep} />
        <Stat v={kcal} u="kcal" label="Dépense est." />
      </View>}

      {view === 'focus' ? (
        <Focus l={l} sessions={sessions} exIdx={Math.min(focusEx ?? activeIdx, Math.max(0, l.items.length - 1))} setExIdx={setFocusEx} allDone={allDone} left={left} nextSet={nextSet || nextLabel(l)}
          patchSet={patchSet} validate={validate} onList={() => { hTap(); setView('list'); }} onAdd={addExercises} onFinish={finish} navigation={navigation} />
      ) : (<>
      <Pressable onPress={() => { hTap(); setView('focus'); setFocusEx(null); }} style={st.backFocus}><Icon name="target" size={15} color={c.accentSoft} /><Text style={st.link}>Revenir à la série en cours</Text></Pressable>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 250 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {l.items.map((it, i) => {
          const col = groupColor(it.exerciseId);
          const isActive = i === activeIdx && !allDone;
          const done = it.sets.every((t) => t.done);
          const open = closed[i] === undefined ? !done || isActive : !closed[i];
          const shown = it.sets.filter(counted).length;
          const exKcal = Math.round(workoutKcal(5, profile.weightKg, (shown * (45 + it.restSec)) / 60));
          let n = 0;
          return (
            <View key={i} style={[st.card, isActive && { borderColor: `${col}88` }]}>
              <Pressable onPress={() => { hTap(); setClosed((x) => ({ ...x, [i]: open })); }} style={st.cardHead}>
                <Pressable onPress={() => navigation.navigate('SportExercice', { id: it.exerciseId })}><Thumb id={it.exerciseId} size={isActive ? 78 : 54} animate={isActive} /></Pressable>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.exName} numberOfLines={1}>{it.name}</Text>
                  <Text style={[st.exSub, done && { color: c.mint }]}>{done ? `Terminé · ${shown} série${shown > 1 ? 's' : ''}` : `${it.sets.length} × ${it.reps} · repos ${fmt(it.restSec)}`}{shown ? ` · ≈ ${exKcal} kcal` : ''}</Text>
                </View>
                <IconBtn name="list" size={36} onPress={() => setMenu(menu === i ? null : i)} label="Options de l'exercice" tint={menu === i ? col : undefined} />
              </Pressable>
              {menu === i && (
                <View style={st.menu}>
                  {[
                    { t: 'Fiche', f: () => navigation.navigate('SportExercice', { id: it.exerciseId }) },
                    { t: 'Note', f: () => { setNoteOpen((x) => ({ ...x, [i]: !x[i] })); } },
                    { t: 'Monter', f: () => move(i, -1) }, { t: 'Descendre', f: () => move(i, 1) },
                    { t: 'Repos −15 s', f: () => patchItem(i, (x) => ({ ...x, restSec: Math.max(15, x.restSec - 15) })) },
                    { t: 'Repos +15 s', f: () => patchItem(i, (x) => ({ ...x, restSec: x.restSec + 15 })) },
                    { t: 'Retirer', f: () => removeEx(i), danger: true },
                  ].map((a: any) => (
                    <Pressable key={a.t} onPress={() => { hTap(); a.f(); }} style={[st.menuBtn, a.danger && { borderColor: 'rgba(251,113,133,0.5)' }]}><Text style={[st.menuT, a.danger && { color: '#FB7185' }]}>{a.t}</Text></Pressable>))}
                </View>)}
              {open && (<>
                {(noteOpen[i] || it.note) ? (
                  <TextInput value={it.note ?? ''} onChangeText={(t) => patchItem(i, (x) => ({ ...x, note: t }))} placeholder="Note (réglage machine, sensation…)" placeholderTextColor={c.mute} multiline style={st.note} />
                ) : null}
                <View style={st.thRow}>{['Série', 'Précédent', 'kg', 'Reps', ''].map((h, k) => <Text key={k} style={[st.th, k === 0 && { flex: 0.8 }, k === 1 && { flex: 1.5 }, k === 4 && { flex: 0.8 }]}>{h}</Text>)}</View>
                {it.sets.map((t, j) => {
                  const ty = typeOf(t.type); if ((t.type ?? 'n') === 'n') n++;
                  const next = isActive && j === it.sets.findIndex((x) => !x.done);
                  return (
                    <Pressable key={j} onLongPress={() => delSet(i, j)} delayLongPress={450} style={[st.tr, next && { backgroundColor: `${col}1A`, borderColor: `${col}55` }, t.done && { backgroundColor: 'rgba(52,211,153,0.07)' }]}>
                      <Pressable onPress={() => cycleType(i, j)} hitSlop={6} style={{ flex: 0.8, alignItems: 'center' }}>
                        <View style={[st.badge, { borderColor: `${ty.color}66`, backgroundColor: `${ty.color}18` }]}><Text style={[st.badgeT, { color: ty.color }]}>{ty.short || n}</Text></View>
                      </Pressable>
                      <Text style={[st.prev]}>{t.prevKg != null ? `${t.prevKg} × ${t.prevReps}` : '—'}</Text>
                      <View style={st.cell}><NumInput decimals value={t.kg} done={t.done} color={col} onChange={(v) => patchSet(i, j, { kg: v }, true)} /></View>
                      <View style={st.cell}><NumInput value={t.reps} done={t.done} color={col} onChange={(v) => patchSet(i, j, { reps: Math.round(v) })} /></View>
                      <Pressable hitSlop={8} onPress={() => toggle(i, j)} style={{ flex: 0.8, alignItems: 'center' }}>
                        <View style={[st.check, t.done && { backgroundColor: c.mint, borderColor: c.mint }]}>{t.done && <Icon name="check" size={16} color="#05130D" stroke={2.6} />}</View>
                      </Pressable>
                    </Pressable>);
                })}
                <View style={st.cardFoot}>
                  <Pressable onPress={() => addSet(i)} style={st.addSet}><Icon name="plus" size={15} color={c.accentSoft} /><Text style={st.link}>Série</Text></Pressable>
                  <Text style={st.hint}>Touche le rond pour changer le type · appui long pour supprimer</Text>
                </View>
              </>)}
            </View>);
        })}
        {l.items.length === 0 && (
          <View style={{ alignItems: 'center', paddingTop: 30 }}>
            <Thumb pose="bench" size={110} />
            <Text style={[st.exName, { textAlign: 'center', marginTop: 14 }]}>Séance libre</Text>
            <Text style={[st.exSub, { textAlign: 'center' }]}>Ajoute ton premier exercice, je gère le reste.</Text>
          </View>)}
        <Pressable onPress={() => { hTap(); addExercises(); }} style={st.addEx}><Icon name="plus" size={18} color={c.accentSoft} /><Text style={st.link}>Ajouter un exercice</Text></Pressable>
        {l.items.length > 0 && <Pressable onPress={() => { hTap(); finish(); }} style={st.endBtn}><Text style={st.endT}>{allDone ? 'Terminer la séance' : 'Terminer la séance'}</Text></Pressable>}
      </ScrollView>

      </>)}
      {/* Zone fixe en bas : repos en cours + musique */}
      <View style={[st.dock, { paddingBottom: Math.max(ins.bottom, 10) + 8 }]}>
        <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(7,6,12,0.92)', '#07060C']} locations={[0, 0.25, 1]} style={StyleSheet.absoluteFill} />
        {l.restEnd && view === 'list' ? <Rest left={left} total={l.restTotal} next={nextSet || nextLabel(l)} /> : null}
        <Music />
      </View>
    </View>);
}


const AMB = '#E9B872';
const OK = '#8FD9B6';
/** Plus petit nombre de reps qui bat le record estimé (1RM) à cette charge, ou null. */
const repsToBeat = (kg: number, best: number) => { if (!(best > 0) || !(kg > 0)) return null; for (let r = 1; r <= 30; r++) if (e1rm(kg, r) > best) return r; return null; };

/** Mode focus : une série à la fois, gros chiffres, gros bouton ; pendant le repos, le minuteur prend toute la place. */
function Focus({ l, sessions, exIdx, setExIdx, allDone, left, nextSet, patchSet, validate, onList, onAdd, onFinish, navigation }: {
  l: LiveT; sessions: any[]; exIdx: number; setExIdx: (i: number | null) => void; allDone: boolean; left: number; nextSet: string;
  patchSet: (i: number, j: number, p: Partial<LiveSet>, spread?: boolean) => void; validate: (i: number, j: number) => void;
  onList: () => void; onAdd: () => void; onFinish: () => void; navigation: any;
}) {
  const [selSet, setSelSet] = useState<number | null>(null);
  useEffect(() => { setSelSet(null); }, [exIdx]);
  const it = l.items[exIdx];
  if (!it) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingBottom: 140, gap: 10 }}>
      <Thumb pose="bench" size={120} />
      <Text style={[st.fName, { marginTop: 10 }]}>Séance libre</Text>
      <Text style={st.fSub}>Ajoute ton premier exercice pour commencer.</Text>
      <Pressable onPress={() => { hTap(); onAdd(); }} style={[st.validate, { alignSelf: 'stretch', marginTop: 16 }]}><Icon name="plus" size={20} color="#1A1205" stroke={2.4} /><Text style={st.validateT}>Ajouter un exercice</Text></Pressable>
    </View>);
  const col = groupColor(it.exerciseId);
  const firstTodo = it.sets.findIndex((t) => !t.done);
  const j = selSet ?? (firstTodo >= 0 ? firstTodo : it.sets.length - 1);
  const set = it.sets[j];
  const exDone = it.sets.every((t) => t.done);
  const best = Math.max(0, ...sessions.flatMap((x: any) => x.exercises.filter((e: any) => e.exerciseId === it.exerciseId).flatMap((e: any) => e.sets.map((t: any) => e1rm(t.weightKg, t.reps)))));
  const beat = set && (set.type ?? 'n') !== 'w' ? repsToBeat(set.kg, best) : null;
  const normalIdx = (k: number) => it.sets.slice(0, k + 1).filter((t) => (t.type ?? 'n') !== 'w').length;
  const resting = !!l.restEnd;
  const prevDone = (() => { for (let k = it.sets.length - 1; k >= 0; k--) if (it.sets[k].done) return { k, t: it.sets[k] }; return null; })();
  const segs = l.items.map((x) => x.sets.length ? x.sets.filter((t) => t.done).length / x.sets.length : 0);
  const kgStep = set && set.kg >= 20 ? 2.5 : 1;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, marginTop: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {segs.map((f, k) => (
            <Pressable key={k} hitSlop={8} onPress={() => { hTap(); setExIdx(k); }} style={st.seg}>
              <View style={[st.segFill, { backgroundColor: f >= 1 ? OK : AMB, transform: [{ translateX: `${(f - 1) * 100}%` as any }] }]} />
              {k === exIdx && <View style={st.segCur} />}
            </Pressable>))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={st.fMeta}>Exercice {exIdx + 1} sur {l.items.length}</Text>
          <Pressable onPress={onList} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="list" size={16} color={c.accentSoft} /><Text style={st.fLink}>Toute la séance</Text></Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {resting ? (<>
          {prevDone && (
            <View style={st.doneChip}>
              <Icon name="check" size={15} color={OK} stroke={2.4} />
              <Text style={st.doneChipT}>Série validée · {prevDone.t.kg.toLocaleString('fr-FR')} kg × {prevDone.t.reps}</Text>
              {prevDone.t.prevKg != null && prevDone.t.kg > prevDone.t.prevKg && <Text style={[st.doneChipT, { color: OK }]}>+{(prevDone.t.kg - prevDone.t.prevKg).toLocaleString('fr-FR')} kg</Text>}
            </View>)}
          <BigRest left={left} total={l.restTotal} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => { hTap(); adjustRest(-15); }} style={st.rBtn}><Text style={st.rBtnT}>−15 s</Text></Pressable>
            <Pressable onPress={() => { hTap(); adjustRest(15); }} style={st.rBtn}><Text style={st.rBtnT}>+15 s</Text></Pressable>
            <Pressable onPress={() => { hTap(); stopRest(); }} style={[st.rBtn, { borderColor: 'rgba(201,184,255,0.5)' }]}><Text style={[st.rBtnT, { color: c.accentSoft }]}>Passer</Text></Pressable>
          </View>
          {!!nextSet && (
            <View style={st.nextCard}>
              <Thumb id={l.items[l.items.findIndex((x) => x.sets.some((t) => !t.done))]?.exerciseId ?? it.exerciseId} size={52} />
              <View style={{ flex: 1 }}><Text style={st.fMeta}>Ensuite</Text><Text style={st.nextT} numberOfLines={1}>{nextSet}</Text></View>
            </View>)}
        </>) : (<>
          <Pressable onPress={() => navigation.navigate('SportExercice', { id: it.exerciseId })} style={{ alignItems: 'center', marginTop: 6 }}>
            <Thumb id={it.exerciseId} size={150} animate />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable disabled={exIdx === 0} onPress={() => { hTap(); setExIdx(exIdx - 1); }} hitSlop={10} style={[st.arrow, exIdx === 0 && { opacity: 0.25 }]}><Icon name="back" size={18} color={c.text} /></Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={st.fName} numberOfLines={2}>{it.name}</Text>
              <Text style={st.fSub} numberOfLines={1}>{info(it.exerciseId).muscles}</Text>
            </View>
            <Pressable disabled={exIdx >= l.items.length - 1} onPress={() => { hTap(); setExIdx(exIdx + 1); }} hitSlop={10} style={[st.arrow, exIdx >= l.items.length - 1 && { opacity: 0.25 }]}><Icon name="chevron" size={18} color={c.text} /></Pressable>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
            {it.sets.map((t, k) => {
              const w = (t.type ?? 'n') === 'w';
              const curr = k === j && !exDone;
              return (
                <Pressable key={k} onPress={() => { hTap(); setSelSet(k); }} accessibilityLabel={`Série ${k + 1}`}
                  style={[st.pill, t.done && { backgroundColor: OK, borderColor: OK }, curr && { borderColor: AMB, borderWidth: 2 }, k === j && exDone && { borderColor: c.text }]}>
                  {t.done && !w ? <Icon name="check" size={17} color="#05130D" stroke={2.6} /> : <Text style={[st.pillT, t.done && { color: '#05130D' }, curr && { color: c.text }]}>{w ? 'É' : normalIdx(k)}</Text>}
                </Pressable>);
            })}
            <Pressable onPress={() => { hTap(); patchSetAdd(it, exIdx); }} accessibilityLabel="Ajouter une série" style={[st.pill, { borderStyle: 'dashed' }]}><Icon name="plus" size={16} color={c.mute} /></Pressable>
          </View>

          {set && (
            <View style={[st.fCard, { borderColor: set.done ? 'rgba(143,217,182,0.35)' : 'rgba(255,255,255,0.08)' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={st.fCardT}>{(set.type ?? 'n') === 'w' ? 'Échauffement' : `Série ${normalIdx(j)} sur ${it.sets.filter((t) => (t.type ?? 'n') !== 'w').length}`}{set.done ? ' · faite' : ''}</Text>
                {beat != null && !set.done && <View style={st.recChip}><Icon name="flame" size={13} color={AMB} /><Text style={st.recT}>Record si {set.kg.toLocaleString('fr-FR')} × {beat}</Text></View>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 10 }}>
                <BigStepper label="Charge" unit="kg" value={set.kg} decimals step={kgStep} onChange={(v) => patchSet(exIdx, j, { kg: v }, true)} />
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
                <BigStepper label="Répétitions" value={set.reps} step={1} onChange={(v) => patchSet(exIdx, j, { reps: Math.round(v) })} />
              </View>
              <Text style={st.fLast}>{set.prevKg != null ? `Dernière fois : ${set.prevKg.toLocaleString('fr-FR')} kg × ${set.prevReps}` : 'Première fois sur cet exercice'} · repos {fmt(it.restSec)}</Text>
            </View>)}

          {allDone ? (
            <Pressable onPress={() => { hTap(); onFinish(); }} style={[st.validate, { backgroundColor: OK }]}><Icon name="check" size={22} color="#05130D" stroke={2.6} /><Text style={[st.validateT, { color: '#05130D' }]}>Terminer la séance</Text></Pressable>
          ) : set && !set.done ? (
            <Pressable onPress={() => { validate(exIdx, j); setSelSet(null); }} style={st.validate}><Icon name="check" size={22} color="#1A1205" stroke={2.6} /><Text style={st.validateT}>Valider la série</Text></Pressable>
          ) : exDone ? (
            <Pressable onPress={() => { hTap(); setExIdx(null); }} style={[st.validate, { backgroundColor: 'rgba(255,255,255,0.08)' }]}><Text style={[st.validateT, { color: c.text }]}>Exercice suivant</Text><Icon name="next" size={20} color={c.text} /></Pressable>
          ) : (
            <Pressable onPress={() => { hTap(); patchSet(exIdx, j, { done: false }); }} style={[st.validate, { backgroundColor: 'rgba(255,255,255,0.08)' }]}><Text style={[st.validateT, { color: c.text }]}>Annuler la validation</Text></Pressable>
          )}
        </>)}
      </ScrollView>
    </View>);
}
// Ajout d'une série depuis le mode focus (copie la dernière).
const patchSetAdd = (it: LiveItem, i: number) => live.set((x) => ({ ...x, items: x.items.map((y, k) => k !== i ? y : { ...y, sets: [...y.sets, { kg: y.sets[y.sets.length - 1]?.kg ?? 0, reps: y.sets[y.sets.length - 1]?.reps ?? y.reps, done: false }] }) }));

/** Stepper géant : − / valeur (touchable pour taper) / +. */
function BigStepper({ label, unit, value, step, decimals, onChange }: { label: string; unit?: string; value: number; step: number; decimals?: boolean; onChange: (v: number) => void }) {
  const bump = (d: number) => { hTap(); onChange(Math.max(0, Math.round((value + d) * 100) / 100)); };
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <Text style={st.fMeta}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' }}>
        <Pressable onPress={() => bump(-step)} onLongPress={() => bump(-step * 4)} accessibilityLabel={`Moins ${label}`} style={st.stepBtn}><Icon name="minus" size={20} color={c.text} /></Pressable>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <BigNum value={value} decimals={decimals} onChange={onChange} />
          {!!unit && <Text style={st.fUnit}>{unit}</Text>}
        </View>
        <Pressable onPress={() => bump(step)} onLongPress={() => bump(step * 4)} accessibilityLabel={`Plus ${label}`} style={st.stepBtn}><Icon name="plus" size={20} color={c.text} /></Pressable>
      </View>
    </View>);
}
function BigNum({ value, decimals, onChange }: { value: number; decimals?: boolean; onChange: (v: number) => void }) {
  const [txt, setTxt] = useState(String(value).replace('.', ','));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setTxt(String(value).replace('.', ',')); }, [value, focus]);
  return <TextInput value={txt} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus maxLength={5}
    onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    onChangeText={(t) => { setTxt(t); const n = num(t); if (n != null) onChange(Math.max(0, n)); }}
    style={st.bigNum} />;
}

/** Minuteur de repos plein écran : anneau ambre qui se vide. */
function BigRest({ left, total }: { left: number; total: number }) {
  const S = 236, R = 98, C = 2 * Math.PI * R, p = total ? left / total : 0;
  return (
    <View style={{ width: S, height: S, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 6 }}>
      <Svg width={S} height={S} style={StyleSheet.absoluteFill}>
        <Circle cx={S / 2} cy={S / 2} r={112} stroke="rgba(233,184,114,0.16)" strokeWidth={1} fill="none" strokeDasharray="2 6" />
        <Circle cx={S / 2} cy={S / 2} r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={12} fill="none" />
        <Circle cx={S / 2} cy={S / 2} r={R} stroke={left <= 3 ? '#FB7185' : AMB} strokeWidth={12} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - p)} rotation={-90} originX={S / 2} originY={S / 2} />
        <Circle cx={S / 2} cy={S / 2} r={80} stroke="rgba(233,184,114,0.22)" strokeWidth={1} fill="none" />
      </Svg>
      <Text style={st.fMeta}>Repos</Text>
      <Text style={st.restBig}>{fmt(Math.ceil(left))}</Text>
      <Text style={st.fMeta}>sur {fmt(total)}</Text>
    </View>);
}

const nextLabel = (l: LiveT) => { const it = l.items[l.idx]; return it ? it.name : ''; };

/** Minuteur de repos : anneau qui se vide, ajustable à ±15 s. L'alarme est gérée globalement (LiveTicker). */
function Rest({ left, total, next }: { left: number; total: number; next: string }) {
  const R = 29, C = 2 * Math.PI * R, p = total ? left / total : 0;
  return (
    <View style={st.rest}>
      <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={70} height={70} style={StyleSheet.absoluteFill}>
          <Circle cx={35} cy={35} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={6} fill="none" />
          <Circle cx={35} cy={35} r={R} stroke={left <= 3 ? c.amber : c.accentSoft} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - p)} transform="rotate(-90 35 35)" />
        </Svg>
        <Text style={st.restTime}>{fmt(Math.ceil(left))}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.restLabel}>Repos</Text>
        <Text style={st.restNext} numberOfLines={1}>Ensuite : {next}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
          <Pressable onPress={() => { hTap(); adjustRest(-15); }} style={st.restBtn}><Text style={st.restBtnT}>−15</Text></Pressable>
          <Pressable onPress={() => { hTap(); adjustRest(15); }} style={st.restBtn}><Text style={st.restBtnT}>+15</Text></Pressable>
          <Pressable onPress={() => { hTap(); stopRest(); }} style={[st.restBtn, { borderColor: c.accentSoft }]}><Text style={[st.restBtnT, { color: c.accentSoft }]}>Passer</Text></Pressable>
        </View>
      </View>
    </View>);
}

/** Lecteur : titre, artiste, pochette et commandes (nouvelle version de l'app), sinon ouverture de l'appli de musique. */
function Music() {
  const { settings, setSettings } = useStore();
  const { np, access, native } = useNowPlaying(true);
  const [choose, setChoose] = useState(false);
  const pref = (settings.music as MusicId) ?? 'youtube';
  const title = np.title ?? (native && !access ? 'Ta musique' : 'Aucune musique');
  const sub = np.artist ? `${np.artist}${np.app ? ' · ' + appName(np.app) : ''}` : native && !access ? 'Touche ici pour afficher le titre' : MUSIC_APPS.find((m) => m.id === pref)!.name;
  const tapInfo = () => { hTap(); if (native && !access) openMusicAccess(); else if (!np.title) setChoose((v) => !v); else openMusicApp(pref); };
  return (
    <View style={st.music}>
      {choose && (
        <View style={st.choose}>
          {MUSIC_APPS.map((m) => (
            <Pressable key={m.id} onPress={() => { hTap(); setSettings((x) => ({ ...x, music: m.id as any })); setChoose(false); openMusicApp(m.id); }} style={[st.chooseItem, pref === m.id && { borderColor: c.accentSoft }]}>
              <Text style={st.chooseT}>{m.name}</Text>
            </Pressable>))}
        </View>)}
      <View style={st.musicRow}>
        <Pressable onPress={tapInfo} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={st.art}>{np.artwork ? <Image source={{ uri: np.artwork }} style={{ width: 44, height: 44 }} /> : <Icon name="music" size={20} color={c.accentSoft} />}</View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={st.mTitle} numberOfLines={1}>{title}</Text>
            <Text style={st.mSub} numberOfLines={1}>{sub}</Text>
          </View>
        </Pressable>
        {native ? (<>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('previous'); }} style={st.mBtn}><Icon name="prev" size={18} color={c.text} /></Pressable>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('toggle'); }} style={[st.mBtn, st.mPlay]}><Icon name={np.playing ? 'pause' : 'play'} size={18} color="#fff" stroke={2} /></Pressable>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('next'); }} style={st.mBtn}><Icon name="chevron" size={18} color={c.text} /></Pressable>
        </>) : (
          <Pressable onPress={() => { hTap(); openMusicApp(pref); }} style={[st.mBtn, st.mPlay, { width: 'auto', paddingHorizontal: 14 }]}><Text style={{ color: '#fff', fontFamily: font.semi, fontSize: 13 }}>Ouvrir</Text></Pressable>)}
      </View>
    </View>);
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  topTitle: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  topTime: { color: c.text, fontFamily: font.bold, fontSize: 22, letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
  finish: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.5)' },
  finishT: { color: c.mint, fontFamily: font.semi, fontSize: 13 },
  stats: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 14, marginTop: 12, marginBottom: 12, paddingVertical: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.85)' },
  stat: { flex: 1, alignItems: 'center' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
  statU: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 1 },
  sep: { width: 1, height: 26, backgroundColor: c.border },
  card: { marginBottom: 12, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)', padding: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  exName: { color: c.text, fontFamily: font.bold, fontSize: 17, letterSpacing: -0.3 },
  exSub: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  menuBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  menuT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
  note: { marginTop: 10, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)', color: c.text, fontFamily: font.regular, fontSize: 13.5, paddingHorizontal: 12, paddingVertical: 8 },
  thRow: { flexDirection: 'row', paddingHorizontal: 4, paddingTop: 12, paddingBottom: 4 },
  th: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 11.5, textAlign: 'center' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, borderRadius: 14, borderWidth: 1, borderColor: 'transparent', marginBottom: 3 },
  prev: { flex: 1.5, color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center', fontVariant: ['tabular-nums'] },
  cell: { flex: 1, paddingHorizontal: 4 },
  input: { height: 40, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', color: c.text, fontFamily: font.semi, fontSize: 16, textAlign: 'center', padding: 0, fontVariant: ['tabular-nums'] },
  badge: { minWidth: 28, height: 28, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeT: { fontFamily: font.bold, fontSize: 13 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingHorizontal: 4 },
  addSet: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)' },
  hint: { flex: 1, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginLeft: 10 },
  link: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14 },
  addEx: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 4, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.45)' },
  endBtn: { marginTop: 12, alignItems: 'center', padding: 15, borderRadius: 16, backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.5)' },
  endT: { color: c.mint, fontFamily: font.semi, fontSize: 15 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 26, paddingLeft: 96, paddingRight: 16, gap: 10 },
  rest: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: 'rgba(30,22,54,0.92)' },
  restTime: { color: c.text, fontFamily: font.bold, fontSize: 17, fontVariant: ['tabular-nums'] },
  restLabel: { color: c.accentSoft, fontFamily: font.medium, fontSize: 13 },
  restNext: { color: c.text, fontFamily: font.medium, fontSize: 13, marginTop: 2 },
  restBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  restBtnT: { color: c.text, fontFamily: font.semi, fontSize: 12.5 },
  music: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(20,16,32,0.94)', padding: 8 },
  musicRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  art: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.14)' },
  mTitle: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  mSub: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  mBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  mPlay: { backgroundColor: c.accent },
  choose: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chooseItem: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border },
  chooseT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
  backFocus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginHorizontal: 14, marginBottom: 10, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,184,255,0.35)' },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  segFill: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '100%', borderRadius: 3 },
  segCur: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: '#fff', opacity: 0.6 },
  fMeta: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  fLink: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  fName: { color: c.text, fontFamily: font.display, fontSize: 26, textAlign: 'center', letterSpacing: -0.3 },
  fSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center', marginTop: 2 },
  arrow: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)' },
  pill: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  pillT: { color: c.mute, fontFamily: font.semi, fontSize: 15 },
  fCard: { borderRadius: 20, borderWidth: 1, backgroundColor: 'rgba(12,14,14,0.9)', paddingVertical: 16, paddingHorizontal: 12, gap: 14 },
  fCardT: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  recChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(233,184,114,0.12)' },
  recT: { color: '#E9B872', fontFamily: font.medium, fontSize: 12.5 },
  stepBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  bigNum: { color: c.text, fontFamily: font.num, fontSize: 38, textAlign: 'center', padding: 0, minWidth: 64, fontVariant: ['tabular-nums'] },
  fUnit: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: -2 },
  fLast: { color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center' },
  validate: { height: 58, borderRadius: 18, backgroundColor: '#E9B872', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  validateT: { color: '#1A1205', fontFamily: font.bold, fontSize: 17 },
  doneChip: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(143,217,182,0.1)', borderWidth: 1, borderColor: 'rgba(143,217,182,0.3)' },
  doneChipT: { color: c.text, fontFamily: font.medium, fontSize: 14 },
  restBig: { color: c.text, fontFamily: font.num, fontSize: 62, lineHeight: 70, fontVariant: ['tabular-nums'] },
  rBtn: { flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  rBtnT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(12,14,14,0.9)' },
  nextT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
});
