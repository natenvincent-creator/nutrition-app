import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView as HScroll, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView, useKeyboardOpen } from '../keyboard';
import { uid, useStore } from '../store';
import { useNow } from '../home/useHome';
import { useRecovery } from '../sport/recoveryKit';
import { buildContext } from '../lib/context';
import { today } from '../lib/nutrition';
import { foodWaterOn, waterOn } from '../lib/progress';
import { Act, DayInput, Proposal, Row, currentRows, propose, quickAsks } from '../lib/dayEdits';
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

const OLOS = 84, OLOS_T = 52;
const IDEAS = ['Pourquoi je ne prends pas de poids ?', 'Que manger ce soir pour mes protéines ?'];

/**
 * Olos agit : tu demandes, les changements s'allument sur ta journée, tu valides ou tu annules.
 * Une question reste une question : la réponse s'affiche dans la conversation.
 */
export default function OlosDay({ navigation }: any) {
  const st = useStore(), now = useNow(), rec = useRecovery(), ins = useSafeAreaInsets(), typing = useKeyboardOpen();
  const { meals, setMeals, water, setWater, weighIns, setWeighIns, profile, setProfile, settings, setSettings, slots, programs, sessions, workouts } = st;
  const [tab, setTab] = useState<'day' | 'chat'>('day');
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [rec_, setRec] = useState(false), [fail, setFail] = useState<any>(null);
  const [asked, setAsked] = useState(''), [prop, setProp] = useState<Proposal | null>(null), [done, setDone] = useState<{ back: () => void } | null>(null);
  const scroll = useRef<any>(null), alive = useRef(true), panel = useRef<any>(null);
  useEffect(() => () => { alive.current = false; }, []);

  const day: DayInput = useMemo(() => {
    const last = weighIns.reduce((a, w) => (!a || w.date > a.date ? w : a), null as (typeof weighIns)[number] | null);
    return { now, profile, meals, workouts, slots, programs, sessions, settings, rec, waterMl: waterOn(water) + foodWaterOn(meals), lastKg: last?.weightKg };
  }, [now, profile, meals, workouts, slots, programs, sessions, settings, rec, water, weighIns]);
  const rows = useMemo(() => (prop && !done ? prop.rows : currentRows(day)), [prop, done, day]);
  const quick = useMemo(() => quickAsks(day), [day]);
  const adapted = settings.dayEdits?.date === today();

  // sur un petit écran, la page descend jusqu'à la première ligne changée
  const reveal = (p: Proposal) => { const i = p.rows.findIndex((x) => x.changed); setTimeout(() => scroll.current?.scrollTo?.({ y: p.extras.length || i < 2 ? 0 : (i - 1) * 58, animated: true }), 80); };
  const show = (label: string, acts: Act[]) => { const p = propose(day, acts); setAsked(label); setProp(p); setDone(null); setFail(null); setTab('day'); reveal(p); };
  const send = async (text = q) => {
    const t = text.trim(); if (!t || busy) return;
    if (rec_) { stopDictation(); setRec(false); }
    const next: ChatMsg[] = [...msgs, { role: 'user', text: t }];
    setMsgs(next); setQ(''); setAsked(t); setProp(null); setDone(null); setFail(null); setBusy(true);
    try {
      const r = await askOrAct(next, buildContext(st), day);
      if (!alive.current) return;
      if (r.kind === 'acts') { const p = propose(day, r.acts); setMsgs([...next, { role: 'olos', text: p.why.join(' ') }]); setProp(p); setTab('day'); reveal(p); }
      else { setMsgs([...next, { role: 'olos', text: r.text }]); setTab('chat'); setTimeout(() => scroll.current?.scrollToEnd?.({ animated: true }), 120); }
    } catch (e: any) { if (alive.current) { setFail(e); setTimeout(() => scroll.current?.scrollToEnd?.({ animated: true }), 120); } }
    if (alive.current) setBusy(false);
  };
  const retry = () => { const last = msgs[msgs.length - 1]; if (last?.role === 'user') { setMsgs(msgs.slice(0, -1)); setTimeout(() => send(last.text), 0); } };
  const mic = async () => { hTap(); if (rec_) { stopDictation(); setRec(false); return; } if (await startDictation((t) => setQ(t), () => setRec(false))) setRec(true); };

  const accept = () => {
    if (!prop?.ok || done) return;
    const d = today(), backs: (() => void)[] = [];
    if (prop.edits) { const was = settings.dayEdits; setSettings((p) => ({ ...p, dayEdits: prop.edits })); backs.push(() => setSettings((p) => ({ ...p, dayEdits: was }))); }
    if (prop.add.length) { const add = prop.add.map((m) => ({ ...m, id: uid() })), ids = new Set(add.map((m) => m.id)); setMeals((p) => [...p, ...add]); backs.push(() => setMeals((p) => p.filter((m) => !ids.has(m.id)))); }
    if (prop.water) { const id = uid(); setWater((p) => [...p, { id, date: d, ml: prop.water }]); backs.push(() => setWater((p) => p.filter((x) => x.id !== id))); }
    if (prop.kg != null) { const was = weighIns, p0 = profile; setWeighIns((p) => [...p.filter((x) => x.date !== d), { id: uid(), date: d, weightKg: prop.kg! }]); setProfile({ ...profile, weightKg: prop.kg }); backs.push(() => { setWeighIns(was); setProfile(p0); }); }
    hSuccess(); setDone({ back: () => backs.forEach((f) => f()) });
  };
  const undo = () => { hTap(); done?.back(); setDone(null); setProp(null); setAsked(''); };
  const edit = () => { hTap(); setQ(asked); setProp(null); };
  const original = () => { hTap(); const was = settings.dayEdits; setSettings((p) => ({ ...p, dayEdits: undefined })); setAsked(''); setProp({ add: [], water: 0, rows: [], extras: [], why: ['Ta journée a repris son plan d\'origine. Les repas notés restent dans ton Journal.'], ok: true }); setDone({ back: () => setSettings((p) => ({ ...p, dayEdits: was })) }); };

  // Olos est dessiné dans le panneau : il quitte son coin
  const perch = () => panel.current?.measureInWindow((x: number, y: number) => { if (alive.current) setPerch({ cx: x + 12 + (typing ? OLOS_T : OLOS) / 2, cy: y + (typing ? 28 : 22), route: 'Olos' }); });
  useFocusEffect(React.useCallback(() => { const t = setTimeout(perch, 60); return () => { clearTimeout(t); leavePerch('Olos'); }; }, []));

  const say = done && !prop?.edits && !prop?.add.length ? prop?.why.join(' ') ?? '' : prop ? prop.why.join(' ') : adapted ? 'Ta journée est adaptée. Tu peux encore la changer, ou revenir au plan d\'origine.' : 'Demande-moi un changement ou pose une question. Rien ne bouge sans ton accord.';
  const err = fail ? humanError(fail) : null;
  return (
    <View style={{ flex: 1 }}>
      {msgs.length > 0 && (
        <View style={st_.tabs}>{(['day', 'chat'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => { hTap(); setTab(k); }} style={[st_.tab, tab === k && { backgroundColor: c.light }]}>
            <Text style={{ color: tab === k ? c.ink : c.mute, fontFamily: font.semi, fontSize: 14 }}>{k === 'day' ? 'Ta journée' : 'Conversation'}</Text>
          </Pressable>))}</View>)}
      <ScrollView ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {tab === 'day' ? (
          <Card pad={6}>
            {(prop && !done ? prop.extras : []).map((x) => <Line key={x.label} r={{ key: x.label, time: '', title: x.label, sub: 'Noté aujourd\'hui', val: x.val, old: x.old, changed: true, done: false }} i={0} />)}
            {rows.map((r, i) => <Line key={r.key} r={r} i={i} />)}
            {adapted && !prop ? <Pressable accessibilityRole="button" onPress={original} style={st_.back}><Icon name="back" size={16} color={c.accentSoft} /><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 }}>Revenir au plan d'origine</Text></Pressable> : null}
          </Card>
        ) : msgs.map((m, i) => (
          <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <Card glow={m.role === 'olos'} style={{ maxWidth: '88%' }}><T color={m.role === 'user' ? c.accentSoft : c.text}>{m.text}</T></Card>
          </View>))}
        {fail && !busy ? <ErrorState error={fail} actions={err!.kind === 'auth' ? [{ title: 'Se connecter', onPress: () => navigation.navigate('Connexion') }] : err!.kind === 'quota' ? [] : [{ title: 'Réessayer', onPress: retry }]} /> : null}
      </ScrollView>

      <View ref={panel} onLayout={perch} style={[st_.panel, { paddingBottom: typing ? 10 : Math.max(ins.bottom, 10) + 6 }]}>
        {/* Olos reste dans le panneau, même clavier ouvert (plus petit) : sinon il quittait son coin sans être dessiné ailleurs. */}
        <View style={{ flexDirection: 'row', gap: 4, minHeight: typing ? 44 : 76 }}>
          <View style={{ width: typing ? OLOS_T : OLOS, marginTop: typing ? -10 : -30, marginLeft: -4 }}><StageOlos route="Olos" size={typing ? OLOS_T : OLOS} touch={false} /></View>
          <View accessibilityLiveRegion="polite" style={{ flex: 1, paddingTop: 2 }}>
            {tab === 'chat' ? <T mute size={11}>Conseils généraux : Olos n'est pas un professionnel de santé.</T>
              : busy ? <View style={{ paddingTop: 14 }}><Dots /></View> : <>
                {asked && prop && !typing ? <Text numberOfLines={1} style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginBottom: 2 }}>{asked}</Text> : null}
                <Text numberOfLines={typing ? 2 : undefined} style={{ color: c.text, fontFamily: font.regular, fontSize: typing ? 13 : 14.5, lineHeight: typing ? 18 : 20.5 }}>{fail ? 'Je n\'ai pas pu répondre. Les demandes ci-dessous marchent quand même.' : say}</Text>
              </>}
          </View>
        </View>
        {tab === 'day' && prop && !typing ? (done ? (
          <View style={st_.ok}><Icon name="check" size={19} color={c.ok} /><Text style={{ flex: 1, color: '#BFF0D8', fontFamily: font.semi, fontSize: 14.5 }}>C'est fait</Text>
            <Pressable accessibilityRole="button" onPress={undo} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 12 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>Annuler</Text></Pressable></View>
        ) : prop.ok ? (
          <View style={{ flexDirection: 'row', gap: 9 }}>
            <View style={{ flex: 1.6 }}><Button title="Valider" onPress={accept} /></View>
            <View style={{ flex: 1 }}><Button title="Modifier" variant="secondary" onPress={edit} /></View>
          </View>) : null) : null}
        {!typing && !busy ? (
          <HScroll horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {tab === 'day' ? quick.map((x) => <Ask key={x.label} label={x.label} onPress={() => show(x.label, x.acts)} />) : null}
            {IDEAS.map((x) => <Ask key={x} label={x} onPress={() => send(x)} />)}
          </HScroll>) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}><Input value={q} onChangeText={setQ} placeholder={rec_ ? "Je t'écoute…" : 'Demande à Olos'} returnKeyType="send" onSubmitEditing={() => send()} /></View>
          {q.trim() && !rec_ ? <Round icon="up" label="Envoyer" on onPress={() => send()} off={busy} />
            : dictationAvailable() ? <Round icon={rec_ ? 'check' : 'mic'} label={rec_ ? 'Terminer la dictée' : 'Dicter'} on={rec_} onPress={mic} /> : <Round icon="up" label="Envoyer" off onPress={() => {}} />}
        </View>
      </View>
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
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 10, padding: 4, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)' },
  tab: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 2 },
  halo: { borderRadius: 14, backgroundColor: 'rgba(155,123,255,0.14)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' },
  back: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.1)', marginTop: 4 },
  panel: { backgroundColor: surface.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: 'rgba(201,184,255,0.3)', paddingHorizontal: 16, paddingTop: 12, gap: 11 },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 15, paddingLeft: 14, paddingRight: 4, backgroundColor: 'rgba(143,217,182,0.14)', borderWidth: 1, borderColor: 'rgba(143,217,182,0.45)' },
  ask: { height: 42, borderRadius: 21, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(185,163,255,0.35)' },
});
