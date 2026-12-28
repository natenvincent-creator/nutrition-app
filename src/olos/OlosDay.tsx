import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView as HScroll, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView, useKeyboardOpen } from '../keyboard';
import { uid, useStore } from '../store';
import { useNow } from '../home/useHome';
import { useRecovery } from '../sport/recoveryKit';
import { buildContext } from '../lib/context';
import { sum, today } from '../lib/nutrition';
import { foodWaterOn, waterOn } from '../lib/progress';
import { Act, DayInput, Proposal, Row, currentRows, planFor, propose, quickAsks } from '../lib/dayEdits';
import { askOrAct } from '../services/olosActs';
import { ChatMsg } from '../services/olos';
import { dictationAvailable, startDictation, stopDictation } from '../services/voice';
import { hSuccess, hTap } from '../haptics';
import { leavePerch, setPerch } from '../orb/perch';
import { StageOlos } from '../orb/StageOlos';
import { Icon } from '../icons';
import { Card, Input, T, c, font, s } from '../ui';
import { Button, Dots, ErrorState, humanError, surface } from '../kit';
import { Round } from './Round';

const BIG = 96, SMALL = 34, HEAD_H = 52, CY_BIG = 118;
const IDEAS = ['Pourquoi je ne prends pas de poids ?', 'Que manger ce soir pour mes protéines ?'];
/** Tant qu'il y a moins d'une semaine de repas, des questions d'accueil plutôt que d'analyse. */
const IDEAS_NEW = ['Par où commencer ?', 'Combien dois-je manger ?'];
const HINTS: Record<string, string> = { 'Par où commencer ?': 'Je t\'explique en deux minutes', 'Combien dois-je manger ?': 'Calories et protéines, simplement', 'Pourquoi je ne prends pas de poids ?': 'Je regarde tes 14 derniers jours', 'Que manger ce soir pour mes protéines ?': 'Selon ce qu\'il te reste' };

/** Un mot de ta phrase qui s'envole vers Olos (transformations seules, rien ne se redessine). */
function Spark({ text, x0, y0, x1, y1, i, side, done }: { text: string; x0: number; y0: number; x1: number; y1: number; i: number; side: number; done: () => void }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(i * 55, withTiming(1, { duration: 650, easing: Easing.bezier(0.5, 0, 0.3, 1) }, (f) => { if (f) runOnJS(done)(); })); }, []);
  const st = useAnimatedStyle(() => {
    const k = p.value, arc = Math.sin(Math.PI * k);
    return { opacity: k < 0.85 ? 1 : (1 - k) / 0.15, transform: [{ translateX: x0 + (x1 - x0) * k + arc * 44 * side }, { translateY: y0 + (y1 - y0) * k - arc * 50 }, { scale: 1 - 0.85 * k }] };
  });
  return <Animated.Text pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, color: '#E3DCF7', fontFamily: font.semi, fontSize: 15, textShadowColor: '#9B7BFF', textShadowRadius: 9 }, st]}>{text}</Animated.Text>;
}

/** Une réponse d'Olos : elle s'écrit mot à mot, les deux derniers mots sont encore allumés. */
const Msg = React.memo(function Msg({ m, live, stopRef, onEnd }: { m: ChatMsg; live: boolean; stopRef: React.MutableRefObject<boolean>; onEnd: (partial?: string) => void }) {
  const words = useMemo(() => m.text.split(' '), [m.text]);
  const [n, setN] = useState(live ? 0 : words.length);
  useEffect(() => {
    if (!live) return;
    let k = 0;
    const t = setInterval(() => {
      if (stopRef.current) { clearInterval(t); onEnd(words.slice(0, Math.max(1, k)).join(' ') + '…'); return; }
      k += 1; setN(k);
      if (k >= words.length) { clearInterval(t); onEnd(); }
    }, 42);
    return () => clearInterval(t);
  }, [live]);
  if (m.role === 'user') return <View style={st_.user}><Text style={{ color: c.text, fontFamily: font.regular, fontSize: 15, lineHeight: 21 }}>{m.text}</Text></View>;
  const glow = live && n < words.length ? 2 : 0;
  return (
    <View style={st_.olos}>
      <Text style={st_.olosTxt}>{words.slice(0, Math.max(0, n - glow)).join(' ')}{glow > 0 && n > 0 ? ' ' : ''}{glow ? <Text style={{ color: '#D9CCFF', textShadowColor: '#9B7BFF', textShadowRadius: 10 }}>{words.slice(Math.max(0, n - glow), n).join(' ')}</Text> : null}</Text>
    </View>);
});

/**
 * Olos : une vraie conversation. Tu demandes, il répond mot à mot ; si c'est un changement, les lignes touchées de ta journée
 * s'allument dans le fil, tu valides ou tu annules. Une question reste une question. Ta journée complète : la pastille en haut.
 */
export default function OlosDay({ navigation }: any) {
  const st = useStore(), now = useNow(), rec = useRecovery(), ins = useSafeAreaInsets(), typing = useKeyboardOpen(), { width: W } = useWindowDimensions();
  const { meals, setMeals, water, setWater, weighIns, setWeighIns, profile, setProfile, settings, setSettings, slots, programs, sessions, workouts } = st;
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [rec_, setRec] = useState(false), [fail, setFail] = useState<any>(null);
  const [prop, setProp] = useState<Proposal | null>(null), [ready, setReady] = useState(false), [done, setDone] = useState<{ back: () => void } | null>(null);
  const [live, setLive] = useState(-1), [sheet, setSheet] = useState(false), [sparks, setSparks] = useState<{ id: number; text: string; x0: number; y0: number; i: number }[]>([]);
  const scroll = useRef<any>(null), alive = useRef(true), root = useRef<any>(null), stopRef = useRef(false), rootH = useRef(700), sid = useRef(0);
  useEffect(() => () => { alive.current = false; }, []);

  const day: DayInput = useMemo(() => {
    const last = weighIns.reduce((a, w) => (!a || w.date > a.date ? w : a), null as (typeof weighIns)[number] | null);
    return { now, profile, meals, workouts, slots, programs, sessions, settings, rec, waterMl: waterOn(water) + foodWaterOn(meals), lastKg: last?.weightKg };
  }, [now, profile, meals, workouts, slots, programs, sessions, settings, rec, water, weighIns]);
  const rows = useMemo(() => (prop && !done ? prop.rows : currentRows(day)), [prop, done, day]);
  const quick = useMemo(() => quickAsks(day), [day]);
  const adapted = settings.dayEdits?.date === today();
  const pill = useMemo(() => { const { todays, target } = planFor(day); return `${Math.round(sum(todays).kcal).toLocaleString('fr-FR')} / ${target.kcal.toLocaleString('fr-FR')} kcal`; }, [day]);
  const started = msgs.length > 0;

  // Olos : un seul dessin, qui glisse du centre de la page vers le titre (transformations seules)
  const k = useSharedValue(started ? 1 : 0), bump = useSharedValue(0);
  useEffect(() => { k.value = withSpring(started ? 1 : 0, { damping: 13, stiffness: 150, mass: 0.8 }); }, [started]);
  const cx1 = 16 + SMALL / 2, cy1 = HEAD_H / 2, cx0 = W / 2;
  const olosSt = useAnimatedStyle(() => {
    const sc = (1 + (SMALL / BIG - 1) * k.value) * (1 + 0.28 * bump.value);
    return { transform: [{ translateX: cx0 - BIG / 2 + (cx1 - cx0) * k.value }, { translateY: CY_BIG - BIG / 2 + (cy1 - CY_BIG) * k.value }, { scale: sc }] };
  });
  const pulse = () => { bump.value = withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 520 })); };
  const perch = useCallback(() => root.current?.measureInWindow((x: number, y: number) => { if (alive.current) setPerch({ cx: x + (started ? cx1 : cx0), cy: y + (started ? cy1 : CY_BIG), route: 'Olos' }); }), [started, cx0, cx1, cy1]);
  useFocusEffect(useCallback(() => { const t = setTimeout(perch, 60); return () => { clearTimeout(t); leavePerch('Olos'); }; }, [perch]));

  const follow = () => setTimeout(() => scroll.current?.scrollToEnd?.({ animated: true }), 60);
  /** Les mots de ta phrase partent du champ vers Olos. */
  const fly = (t: string) => {
    const ws = t.split(' ').slice(0, 7), base = sid.current;
    sid.current += ws.length;
    setSparks(ws.map((text, i) => ({ id: base + i, text, x0: 40 + i * 26, y0: rootH.current - 70, i })));
    setTimeout(pulse, 650);
  };
  const reply = (next: ChatMsg[], text: string, p: Proposal | null) => { setMsgs([...next, { role: 'olos', text }]); setProp(p); setReady(false); setLive(next.length); follow(); };
  /** Demande toute prête : aucun appel à l'IA, la réponse est immédiate. */
  const local = (label: string, acts: Act[]) => {
    if (busy) return;
    hTap(); stopRef.current = false; setDone(null); setFail(null);
    const next: ChatMsg[] = [...msgs, { role: 'user', text: label }], p = propose(day, acts);
    setMsgs(next); fly(label); reply(next, p.why.join(' '), p);
  };
  const send = async (text = q) => {
    const t = text.trim(); if (!t || busy) return;
    if (rec_) { stopDictation(); setRec(false); }
    hTap(); stopRef.current = false;
    const next: ChatMsg[] = [...msgs, { role: 'user', text: t }];
    setMsgs(next); setQ(''); setProp(null); setDone(null); setFail(null); setBusy(true); fly(t); follow();
    try {
      const r = await askOrAct(next, buildContext(st), day);
      if (!alive.current) return;
      if (r.kind === 'acts') { const p = propose(day, r.acts); reply(next, p.why.join(' '), p); }
      else reply(next, r.text, null);
    } catch (e: any) { if (alive.current) { setFail(e); follow(); } }
    if (alive.current) setBusy(false);
  };
  const retry = () => { const last = msgs[msgs.length - 1]; if (last?.role === 'user') { setMsgs(msgs.slice(0, -1)); setTimeout(() => send(last.text), 0); } };
  const mic = async () => { hTap(); if (rec_) { stopDictation(); setRec(false); return; } if (await startDictation((t) => setQ(t), () => setRec(false))) setRec(true); };
  const onEnd = (i: number) => (partial?: string) => {
    if (!alive.current) return;
    if (partial) setMsgs((p) => p.map((m, j) => (j === i ? { ...m, text: partial } : m)));
    setLive(-1); setReady(true); pulse(); follow();
  };
  const stop = () => { hTap(); stopRef.current = true; };

  const accept = () => {
    if (!prop?.ok || done) return;
    const d = today(), backs: (() => void)[] = [];
    if (prop.edits) { const was = settings.dayEdits; setSettings((p) => ({ ...p, dayEdits: prop.edits })); backs.push(() => setSettings((p) => ({ ...p, dayEdits: was }))); }
    if (prop.add.length) { const add = prop.add.map((m) => ({ ...m, id: uid() })), ids = new Set(add.map((m) => m.id)); setMeals((p) => [...p, ...add]); backs.push(() => setMeals((p) => p.filter((m) => !ids.has(m.id)))); }
    if (prop.water) { const id = uid(); setWater((p) => [...p, { id, date: d, ml: prop.water }]); backs.push(() => setWater((p) => p.filter((x) => x.id !== id))); }
    if (prop.kg != null) { const was = weighIns, p0 = profile; setWeighIns((p) => [...p.filter((x) => x.date !== d), { id: uid(), date: d, weightKg: prop.kg! }]); setProfile({ ...profile, weightKg: prop.kg }); backs.push(() => { setWeighIns(was); setProfile(p0); }); }
    hSuccess(); setDone({ back: () => backs.forEach((f) => f()) }); pulse(); follow();
  };
  const undo = () => { hTap(); done?.back(); setDone(null); setProp(null); };
  const edit = () => { hTap(); const last = [...msgs].reverse().find((m) => m.role === 'user'); setQ(last?.text ?? ''); setProp(null); };
  const original = () => {
    hTap(); const was = settings.dayEdits; setSettings((p) => ({ ...p, dayEdits: undefined })); setSheet(false);
    const text = 'Ta journée a repris son plan d\'origine. Les repas notés restent dans ton Journal.';
    setMsgs((p) => [...p, { role: 'olos', text }]); setProp({ add: [], water: 0, rows: [], extras: [], why: [text], ok: true }); setReady(true); setDone({ back: () => setSettings((p) => ({ ...p, dayEdits: was })) }); follow();
  };

  const err = fail ? humanError(fail) : null;
  const changed = prop ? [...(done ? [] : prop.extras.map((x) => ({ key: x.label, time: '', title: x.label, sub: 'Noté aujourd\'hui', val: x.val, old: x.old, changed: true, done: false } as Row))), ...prop.rows.filter((r) => r.changed)] : [];
  const showCard = !!prop && ready && (changed.length > 0 || !!done);
  const ideas = new Set(meals.map((m) => m.date)).size < 7 ? IDEAS_NEW : IDEAS;
  const asks = [...quick.slice(0, 3).map((x) => ({ label: x.label, on: () => local(x.label, x.acts) })), ...ideas.map((x) => ({ label: x, on: () => send(x) }))];
  const grid = [...quick.slice(0, 2).map((x) => ({ label: x.label, hint: 'Je réorganise ta journée', on: () => local(x.label, x.acts) })), ...ideas.map((x) => ({ label: x, hint: HINTS[x], on: () => send(x) }))].slice(0, 4);

  return (
    <View ref={root} style={{ flex: 1 }} onLayout={(e) => { rootH.current = e.nativeEvent.layout.height; perch(); }}>
      <View style={st_.head}>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Ta journée" onPress={() => { hTap(); setSheet(true); }} style={st_.pill}>
          <Icon name="clock" size={15} color={c.accentSoft} /><Text style={{ color: '#E3DCF7', fontFamily: font.semi, fontSize: 12.5 }}>{pill}</Text>
        </Pressable>
      </View>

      <ScrollView overScrollMode="never" ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: 18, flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!started ? (
          <View style={{ paddingTop: CY_BIG + BIG / 2 - 10, alignItems: 'center' }}>
            <Text style={{ color: c.text, fontFamily: font.display, fontSize: 24, textAlign: 'center' }}>Que veux-tu faire ?</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 14, marginTop: 4 }}>Dis-moi, je m'occupe de ta journée.</Text>
            <View style={st_.grid}>{grid.map((g) => (
              <Pressable key={g.label} accessibilityRole="button" onPress={() => { hTap(); g.on(); }} style={({ pressed }) => [st_.sg, pressed && { backgroundColor: 'rgba(155,123,255,0.16)' }]}>
                <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14 }}>{g.label}</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}>{g.hint}</Text>
              </Pressable>))}</View>
          </View>
        ) : (
          <View style={{ gap: 8, paddingTop: 4 }}>
            {msgs.map((m, i) => <Msg key={i} m={m} live={live === i} stopRef={stopRef} onEnd={onEnd(i)} />)}
            {busy && !fail ? <View style={{ paddingVertical: 6 }}><Dots /></View> : null}
            {showCard ? (
              <View style={st_.card}>
                {changed.map((r, i) => <Line key={r.key} r={r} i={i} />)}
                {done ? (
                  <View style={st_.ok}><Icon name="check" size={19} color={c.ok} /><Text style={{ flex: 1, color: '#BFF0D8', fontFamily: font.semi, fontSize: 14.5 }}>C'est fait</Text>
                    <Pressable accessibilityRole="button" onPress={undo} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 12 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>Annuler</Text></Pressable></View>
                ) : prop!.ok ? (
                  <View style={{ flexDirection: 'row', gap: 9, padding: 4 }}>
                    <View style={{ flex: 1.6 }}><Button title="Valider" onPress={accept} /></View>
                    <View style={{ flex: 1 }}><Button title="Modifier" variant="secondary" onPress={edit} /></View>
                  </View>) : null}
              </View>) : null}
            {fail && !busy ? <ErrorState error={fail} actions={err!.kind === 'auth' ? [{ title: 'Se connecter', onPress: () => navigation.navigate('Connexion') }] : err!.kind === 'quota' ? [] : [{ title: 'Réessayer', onPress: retry }]} /> : null}
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 6 }}>Conseils généraux : Olos n'est pas un professionnel de santé. Rien ne bouge sans ton accord.</Text>
          </View>)}
      </ScrollView>

      {/* Olos : un seul dessin, au centre de la page vide, puis dans le titre */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: BIG, height: BIG }, olosSt]}><StageOlos route="Olos" size={BIG} touch={false} /></Animated.View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>{sparks.map((p) => (
        <Spark key={p.id} text={p.text} x0={p.x0} y0={p.y0} x1={cx1 - 8} y1={cy1 - 10} i={p.i} side={p.i % 2 ? -1 : 1} done={() => setSparks((a) => a.filter((x) => x.id !== p.id))} />))}</View>

      <View style={[st_.panel, { paddingBottom: typing ? 10 : Math.max(ins.bottom, 10) + 6 }]}>
        {started && !typing && !busy && live < 0 ? (
          <HScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {asks.map((x) => <Ask key={x.label} label={x.label} onPress={x.on} />)}
          </HScroll>) : null}
        <View style={st_.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Photographier un repas" onPress={() => { hTap(); navigation.navigate('Photo'); }} style={st_.rd}><Icon name="camera" size={21} color="#D5CDEE" stroke={1.8} /></Pressable>
          <View style={{ flex: 1 }}><Input value={q} onChangeText={setQ} placeholder={rec_ ? "Je t'écoute…" : 'Demande à Olos'} returnKeyType="send" onSubmitEditing={() => send()} style={st_.field} /></View>
          {busy || live >= 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Arrêter" onPress={stop} style={[st_.rd, { backgroundColor: c.light }]}><Icon name="stop" size={18} color={c.ink} stroke={1.9} /></Pressable>
            : q.trim() && !rec_ ? <Round icon="up" label="Envoyer" on onPress={() => send()} />
            : dictationAvailable() ? <Round icon={rec_ ? 'check' : 'mic'} label={rec_ ? 'Terminer la dictée' : 'Dicter'} on={rec_} onPress={mic} /> : <Round icon="up" label="Envoyer" off onPress={() => {}} />}
        </View>
      </View>

      <Modal visible={sheet} transparent animationType="slide" onRequestClose={() => setSheet(false)} statusBarTranslucent>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setSheet(false)} accessibilityLabel="Fermer" />
        <View style={[st_.sheet, { paddingBottom: Math.max(ins.bottom, 12) + 8 }]}>
          <View style={st_.grab} />
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 17, marginBottom: 6 }}>Ta journée</Text>
          {currentRows(day).map((r, i) => <Line key={r.key} r={{ ...r, changed: false }} i={i} />)}
          {adapted ? <Pressable accessibilityRole="button" onPress={original} style={st_.back}><Icon name="back" size={16} color={c.accentSoft} /><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 }}>Revenir au plan d'origine</Text></Pressable> : null}
        </View>
      </Modal>
    </View>);
}

const Ask = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [st_.ask, pressed && { backgroundColor: 'rgba(201,184,255,0.14)' }]}><Text style={{ color: '#E3DCF7', fontFamily: font.medium, fontSize: 13.5 }}>{label}</Text></Pressable>);

/** Une ligne de la journée. Quand elle change, un halo violet s'allume dessus, de haut en bas de la liste. */
function Line({ r, i }: { r: Row; i: number }) {
  const v = useSharedValue(0);
  useEffect(() => { v.value = r.changed ? withDelay(i * 55, withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) })) : withTiming(0, { duration: 180 }); }, [r.changed]);
  const halo = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.97 + 0.03 * v.value }] }));
  return (
    <View accessible accessibilityLabel={`${r.time} ${r.title}, ${r.sub}${r.val ? `, ${r.val}` : ''}${r.changed ? `, changé${r.old ? `, avant ${r.old}` : ''}` : ''}`} style={st_.line}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, st_.halo, halo]} />
      {r.time ? <Text style={{ width: 46, color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{r.time}</Text> : null}
      <View style={{ flex: 1, opacity: r.off ? 0.6 : 1 }}>
        <Text style={{ color: r.done ? c.mute : c.text, fontFamily: font.semi, fontSize: 15, textDecorationLine: r.off ? 'line-through' : 'none' }}>{r.title}</Text>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 17, marginTop: 1 }}>{r.sub}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {r.old ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, textDecorationLine: 'line-through' }}>{r.old}</Text> : null}
        <Text style={{ color: r.changed ? '#D9CCFF' : r.done ? c.mint : c.text, fontFamily: font.semi, fontSize: 14 }}>{r.val}</Text>
      </View>
    </View>);
}

const st_ = StyleSheet.create({
  head: { height: HEAD_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 22, width: '100%' },
  sg: { width: '48.5%', minHeight: 82, borderRadius: 18, padding: 12, justifyContent: 'space-between', gap: 8, backgroundColor: 'rgba(21,19,27,0.85)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  user: { alignSelf: 'flex-end', maxWidth: '86%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderBottomRightRadius: 6, backgroundColor: 'rgba(155,123,255,0.22)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.32)' },
  olos: { alignSelf: 'flex-start', maxWidth: '94%' },
  olosTxt: { color: c.text, fontFamily: font.regular, fontSize: 15.5, lineHeight: 23 },
  card: { borderRadius: 18, padding: 6, backgroundColor: 'rgba(21,19,27,0.92)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.32)' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 2 },
  halo: { borderRadius: 14, backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' },
  back: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.1)', marginTop: 4 },
  panel: { paddingHorizontal: 16, paddingTop: 8, gap: 10, backgroundColor: c.bg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rd: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  field: { borderRadius: 26 },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 15, paddingLeft: 14, paddingRight: 4, backgroundColor: 'rgba(143,217,182,0.14)', borderWidth: 1, borderColor: 'rgba(143,217,182,0.45)', margin: 2 },
  ask: { height: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)' },
  sheet: { backgroundColor: '#121019', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: 'rgba(201,184,255,0.3)', padding: 16 },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 12 },
});
