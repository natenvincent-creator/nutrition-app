import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../../keyboard';
import { Seg } from '../../Seg';
import { Shelf } from '../../still';
import { Field } from '../../account/Field';
import { useStore } from '../../store';
import { today } from '../../lib/nutrition';
import { Lane, Span, cleanName, lastWeek, race, sharedDays, standing } from '../../lib/race';
import { Footer, useFooterEnd } from '../../nav/footer';
import { useSignedIn } from '../../services/cloud';
import { answer, block, cheer, isMissing, leave, loadCached, myId, publish, refresh, remove, seen, unblock, useFriends } from '../../services/friends';
import { colorOf, useRunners } from '../../friends/useRace';
import { Visible } from '../../friends/Visible';
import { Button, EmptyState, ErrorState, SkeletonRows, alert, humanError } from '../../kit';
import { hSuccess, hTap, hTick } from '../../haptics';
import { Icon } from '../../icons';
import { c, font, s } from '../../ui';

const fail = (e: any) => { const p = humanError(e); alert(p.title, p.body); };
const andList = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0]);

/** Amis : la course de la semaine. Chacun remplit son tube selon son propre objectif. */
export default function Amis({ navigation }: any) {
  const signedIn = useSignedIn(), { board, error, loading } = useFriends(), end = useFooterEnd();
  useFocusEffect(useCallback(() => { loadCached().then(refresh); }, [signedIn]));
  let body: React.ReactNode = null, foot: React.ReactNode = null;
  if (signedIn === false) body = <EmptyState style={{ marginTop: 16 }} still="phones" title="Un compte pour courir ensemble" body="Tes amis te reconnaissent grâce à ton compte Holmos. Il garde aussi tes données en sécurité." action="Se connecter" onAction={() => navigation.navigate('Connexion')} />;
  else if (isMissing(error)) body = <EmptyState style={{ marginTop: 16 }} still="phones" title="Bientôt disponible" body="La course entre amis arrive. Le service n'est pas encore ouvert." />;
  else if (!board) body = error && !loading ? <ErrorState style={{ marginTop: 16 }} error={error} actions={[{ title: 'Réessayer', onPress: refresh }]} /> : <View style={{ marginTop: 20 }}><SkeletonRows n={4} /></View>;
  else if (!board.joined) return <Join navigation={navigation} />;
  else {
    body = <Race navigation={navigation} />;
    foot = <Footer><Button title={board.friends.length >= 5 ? 'Mon code' : 'Inviter un ami'} onPress={() => navigation.navigate('AmisInviter')} /></Footer>;
  }
  return <View style={{ flex: 1 }}><ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: end }} showsVerticalScrollIndicator={false}>{body}</ScrollView>{foot}</View>;
}

/** Rien n'est envoyé avant ce bouton. */
function Join({ navigation }: any) {
  const { profile, sessions, settings, setSettings } = useStore(), end = useFooterEnd();
  const [name, setName] = useState(cleanName(settings.friends?.name ?? profile.about?.name ?? '')), [busy, setBusy] = useState(false);
  const go = async () => {
    const n = name.trim(); if (!n) { alert('Ton prénom', 'Écris le prénom que tes amis verront.'); return; }
    setBusy(true);
    try {
      const uid = await myId(); if (!uid) throw new Error('Connecte-toi à ton compte Holmos.');
      await publish(n, profile.about?.sessionsPerWeek ?? 4, sharedDays(sessions, today()), true);
      setSettings((p) => ({ ...p, friends: { name: n, uid } })); hSuccess(); await refresh();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: end }} showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" style={[st.h, { marginTop: 14 }]}>La course de la semaine</Text>
        <Text style={st.text}>Jusqu'à cinq amis, chacun avec son propre objectif : trois séances sur trois valent autant que cinq sur cinq.</Text>
        <View style={{ marginTop: 22 }}><Field label="Ton prénom, tel que tes amis le verront" value={name} onChangeText={(t) => setName(cleanName(t))} autoCapitalize="words" maxLength={20} /></View>
        <Visible />
        <Text style={[st.soft, { marginTop: 18, lineHeight: 20 }]}>En rejoignant, tu acceptes les <Text style={{ color: c.accentSoft }} onPress={() => navigation.navigate('CompteDoc', { id: 'terms' })}>Conditions d'utilisation</Text>. Tu peux quitter quand tu veux.</Text>
      </ScrollView>
      <Footer><Button title="Rejoindre la course" loading={busy} onPress={go} /></Footer>
    </View>);
}

function Race({ navigation }: any) {
  const { settings, setSettings } = useStore(), { board } = useFriends(), runners = useRunners(), d = today();
  const [span, setSpan] = useState<Span>('week'), [busy, setBusy] = useState(''), [cheers, setCheers] = useState<string[]>([]);
  const lanes = race(runners, span, d), say = standing(lanes, span), past = lastWeek(runners, d), b = board!;
  // Déjà inscrit depuis un autre téléphone : celui-ci envoie aussi ses séances.
  useEffect(() => { if (b.name && settings.friends?.uid !== b.uid) setSettings((p) => ({ ...p, friends: { name: b.name!, uid: b.uid } })); }, [b.uid, b.name]);
  // Affichés tant que la page est ouverte, puis marqués comme lus.
  useEffect(() => { if (b.cheers.length) { setCheers(b.cheers); seen(); } }, [b.cheers.join()]);
  const act = async (key: string, f: () => Promise<unknown>) => { if (busy) return; setBusy(key); try { await f(); hSuccess(); } catch (e) { fail(e); } finally { setBusy(''); } };
  const more = (x: { id: string; name: string }) => { hTap(); alert(x.name, 'Bloquer empêche cette personne de te retrouver, même avec ton code. Signaler prévient aussi l\'équipe Holmos.', [
    { text: 'Retirer de mes amis', onPress: () => act(x.id, () => remove(x.id)) },
    { text: 'Bloquer', style: 'destructive', onPress: () => act(x.id, () => block(x.id, false)) },
    { text: 'Bloquer et signaler', style: 'destructive', onPress: () => act(x.id, () => block(x.id, true)) },
    { text: 'Annuler', style: 'cancel' }]); };
  const quit = () => alert('Quitter la course ?', 'Ton prénom et tes jours de séance sont effacés du serveur, et tes amis ne te voient plus. Ton historique reste sur ton téléphone.', [
    { text: 'Annuler', style: 'cancel' }, { text: 'Quitter', style: 'destructive', onPress: () => act('quit', async () => { await leave(); setSettings((p) => ({ ...p, friends: undefined })); }) }]);
  return (
    <>
      <Seg items={[{ v: 'week', l: 'Cette semaine' }, { v: 'month', l: 'Ce mois-ci' }]} value={span} onChange={(v) => { hTick(); setSpan(v as Span); }} />
      <Scene lanes={lanes} color={(id) => colorOf(runners, id)} />
      {cheers.length ? <Animated.View entering={FadeIn.duration(260)} style={st.cheers}><Icon name="heart" size={18} color={c.accentSoft} /><Text style={[st.text, { flex: 1, marginTop: 0 }]}>{andList(cheers)} t'encourage{cheers.length > 1 ? 'nt' : ''}.</Text></Animated.View> : null}
      {b.asks.map((x) => (
        <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', marginTop: 14, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[st.name, { flex: 1 }]}>{x.name} veut te rejoindre</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Bloquer ou signaler ${x.name}`} onPress={() => { hTap(); alert(x.name, 'Bloquer empêche cette personne de te redemander, même avec ton code. Signaler prévient aussi l\'équipe Holmos.', [{ text: 'Bloquer', style: 'destructive', onPress: () => act(x.id, () => block(x.id, false)) }, { text: 'Bloquer et signaler', style: 'destructive', onPress: () => act(x.id, () => block(x.id, true)) }, { text: 'Annuler', style: 'cancel' }]); }} style={st.moreB}><Icon name="shield" size={18} color="#B9B4C8" /></Pressable></View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}><Small wide title="Refuser" onPress={() => act(x.id, () => answer(x.id, false))} /><Small wide title="Accepter" main onPress={() => act(x.id, () => answer(x.id, true))} /></View>
        </View>))}
      <Text accessibilityRole="header" style={st.h}>{say.title}</Text>
      <Text style={[st.text, { marginBottom: 12 }]}>{say.sub}</Text>
      {lanes.map((x) => (
        <Animated.View key={x.id} layout={LinearTransition.duration(450)} style={st.row}>
          <Pressable disabled={x.me} accessibilityRole={x.me ? undefined : 'button'} accessibilityLabel={`${x.rank}, ${x.name}, ${x.done} sur ${x.target}`} accessibilityHint={x.me ? undefined : 'Retirer, bloquer ou signaler'} onPress={() => more(x)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66 }}>
            <Text allowFontScaling={false} style={{ width: 24, color: colorOf(runners, x.id), fontFamily: font.num, fontSize: 26 }}>{x.rank}</Text>
            <View style={{ flex: 1 }}><Text numberOfLines={1} style={st.name}>{x.name}</Text><Text style={st.soft}>{x.done} séance{x.done > 1 ? 's' : ''} sur {x.target}</Text></View>
          </Pressable>
          {x.me ? null : x.cheered ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="check" size={17} color={c.accentSoft} /><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>Envoyé</Text></View> : <Small title="Encourager" onPress={() => act(x.id, () => cheer(x.id))} />}
        </Animated.View>))}
      {b.sent.map((x) => <View key={x.id} style={[st.row, { minHeight: 60 }]}><View style={{ flex: 1 }}><Text style={st.name}>{x.name}</Text><Text style={st.soft}>Pas encore accepté</Text></View><Small title="Annuler" onPress={() => act(x.id, () => remove(x.id))} /></View>)}
      {past ? <Text style={[st.soft, { lineHeight: 20, marginTop: 16 }]}>{past}</Text> : null}
      {b.blocked.length ? <><Text accessibilityRole="header" style={[st.h, { fontSize: 19 }]}>Personnes bloquées</Text>{b.blocked.map((x) => <View key={x.id} style={[st.row, { minHeight: 58 }]}><Text style={[st.name, { flex: 1 }]}>{x.name}</Text><Small title="Débloquer" onPress={() => act(x.id, () => unblock(x.id))} /></View>)}</> : null}
      <Button title="Quitter la course" variant="plain" onPress={quit} style={{ marginTop: 14 }} />
    </>);
}

const H = 310, TOP = 62, FULL = H - TOP, TUBE = 270;
/** Les tubes sur l'étagère, du premier au dernier. Le trait est l'objectif de chacun. */
function Scene({ lanes, color }: { lanes: Lane[]; color: (id: string) => string }) {
  const { width: W } = useWindowDimensions(), n = lanes.length, w = Math.min(58, (W - 40) / n - 8), step = n > 1 ? Math.min(w + 42, (W - 44 - w) / (n - 1)) : 0, x0 = (W - w - step * (n - 1)) / 2;
  return (
    <View style={{ marginHorizontal: -16, marginTop: 14 }}>
      <View style={{ height: H, backgroundColor: '#14111C', overflow: 'hidden' }}>
        <Svg width={W} height={H} viewBox={`0 0 390 ${H}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Path d="M195 -60C70 -40 0 80 0 310M195 -60C320 -40 390 80 390 310M195 -60V310M-10 210C90 186 300 186 400 210" stroke="rgba(233,228,255,0.11)" strokeWidth={1.3} fill="none" /><Path d={`M0 ${TOP}H390`} stroke="rgba(243,215,174,0.65)" strokeWidth={1.4} strokeDasharray="5 4" /></Svg>
        <Text style={{ position: 'absolute', left: 20, top: 10, color: '#F3D7AE', fontFamily: font.regular, fontSize: 14 }}>Objectif de chacun</Text>
        {lanes.map((l, i) => <Tube key={l.id} x={x0 + i * step} w={w} pct={l.pct} color={color(l.id)} />)}
      </View>
      <Shelf />
      <View style={{ height: 40, backgroundColor: '#121017' }}>{lanes.map((l, i) => <Name key={l.id} x={x0 + i * step + w / 2 - 40} text={l.name} small={step > 0 && step < 74} w={Math.min(80, Math.max(step, w))} />)}</View>
    </View>);
}
const ease = { duration: 750, easing: Easing.bezier(0.3, 0.8, 0.3, 1) };
function Tube({ x, w, pct, color }: { x: number; w: number; pct: number; color: string }) {
  const left = useSharedValue(x), h = useSharedValue(0), full = Math.round(pct * FULL);
  useEffect(() => { left.value = withTiming(x, ease); h.value = withTiming(full, ease); }, [x, full]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }] })), fill = useAnimatedStyle(() => ({ transform: [{ translateY: TUBE - h.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, width: w, height: TUBE, borderWidth: 1.6, borderBottomWidth: 0, borderColor: 'rgba(233,228,255,0.6)', borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.025)' }, move]}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: TUBE, backgroundColor: color, opacity: 0.86 }, fill]} />
      <View style={{ position: 'absolute', left: 8, top: 30, width: 3, height: 66, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.26)' }} />
      <Text allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', left: 0, right: 0, bottom: full > 38 ? 12 : full + 8, textAlign: 'center', color: full > 38 ? '#150F22' : c.text, fontFamily: font.display, fontSize: w < 54 ? 13 : 16.5 }}>{Math.round(pct * 100)}{w < 54 ? '%' : ' %'}</Text>
    </Animated.View>);
}
function Name({ x, w, text, small }: { x: number; w: number; text: string; small: boolean }) {
  const left = useSharedValue(x); useEffect(() => { left.value = withTiming(x, ease); }, [x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 9, width: 80, alignItems: 'center' }, move]}><Text numberOfLines={1} style={{ maxWidth: w, color: '#DAD6E6', fontFamily: font.regular, fontSize: small ? 13 : 14 }}>{text}</Text></Animated.View>;
}
function Small({ title, main, wide, onPress }: { title: string; main?: boolean; wide?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [st.small, wide && { flex: 1, alignItems: 'center' }, main && { backgroundColor: c.light, borderColor: c.light }, pressed && { opacity: 0.7 }]}><Text style={{ color: main ? c.ink : c.text, fontFamily: font.semi, fontSize: 14 }}>{title}</Text></Pressable>;
}
const st = StyleSheet.create({
  h: { color: c.text, fontFamily: font.display, fontSize: 23, marginTop: 20 }, text: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, marginTop: 6 }, soft: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }, name: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  small: { height: 44, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', justifyContent: 'center' }, moreB: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  cheers: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 16 },
});
