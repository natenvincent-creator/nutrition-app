import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, Vibration, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgImage } from '../SvgImage';
import { GYM_SVG } from './gymDecor';
import { Icon } from '../icons';
import { c, font } from '../ui';
import { hMed, hSuccess, hTap, hTick } from '../haptics';
import { hush, play } from '../orb/sounds';
import { StageOlos, useStagePerch } from '../orb/StageOlos';
import { better, bestScore, finisher, scoreText } from '../data/finishers';
import { Session } from '../types';
import { Mannequin } from './Mannequin';
import { IconBtn } from './kit';
import { BLOCK_COLOR } from './blockKit';
import { LiveItem, LiveSet, fmt } from './live';
import { Phase, REP_SECS, breathAt, firstPhase, phasesOf, sheetOf } from './guideSteps';

const BREATH_COL = '#C9B8FF';
const LIT = { min: 0.78, max: 1.12 };

/**
 * Guide plein écran : une consigne à la fois, tout s'enchaîne seul. Holmos compte les durées, les côtés, les répétitions,
 * les pauses et la respiration. Chaque étape repose sur une heure de fin : rien ne dérive si l'écran se fige un instant.
 */
export function Guide({ items, start, sessions, route, onSet, onStop, onChrono, onClose }: {
  /** Mouvements du bloc (échauffement, étirements) ou le finisher seul. */
  items: LiveItem[]; start: number; sessions: Session[]; route: string;
  onSet: (item: number, set: number, patch: Partial<LiveSet>) => void;
  /** Finisher arrêté avant la fin : les séries non faites sont retirées. */
  onStop: (item: number) => void;
  onChrono: (item: number, start: boolean) => void;
  onClose: () => void;
}) {
  const ins = useSafeAreaInsets(), { width, height } = useWindowDimensions();
  const [ii, setIi] = useState(start);
  const it = items[Math.min(ii, items.length - 1)];
  const phases = phasesOf(it);
  const [pi, setPi] = useState(() => firstPhase(it, phases));
  const [over, setOver] = useState(false);
  const [sheet, setSheet] = useState(false);
  const ph = phases[Math.min(pi, phases.length - 1)];
  // Temps restant de l'étape : `end` quand ça tourne, `held` en pause.
  const [clock, setClock] = useState<{ end: number; held: number | null }>(() => ({ end: Date.now() + (ph.secs ?? 0) * 1000, held: null }));
  const paused = clock.held != null;
  const [now, setNow] = useState(Date.now());
  const left = ph.secs ? Math.max(0, paused ? clock.held! : (clock.end - now) / 1000) : 0;
  const done = (ph.secs ?? 0) - left;
  const beep = useRef(0);

  const enter = useCallback((p: Phase) => { beep.current = 0; const t = Date.now(); setNow(t); setClock({ end: t + (p.secs ?? 0) * 1000, held: null }); }, []);
  const goItem = (n: number) => {
    const x = items[n], list = phasesOf(x), k = firstPhase(x, list);
    setIi(n); setPi(k); enter(list[k]); setSheet(false);
  };
  const next = () => {
    hush('inhale', 'exhale');
    if (ph.set != null) onSet(ii, ph.set, { done: true });
    if (pi < phases.length - 1) { setPi(pi + 1); enter(phases[pi + 1]); hMed(); return; }
    if (it.fin) { setOver(true); hSuccess(); return; }
    play('set'); hSuccess();
    const n = items.findIndex((x, k) => k > ii && x.sets.some((s) => !s.done));
    if (n < 0) onClose(); else goItem(n);
  };
  const nextRef = useRef(next); nextRef.current = next;

  // Horloge de l'étape : 5 fois par seconde, l'affichage ne change qu'aux secondes.
  useEffect(() => {
    if (over || paused || (!ph.secs && ph.kind !== 'chrono')) return;
    const t = setInterval(() => {
      const n = Date.now(); setNow(n);
      if (!ph.secs) return;
      const s = Math.ceil((clock.end - n) / 1000);
      if (ph.kind !== 'breathe' && ph.kind !== 'ready' && s <= 3 && s > 0 && beep.current !== s) { beep.current = s; play('tap'); hTick(); }
      if (n >= clock.end) { clearInterval(t); nextRef.current(); }
    }, 200);
    return () => clearInterval(t);
  }, [ii, pi, over, paused, clock.end]);

  const toggle = () => {
    hTap(); hush('inhale', 'exhale');
    setClock((k) => (k.held != null ? { end: Date.now() + k.held * 1000, held: null } : { ...k, held: Math.max(0.2, (k.end - Date.now()) / 1000) }));
    setNow(Date.now());
  };
  const close = () => { hush('inhale', 'exhale'); onClose(); };
  const closeRef = useRef(() => {}); closeRef.current = () => (sheet ? setSheet(false) : close());
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => { closeRef.current(); return true; }); return () => b.remove(); }, []);
  useEffect(() => () => hush('inhale', 'exhale'), []);

  const breathing = ph.kind === 'breathe', b = breathAt(done);
  const col = breathing ? BREATH_COL : it.fin ? BLOCK_COLOR.finisher : BLOCK_COLOR[it.block === 'cooldown' ? 'cooldown' : 'warmup'];
  // Le dessin prend ce qui reste : le bas (réglage des reps, barre, bouton, lecteur) et les mots gardent leur place, même sur un petit écran.
  const short = height < 760;
  const footH = (phases.some((x) => x.kind === 'effort') ? 56 : 0) + 19 + 54 + (it.fin ? 30 : 0) + Math.max(ins.bottom, 10) + 106;
  const stage = Math.max(130, Math.min(width - 32, 360, height - (ins.top + 64) - footH - (short ? 160 : 200)));

  // Respiration : Olos grandit en 4 s puis rétrécit en 6 s ; vibration courte pour inspirer, longue pour souffler.
  const grow = useSharedValue(LIT.min);
  useEffect(() => {
    if (!breathing) { grow.value = withTiming(LIT.min, { duration: 300 }); return; }
    if (paused) { cancelAnimation(grow); return; }
    grow.value = withTiming(b.inhale ? LIT.max : LIT.min, { duration: b.left * 1000, easing: Easing.inOut(Easing.sin) });
    Vibration.vibrate(b.inhale ? 60 : 240);
    if (b.left > 3) play(b.inhale ? 'inhale' : 'exhale');
  }, [breathing, b.inhale, paused]);
  const growSt = useAnimatedStyle(() => ({ transform: [{ scale: grow.value }] }));
  const perch = useStagePerch(route);
  const topY = 56;
  useEffect(() => { perch.spot(width / 2, breathing ? topY + stage / 2 : 0); }, [breathing, width, stage]);

  const title = it.fin ? finisher(it.fin.id).name : it.block === 'cooldown' ? (it.exerciseId === 'drill-s-breath' ? 'Respiration' : 'Étirement') : 'Échauffement';
  const count = `${ii + 1} sur ${items.length}`;
  const reps = ph.kind === 'count' ? Math.min(ph.reps!, Math.floor(done / REP_SECS) + 1) : 0;
  const set = ph.set != null ? it.sets[ph.set] : undefined;
  const elapsed = it.fin?.startedAt ? (now - it.fin.startedAt) / 1000 : 0;
  const best = it.fin ? bestScore(sessions, it.fin.id, it.exerciseId) : null;

  if (over && it.fin) return <FinDone it={it} best={best} onClose={close} />;

  const big = breathing ? String(b.count) : ph.kind === 'count' ? String(reps) : ph.kind === 'chrono' ? fmt(elapsed) : ph.kind === 'effort' ? String(set?.reps ?? ph.reps) : ph.secs ? fmt(Math.ceil(left)) : '';
  const under = breathing ? `encore ${fmt(Math.ceil(left))}` : ph.kind === 'count' ? `sur ${ph.reps}` : ph.kind === 'effort' ? `reps${set?.kg ? ` · ${String(set.kg).replace('.', ',')} kg` : ''}` : '';
  const headline = breathing ? (b.inhale ? 'Inspire' : 'Souffle') : ph.title;
  const ring = ph.secs ? (breathing ? (b.inhale ? 1 - b.left / 4 : b.left / 6) : left / ph.secs) : ph.kind === 'chrono' ? 1 : 0;

  return (
    <View style={[StyleSheet.absoluteFill, g.root, { paddingTop: ins.top + 6 }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.28 }]}><SvgImage xml={GYM_SVG} slice /></View>
      <Glow col={col} />
      <View style={g.top}>
        <IconBtn name="close" onPress={close} label="Fermer le guide" />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={g.topT} numberOfLines={1}>{items.length > 1 ? `${title} ${count}` : title}</Text>
          <Text style={g.topS} numberOfLines={1}>{it.name}</Text>
        </View>
        <IconBtn name="list" onPress={() => setSheet(true)} label="Voir toutes les étapes" />
      </View>

      <View style={{ height: stage, marginTop: 14, alignItems: 'center', justifyContent: 'center' }}>
        <Ring size={stage} p={ring} col={col} />
        {/* Le mannequin reste monté pendant la respiration : pas de dessin recréé d'une étape à l'autre. */}
        <View style={{ opacity: breathing ? 0 : 1, transform: [{ scaleX: ph.mirror ? -1 : 1 }] }}>
          <Mannequin key={ii} id={it.fin ? it.exerciseId : undefined} pose={it.drill?.pose} size={stage * 0.74} animate={!breathing} paused={paused || breathing || ph.kind === 'ready' || ph.kind === 'rest'} speed={ph.kind === 'hold' && it.block === 'cooldown' ? 0.45 : 1} />
        </View>
        {breathing && <Animated.View style={[{ position: 'absolute' }, growSt]}><StageOlos route={route} size={stage * 0.62} touch={false} rest={<View style={{ width: stage * 0.4, height: stage * 0.4, borderRadius: stage * 0.2, backgroundColor: `${BREATH_COL}55` }} />} /></Animated.View>}
      </View>

      <View style={g.words}>
        {!!big && <Text style={[g.big, short && g.bigS, { color: ph.secs && !breathing && ph.kind !== 'ready' && left <= 3 ? c.text : col }]} accessibilityLiveRegion="none">{big}</Text>}
        {!!under && <Text style={g.under}>{under}</Text>}
        <Text style={[g.head, short && g.headS]} accessibilityLiveRegion="polite">{headline}</Text>
        <Text style={[g.text, short && g.textS]}>{ph.text}</Text>
        {it.fin && best != null && ph.kind !== 'rest' && <Text style={[g.rec, { color: col }]}>Record à battre : {scoreText(finisher(it.fin.id).score, best)}</Text>}
      </View>

      <View style={[g.foot, { paddingBottom: Math.max(ins.bottom, 10) + 106 }]}>
        {ph.kind === 'effort' && set && (
          <View style={g.adj}>
            <IconBtn name="minus" onPress={() => onSet(ii, ph.set!, { reps: Math.max(0, set.reps - 1) })} label="Une répétition de moins" />
            <Text style={g.adjT}>Reps vraiment faites</Text>
            <IconBtn name="plus" onPress={() => onSet(ii, ph.set!, { reps: set.reps + 1 })} label="Une répétition de plus" />
          </View>)}
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 14 }}>
          {phases.map((x, k) => <View key={k} style={[g.seg, { flex: x.kind === 'ready' || x.kind === 'rest' ? 0.4 : 1, backgroundColor: k < pi ? col : k === pi ? `${col}99` : 'rgba(255,255,255,0.12)' }]} />)}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {ph.secs ? (<>
            <Pressable onPress={toggle} style={[g.btn, g.ghost]}><Icon name={paused ? 'play' : 'pause'} size={18} color={c.text} /><Text style={g.btnT}>{paused ? 'Reprendre' : 'Pause'}</Text></Pressable>
            <Pressable onPress={() => { hTap(); next(); }} style={[g.btn, { backgroundColor: col }]}><Text style={[g.btnT, { color: c.ink }]}>{ph.kind === 'ready' ? 'Je suis prêt' : 'Suivant'}</Text></Pressable>
          </>) : (
            <Pressable style={[g.btn, { backgroundColor: col }]} onPress={() => {
              hTap();
              if (ph.kind === 'chrono') { onChrono(ii, false); setOver(true); hSuccess(); return; }
              if (phases[pi + 1]?.kind === 'chrono') onChrono(ii, true);
              next();
            }}><Text style={[g.btnT, { color: c.ink }]}>{ph.kind === 'ready' ? 'C’est parti' : ph.kind === 'chrono' ? 'Terminé · 100 reps' : 'Série faite'}</Text></Pressable>)}
        </View>
        {it.fin && ph.kind !== 'chrono' && it.sets.some((s) => s.done) && <Pressable hitSlop={8} onPress={() => { hTap(); onStop(ii); setOver(true); }} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={g.stop}>Je n’y arrive plus, terminer ici</Text></Pressable>}
      </View>

      {sheet && <Sheet it={it} phases={phases} pi={pi} col={col} bottom={ins.bottom} onClose={() => setSheet(false)} />}
    </View>);
}

const Glow = React.memo(function Glow({ col }: { col: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs><RadialGradient id="gd" cx="50%" cy="32%" rx="75%" ry="42%"><Stop offset="0" stopColor={col} stopOpacity={0.3} /><Stop offset="1" stopColor={col} stopOpacity={0} /></RadialGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#gd)" />
      </Svg>
    </View>);
});

function Ring({ size, p, col }: { size: number; p: number; col: string }) {
  const r = size / 2 - 8, C = 2 * Math.PI * r, q = Math.max(0, Math.min(1, p));
  return (
    <Svg width={size} height={size} style={{ position: 'absolute' }}>
      <Circle cx={size / 2} cy={size / 2} r={r} fill="rgba(10,9,16,0.55)" stroke="rgba(255,255,255,0.09)" strokeWidth={8} />
      {q > 0 && <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - q)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
    </Svg>);
}

/** La fiche complète : toutes les étapes (celle en cours est allumée), ce qu'il faut sentir, éviter, et pourquoi. */
function Sheet({ it, phases, pi, col, bottom, onClose }: { it: LiveItem; phases: Phase[]; pi: number; col: string; bottom: number; onClose: () => void }) {
  const x = sheetOf(it);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable accessibilityLabel="Fermer la fiche" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,3,8,0.6)' }]} />
      <View style={g.sheet}>
        <View style={g.grab} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={[g.sheetT, { flex: 1 }]}>{it.name}</Text><IconBtn name="close" size={36} onPress={onClose} label="Fermer" /></View>
        <ScrollView overScrollMode="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 10, paddingBottom: bottom + 100, gap: 8 }}>
          {phases.map((p, k) => (
            <View key={k} style={[g.step, k === pi && { borderColor: col, backgroundColor: `${col}1A` }]}>
              <View style={[g.num, { borderColor: k <= pi ? col : 'rgba(255,255,255,0.2)' }, k < pi && { backgroundColor: col }]}>{k < pi ? <Icon name="check" size={13} color={c.ink} stroke={2.6} /> : <Text style={[g.numT, k === pi && { color: col }]}>{k + 1}</Text>}</View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}><Text style={[g.stepT, { flex: 1 }]}>{p.title}</Text><Text style={g.stepD}>{p.kind === 'count' || p.kind === 'effort' ? `${p.reps} reps` : p.secs ? (p.secs >= 60 ? fmt(p.secs) : `${Math.round(p.secs)} s`) : ''}</Text></View>
                <Text style={g.stepS}>{p.text}</Text>
              </View>
            </View>))}
          {([['Tu dois le sentir', x.feel, '#8FD9B6'], ['À éviter', x.avoid, '#F08A6C'], ['Pourquoi', x.why, '#C9B8FF']] as const).map(([t, v, k]) => (v ? (
            <View key={t} style={g.info}><Text style={[g.infoT, { color: k }]}>{t}</Text><Text style={g.infoS}>{v}</Text></View>) : null))}
        </ScrollView>
      </View>
    </View>);
}

/** Score du finisher, comparé au record. */
function FinDone({ it, best, onClose }: { it: LiveItem; best: number | null; onClose: () => void }) {
  const ins = useSafeAreaInsets(), f = finisher(it.fin!.id);
  const d = it.sets.filter((t) => t.done);
  const score = f.score === 'time' ? it.fin!.score ?? 0 : f.score === 'rounds' ? d.length : d.reduce((a, t) => a + t.reps, 0);
  const rec = score > 0 && best != null && better(f.score, score, best);
  useEffect(() => { play(rec ? 'pr' : 'set'); }, []);
  return (
    <View style={[StyleSheet.absoluteFill, g.root, { justifyContent: 'center', paddingHorizontal: 24, paddingBottom: ins.bottom + 90 }]}>
      <Glow col={rec ? '#8FD9B6' : BLOCK_COLOR.finisher} />
      <Text style={[g.topS, { textAlign: 'center' }]}>{f.name} · {it.name}</Text>
      <Text style={[g.big, { textAlign: 'center', color: rec ? '#8FD9B6' : BLOCK_COLOR.finisher, marginTop: 8 }]} numberOfLines={1} adjustsFontSizeToFit>{scoreText(f.score, score)}</Text>
      <Text style={[g.head, { textAlign: 'center' }]}>{rec ? 'Record battu' : 'Finisher terminé'}</Text>
      <Text style={g.text}>{best == null ? 'Ce score sera ta référence la prochaine fois.' : rec ? `Ton ancien record : ${scoreText(f.score, best)}.` : `Ton record reste ${scoreText(f.score, best)}.`}</Text>
      <Pressable onPress={() => { hTap(); onClose(); }} style={[g.btn, { flexGrow: 0, flexShrink: 0, flexBasis: 54, marginTop: 28, backgroundColor: c.light }]}><Text style={[g.btnT, { color: c.ink }]}>Continuer la séance</Text></Pressable>
    </View>);
}

const g = StyleSheet.create({
  root: { backgroundColor: '#0A0910' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  topT: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  topS: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 1 },
  words: { flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 10 },
  big: { fontFamily: font.num, fontSize: 60, lineHeight: 66, fontVariant: ['tabular-nums'] },
  bigS: { fontSize: 44, lineHeight: 48 },
  headS: { fontSize: 22, lineHeight: 27, marginTop: 2 },
  textS: { fontSize: 14.5, lineHeight: 20, marginTop: 3 },
  under: { color: c.mute, fontFamily: font.medium, fontSize: 14, marginTop: -2 },
  head: { color: c.text, fontFamily: font.display, fontSize: 25, lineHeight: 31, textAlign: 'center', marginTop: 6 },
  text: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 6 },
  rec: { fontFamily: font.semi, fontSize: 13.5, marginTop: 8 },
  adj: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 12 },
  adjT: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  foot: { paddingHorizontal: 16 },
  seg: { height: 5, borderRadius: 3 },
  btn: { flex: 1, height: 54, borderRadius: 17, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  ghost: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  btnT: { color: c.text, fontFamily: font.bold, fontSize: 15.5 },
  stop: { color: c.mute, fontFamily: font.semi, fontSize: 13.5 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '82%', paddingHorizontal: 16, paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: c.border, backgroundColor: '#0E0C14' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 10 },
  sheetT: { color: c.text, fontFamily: font.display, fontSize: 22 },
  step: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)' },
  num: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  numT: { color: c.mute, fontFamily: font.semi, fontSize: 12 },
  stepT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  stepD: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  stepS: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, marginTop: 2 },
  info: { padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.04)' },
  infoT: { fontFamily: font.semi, fontSize: 13.5 },
  infoS: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 3 },
});
