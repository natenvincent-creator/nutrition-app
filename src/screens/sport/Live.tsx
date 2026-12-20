import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useKeepAwake } from 'expo-keep-awake';
import { SvgXml } from 'react-native-svg';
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
import { useOrb } from '../../orb/OrbContext';
import { play } from '../../orb/sounds';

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
  const { say } = useOrb();
  const [closed, setClosed] = useState<Record<number, boolean>>({});
  const [menu, setMenu] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});
  const [, tick] = useState(0);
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
  const delSet = (i: number, j: number) => Alert.alert('Supprimer cette série ?', undefined, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => patchItem(i, (it) => ({ ...it, sets: it.sets.filter((_, k) => k !== j) })) },
  ]);
  const move = (i: number, d: number) => { const k = i + d; if (k < 0 || k >= l.items.length) return; hTap(); live.set((x) => { const items = [...x.items]; [items[i], items[k]] = [items[k], items[i]]; return { ...x, items, idx: Math.min(x.idx, items.length - 1) }; }); setClosed({}); setMenu(k); };
  const removeEx = (i: number) => Alert.alert(`Retirer ${l.items[i].name} ?`, 'Ses séries ne seront pas enregistrées.', [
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
    Alert.alert('Terminer la séance ?', n ? `${n} série${n > 1 ? 's' : ''} validée${n > 1 ? 's' : ''}. Seules les séries cochées sont enregistrées.` : 'Aucune série cochée pour l\'instant.', [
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
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}><SvgXml xml={GYM_SVG} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></View>
      <LinearGradient pointerEvents="none" colors={[`${l.items[activeIdx] ? groupColor(l.items[activeIdx].exerciseId) : c.accentSoft}22`, 'transparent']} style={[StyleSheet.absoluteFill, { height: 300 }]} />
      <View style={st.top}>
        <IconBtn name="down" onPress={() => navigation.goBack()} label="Réduire la séance" />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={st.topTitle} numberOfLines={1}>{l.title}</Text>
          <Text style={st.topTime}>{fmt(elapsed)}</Text>
        </View>
        <Pressable onPress={() => { hTap(); finish(); }} style={st.finish}><Text style={st.finishT}>Terminer</Text></Pressable>
      </View>
      <View style={st.stats}>
        <Stat v={volume.toLocaleString('fr-FR')} u="kg" label="Volume" />
        <View style={st.sep} />
        <Stat v={`${doneN}/${allSets.length}`} label="Séries" />
        <View style={st.sep} />
        <Stat v={kcal} u="kcal" label="Dépense est." />
      </View>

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

      {/* Zone fixe en bas : repos en cours + musique */}
      <View style={[st.dock, { paddingBottom: Math.max(ins.bottom, 10) + 8 }]}>
        <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(7,6,12,0.92)', '#07060C']} locations={[0, 0.25, 1]} style={StyleSheet.absoluteFill} />
        {l.restEnd ? <Rest left={left} total={l.restTotal} next={nextSet || nextLabel(l)} /> : null}
        <Music />
      </View>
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
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('next'); }} style={st.mBtn}><Icon name="next" size={18} color={c.text} /></Pressable>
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
});
