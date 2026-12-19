import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { BigBtn, IconBtn, Stepper, Thumb, adjustRest, groupColor, startRest, stopRest } from '../../sport/kit';
import { Live as LiveT, LiveItem, fmt, live, makeItem, useLive } from '../../sport/live';
import { pickBus } from '../../sport/pick';
import { MUSIC_APPS, MusicId, appName, musicCommand, openMusicAccess, openMusicApp, useNowPlaying } from '../../services/music';
import { useOrb } from '../../orb/OrbContext';
import { play } from '../../orb/sounds';

const KeepAwake = () => { try { useKeepAwake(); } catch {} return null; };

/** Séance en direct : une vraie page plein écran. Séries à cocher, minuteur de repos avec alarme, musique à portée de pouce. */
export default function Live({ navigation }: any) {
  const l = useLive();
  const ins = useSafeAreaInsets();
  const { sessions, addSession, profile } = useStore();
  const { say } = useOrb();
  const [tips, setTips] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { play('start'); }, []);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!l && navigation.isFocused()) navigation.goBack(); }, [!l]);
  if (!l) return null;

  const item: LiveItem | undefined = l.items[l.idx];
  const cur = item ? item.sets.findIndex((x) => !x.done) : -1;
  const allDone = l.items.length > 0 && l.items.every((it) => it.sets.every((x) => x.done));
  const elapsed = (Date.now() - l.startedAt) / 1000;
  const col = item ? groupColor(item.exerciseId) : c.accentSoft;
  const left = l.restEnd ? Math.max(0, (l.restEnd - Date.now()) / 1000) : 0;

  const setItem = (patch: (it: LiveItem) => LiveItem) => live.set((x) => ({ ...x, items: x.items.map((it, i) => (i === x.idx ? patch(it) : it)) }));
  const editCur = (k: 'kg' | 'reps', v: number) => setItem((it) => ({ ...it, sets: it.sets.map((t, i) => (i === cur ? { ...t, [k]: v } : i > cur && !t.done && k === 'kg' ? { ...t, kg: v } : t)) }));
  const goto = (i: number) => { hTap(); setTips(false); live.set((x) => ({ ...x, idx: Math.max(0, Math.min(x.items.length - 1, i)) })); };

  const validate = (i = cur) => {
    if (!item || i < 0) return;
    const set = item.sets[i];
    const prevBest = Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === item.exerciseId).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
    setItem((it) => ({ ...it, sets: it.sets.map((t, j) => (j === i ? { ...t, done: true } : t)) }));
    hSuccess(); play('set');
    if (prevBest > 0 && e1rm(set.kg, set.reps) > prevBest) { say(`Record sur ${item.name} : ${set.kg} kg × ${set.reps}.`, 'tap'); play('pr'); }
    const lastOfEx = item.sets.filter((t, j) => !t.done && j !== i).length === 0;
    const lastOfAll = lastOfEx && l.items.every((it, k) => k === l.idx || it.sets.every((t) => t.done));
    if (!lastOfAll) startRest(item.restSec, item.exerciseId);
    if (lastOfEx && !lastOfAll) {
      const nxt = l.items.findIndex((it, k) => k !== l.idx && it.sets.some((t) => !t.done));
      if (nxt >= 0) setTimeout(() => live.set((x) => ({ ...x, idx: nxt })), 500);
    }
  };
  const undo = (i: number) => setItem((it) => ({ ...it, sets: it.sets.map((t, j) => (j === i ? { ...t, done: false } : t)) }));
  const addSet = () => setItem((it) => { const lst = it.sets[it.sets.length - 1]; return { ...it, sets: [...it.sets, { kg: lst?.kg ?? 0, reps: lst?.reps ?? it.reps, done: false }] }; });
  const addExercises = () => {
    pickBus.onPick = (ids) => live.set((x) => {
      const items = [...x.items, ...ids.map((id) => makeItem({ exerciseId: id, name: liftName(id), sets: 3, reps: 10, restSec: info(id).rest }, sessions))];
      return { ...x, items, idx: x.items.length && x.items[x.idx]?.sets.some((t) => !t.done) ? x.idx : x.items.length };
    });
    navigation.navigate('SportBiblio', { pick: true });
  };

  const save = (x: LiveT) => {
    stopRest();
    const exercises = x.items.map((it) => ({ exerciseId: it.exerciseId, name: it.name, sets: it.sets.filter((t) => t.done).map((t) => ({ reps: t.reps, weightKg: t.kg })) })).filter((e) => e.sets.length);
    const minutes = Math.max(1, Math.round((Date.now() - x.startedAt) / 60000));
    const records = exercises.filter((e) => {
      const prev = Math.max(0, ...sessions.flatMap((s) => s.exercises.filter((y) => y.exerciseId === e.exerciseId).flatMap((y) => y.sets.map((t) => e1rm(t.weightKg, t.reps)))));
      return prev > 0 && Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))) > prev;
    }).map((e) => e.name);
    const kcal = workoutKcal(5, profile.weightKg, minutes);
    if (exercises.length) addSession({ date: today(), title: x.title, minutes, kcal, exercises });
    setTimeout(() => live.set(null), 300);
    navigation.replace('SportBilan', { title: x.title, minutes, kcal, exercises, records, programId: x.programId, saved: exercises.length > 0 });
  };
  const finish = () => {
    const doneSets = l.items.reduce((t, it) => t + it.sets.filter((x) => x.done).length, 0);
    if (allDone) return save(l);
    Alert.alert('Terminer la séance ?', doneSets ? `${doneSets} série${doneSets > 1 ? 's' : ''} faite${doneSets > 1 ? 's' : ''}. Seules les séries cochées sont enregistrées.` : 'Aucune série cochée pour l\'instant.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Abandonner', style: 'destructive', onPress: () => { stopRest(); live.set(null); } },
      ...(doneSets ? [{ text: 'Terminer et enregistrer', onPress: () => save(l) }] : []),
    ]);
  };

  return (
    <View style={{ flex: 1, paddingTop: ins.top + 6 }}>
      <KeepAwake />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}><SvgXml xml={GYM_SVG} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></View>
      <LinearGradient pointerEvents="none" colors={[`${col}22`, 'transparent']} style={[StyleSheet.absoluteFill, { height: 340 }]} />
      {/* En-tête : réduire (la séance continue), titre + chrono, terminer */}
      <View style={st.top}>
        <IconBtn name="down" onPress={() => navigation.goBack()} label="Réduire la séance" />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={st.topTitle} numberOfLines={1}>{l.title}</Text>
          <Text style={st.topTime}>{fmt(elapsed)}</Text>
        </View>
        <Pressable onPress={() => { hTap(); finish(); }} style={st.finish}><Text style={st.finishT}>Terminer</Text></Pressable>
      </View>
      <View style={st.progress}>
        {l.items.map((it, i) => {
          const d = it.sets.filter((x) => x.done).length / it.sets.length;
          return <Pressable key={i} onPress={() => goto(i)} style={[st.seg, i === l.idx && { backgroundColor: 'rgba(255,255,255,0.22)' }]}><View style={[st.segFill, { width: `${d * 100}%`, backgroundColor: groupColor(it.exerciseId) }]} /></Pressable>;
        })}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 190 }} showsVerticalScrollIndicator={false}>
        {item ? (<>
          <View style={st.exHead}>
            <Pressable onPress={() => navigation.navigate('SportExercice', { id: item.exerciseId })}><Thumb id={item.exerciseId} size={92} /></Pressable>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[st.exNum, { color: col }]}>EXERCICE {l.idx + 1} / {l.items.length}</Text>
              <Text style={st.exName}>{item.name}</Text>
              <Text style={st.exSub}>{item.sets.length} × {item.reps} · repos {fmt(item.restSec)}</Text>
            </View>
          </View>
          <View style={st.exBar}>
            <IconBtn name="back" size={38} onPress={() => goto(l.idx - 1)} label="Exercice précédent" />
            <Pressable onPress={() => { hTap(); setTips((v) => !v); }} style={[st.tipBtn, tips && { backgroundColor: 'rgba(233,184,114,0.18)', borderColor: c.amber }]}>
              <Icon name="bulb" size={17} color={c.amber} /><Text style={st.tipBtnT}>Astuces</Text>
            </Pressable>
            <IconBtn name="chevron" size={38} onPress={() => goto(l.idx + 1)} label="Exercice suivant" />
          </View>
          {tips && (
            <View style={st.tips}>
              {info(item.exerciseId).tips.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: i ? 8 : 0 }}><Text style={st.tipDot}>{i + 1}</Text><Text style={st.tipT}>{t}</Text></View>)}
            </View>)}

          {/* Tableau des séries */}
          <View style={st.table}>
            <View style={st.thRow}>{['SÉRIE', 'PRÉCÉDENT', 'KG', 'REPS', ''].map((h, i) => <Text key={i} style={[st.th, i === 1 && { flex: 1.5 }, i === 4 && { flex: 0.8 }]}>{h}</Text>)}</View>
            {item.sets.map((t, i) => {
              const now = i === cur;
              return (
                <View key={i} style={[st.tr, now && { backgroundColor: `${col}1F`, borderColor: `${col}66` }, t.done && { opacity: 0.75 }]}>
                  <Text style={[st.td, { color: now ? col : c.mute }]}>{i + 1}</Text>
                  <Text style={[st.td, { flex: 1.5, color: c.mute, fontFamily: font.regular }]}>{t.prevKg != null ? `${t.prevKg} × ${t.prevReps}` : '—'}</Text>
                  <Text style={st.td}>{t.kg}</Text>
                  <Text style={st.td}>{t.reps}</Text>
                  <Pressable hitSlop={8} onPress={() => (t.done ? undo(i) : validate(i))} style={{ flex: 0.8, alignItems: 'center' }}>
                    <View style={[st.check, t.done && { backgroundColor: c.mint, borderColor: c.mint }]}>{t.done && <Icon name="check" size={15} color="#05130D" stroke={2.6} />}</View>
                  </Pressable>
                </View>);
            })}
            <Pressable onPress={() => { hTap(); addSet(); }} style={{ alignSelf: 'center', paddingVertical: 10 }}><Text style={st.link}>+ Ajouter une série</Text></Pressable>
          </View>

          {cur >= 0 && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Stepper big label="Charge (kg)" value={item.sets[cur].kg} step={2.5} max={500} onChange={(v) => editCur('kg', v)} />
              <Stepper big label="Reps" value={item.sets[cur].reps} min={1} max={100} onChange={(v) => editCur('reps', v)} />
            </View>)}
        </>) : (
          <View style={{ alignItems: 'center', paddingTop: 40 }}>
            <Thumb pose="bench" size={120} />
            <Text style={[st.exName, { textAlign: 'center', marginTop: 16 }]}>Séance libre</Text>
            <Text style={[st.exSub, { textAlign: 'center' }]}>Ajoute ton premier exercice, je gère le reste.</Text>
          </View>)}
        <Pressable onPress={() => { hTap(); addExercises(); }} style={st.addEx}><Icon name="plus" size={18} color={c.accentSoft} /><Text style={st.link}>Ajouter un exercice</Text></Pressable>
      </ScrollView>

      {/* Zone d'action fixe : repos en cours, sinon valider la série */}
      <View style={[st.dock, { paddingBottom: Math.max(ins.bottom, 10) + 8 }]}>
        <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(7,6,12,0.92)', '#07060C']} locations={[0, 0.25, 1]} style={StyleSheet.absoluteFill} />
        {l.restEnd ? <Rest left={left} total={l.restTotal} next={item && cur >= 0 ? `Série ${cur + 1} · ${item.sets[cur].kg} kg × ${item.sets[cur].reps}` : nextLabel(l)} /> :
          allDone ? <BigBtn icon="check" title="Terminer la séance" color={c.mint} onPress={finish} /> :
          item && cur >= 0 ? <BigBtn icon="check" title={`Valider la série ${cur + 1}`} onPress={() => validate()} /> : null}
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
        <Text style={st.restLabel}>REPOS</Text>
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
  progress: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, marginTop: 14, marginBottom: 14 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  segFill: { height: 5, borderRadius: 3 },
  exHead: { flexDirection: 'row', alignItems: 'center' },
  exNum: { fontFamily: font.semi, fontSize: 11, letterSpacing: 1.4 },
  exName: { color: c.text, fontFamily: font.bold, fontSize: 24, letterSpacing: -0.5, marginTop: 2 },
  exSub: { color: c.mute, fontFamily: font.regular, fontSize: 13.5, marginTop: 2 },
  exBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  tipBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(233,184,114,0.4)' },
  tipBtnT: { color: c.amber, fontFamily: font.semi, fontSize: 13.5 },
  tips: { marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(233,184,114,0.25)', backgroundColor: 'rgba(233,184,114,0.06)' },
  tipDot: { color: c.amber, fontFamily: font.bold, fontSize: 12, width: 14 },
  tipT: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  table: { marginTop: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)', padding: 8 },
  thRow: { flexDirection: 'row', paddingHorizontal: 6, paddingBottom: 6 },
  th: { flex: 1, color: c.mute, fontFamily: font.semi, fontSize: 10, letterSpacing: 1, textAlign: 'center' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1, borderColor: 'transparent', marginBottom: 2 },
  td: { flex: 1, color: c.text, fontFamily: font.semi, fontSize: 15, textAlign: 'center', fontVariant: ['tabular-nums'] },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  link: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14 },
  addEx: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 16, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.45)' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 26, paddingLeft: 96, paddingRight: 16, gap: 10 },
  rest: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: 'rgba(30,22,54,0.92)' },
  restTime: { color: c.text, fontFamily: font.bold, fontSize: 17, fontVariant: ['tabular-nums'] },
  restLabel: { color: c.accentSoft, fontFamily: font.semi, fontSize: 11, letterSpacing: 1.6 },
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
