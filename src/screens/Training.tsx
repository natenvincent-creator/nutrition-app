import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../store';
import { hTap } from '../haptics';
import { Icon, IconName } from '../icons';
import { Card, PressScale, c, font, s } from '../ui';
import { StatLine } from '../dome';
import { SerreSport } from '../serrePages';
import { Program } from '../types';
import { GROUP_LOOK, liftGroup } from '../data/liftInfo';
import { Group } from '../data/exercises';
import { volume } from '../lib/nutrition';
import { BigBtn, IconBtn, Pill, SectionHead, Thumb, groupColor } from '../sport/kit';
import { estMinutes, fmt, startLive, useLive } from '../sport/live';

const groupsOf = (p: Program) => Array.from(new Set(p.exercises.map((e) => liftGroup(e.exerciseId)).filter(Boolean))) as Group[];
const daysAgo = (d?: string) => { if (!d) return null; const n = Math.round((Date.now() - new Date(d).getTime()) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : `il y a ${n} j`; };

/** Rappel discret de la boutique : même taille qu'avant, mais l'icône respire et une pastille « Offres » attire l'œil. */
function ShopTeaser({ onPress }: { onPress: () => void }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(233,184,114,0.45)', marginTop: 18, overflow: 'hidden' }, pressed && { opacity: 0.8 }]}>
      <LinearGradient colors={['rgba(233,184,114,0.16)', 'rgba(155,123,255,0.1)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ position: 'absolute', width: 40, height: 40, borderRadius: 13, backgroundColor: c.amber, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.4] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] }) }] }} />
        <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(233,184,114,0.55)', backgroundColor: 'rgba(233,184,114,0.14)' }}><Icon name="pill" size={21} color={c.amber} glow /></View>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 15 }}>La boutique d'Olos</Text>
          <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(233,184,114,0.2)', borderWidth: 1, borderColor: 'rgba(233,184,114,0.6)' }}><Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 9.5, letterSpacing: 1 }}>OFFRES</Text></View>
        </View>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}>Compléments, doses, rappels et bonnes affaires</Text>
      </View>
      <Icon name="chevron" size={18} color={c.text} />
    </Pressable>
  );
}

/** Onglet Sport : démarrer vite, retrouver ses séances enregistrées, accéder aux outils. */
export default function Training({ navigation }: any) {
  const { sessions, programs, profile } = useStore();
  const l = useLive();
  const lastDone = (p: Program) => sessions.slice().reverse().find((x) => x.title === p.name)?.date;
  // Séance suggérée : celle faite il y a le plus longtemps (rotation naturelle Push / Pull / Jambes…).
  const next = useMemo(() => programs.slice().sort((a, b) => (lastDone(a) ?? '').localeCompare(lastDone(b) ?? ''))[0], [programs, sessions]);
  const week = useMemo(() => {
    const since = Date.now() - 7 * 864e5;
    const w = sessions.filter((x) => new Date(x.date).getTime() >= since);
    return { n: w.length, vol: w.reduce((t, x) => t + volume(x), 0), min: w.reduce((t, x) => t + x.minutes, 0), kcal: w.reduce((t, x) => t + (x.kcal || 0), 0) };
  }, [sessions]);
  const launch = (p: Program) => { if (!l) startLive(p.name, p.exercises, sessions, p.id); navigation.navigate('SportLive'); };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <Text style={st.title}>Prêt à t'entraîner</Text>
      <SerreSport done={week.n} goal={profile.about?.sessionsPerWeek ?? 4} />

      {l ? (
        <Pressable onPress={() => { hTap(); navigation.navigate('SportLive'); }}>
          <View style={st.liveBanner}>
            <LinearGradient colors={['rgba(233,184,114,0.22)', 'rgba(155,123,255,0.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={st.liveDot} />
            <View style={{ flex: 1 }}>
              <Text style={st.liveTitle}>Séance en cours · {l.title}</Text>
              <Text style={st.liveSub}>{l.items[l.idx]?.name ?? 'Ajoute un exercice'}{l.restEnd ? ` · repos ${fmt((l.restEnd - Date.now()) / 1000)}` : ''}</Text>
            </View>
            <Icon name="chevron" size={20} color={c.text} />
          </View>
        </Pressable>) : (
        <Card glow accent={c.amber} pad={18}>
          <Text style={st.heroLabel}>{next ? 'Séance du jour' : 'Commence ici'}</Text>
          <Text style={st.heroTitle}>{next ? next.name : 'Ta première séance'}</Text>
          <Text style={st.heroSub}>{next ? `${next.exercises.length} exercices · ~${estMinutes(next.exercises)} min` : 'Crée-la en une minute, ou lance une séance libre.'}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <BigBtn style={{ flex: 1.4 }} color="#FFF1DE" icon="play" title={next ? 'Lancer ma séance' : 'Créer'} onPress={() => (next ? launch(next) : navigation.navigate('SportEditeur'))} />
            <BigBtn style={{ flex: 1 }} ghost title="Séance libre" onPress={() => { startLive('Séance libre', [], sessions); navigation.navigate('SportLive'); }} />
          </View>
        </Card>)}

      <Card pad={14}>
      <StatLine items={[
        { v: week.vol >= 1000 ? (week.vol / 1000).toFixed(1).replace('.', ',') : String(Math.round(week.vol)), u: week.vol >= 1000 ? 't' : 'kg', l: 'Volume' },
        { v: String(week.min), u: 'min', l: 'Durée' },
        { v: Math.round(week.kcal).toLocaleString('fr-FR'), u: 'kcal', l: 'Dépensées' },
      ]} />
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {[{ t: 'Créer une séance', sub: 'Choisis tes exercices', i: 'plus', col: c.accentSoft, go: () => navigation.navigate('SportEditeur') },
          { t: 'Créer avec Olos', sub: 'Séance sur mesure', i: 'sparkle', col: c.amber, go: () => navigation.navigate('SeanceIA') }].map((x) => (
          <PressScale key={x.t} morph={x.col} onPress={x.go} outer={{ flex: 1 }} style={[st.create, { borderColor: `${x.col}55` }] as any}>
            <LinearGradient colors={[`${x.col}1A`, 'rgba(255,255,255,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={st.createIcon}><Icon name={x.i as IconName} size={26} color={x.col} /></View>
            <Text style={st.createT}>{x.t}</Text><Text style={st.toolS}>{x.sub}</Text>
          </PressScale>))}
      </View>

      <SectionHead title="Mes séances" />
      {programs.length === 0 && (
        <Pressable onPress={() => navigation.navigate('SportEditeur')} style={st.empty}>
          <Icon name="plus" size={22} color={c.accentSoft} />
          <Text style={st.emptyT}>Enregistre tes séances types (Push, Pull, Jambes…) pour les lancer en un geste.</Text>
        </Pressable>)}
      {programs.map((p) => {
        const gs = groupsOf(p), col = groupColor(p.exercises[0]?.exerciseId ?? '');
        const sets = p.exercises.reduce((t, e) => t + e.sets, 0);
        return (
          <PressScale key={p.id} morph={col} onPress={() => navigation.navigate('SportProgramme', { id: p.id })} style={st.prog}>
            <LinearGradient colors={[`${col}1C`, 'rgba(255,255,255,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            <Thumb id={p.exercises[0]?.exerciseId} size={62} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.progName} numberOfLines={1}>{p.name}</Text>
              <Text style={st.progSub}>{p.exercises.length} exos · {sets} séries · ~{estMinutes(p.exercises)} min</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{gs.slice(0, 2).map((g) => <Pill key={g} text={g} color={GROUP_LOOK[g].color} />)}{lastDone(p) ? <Text style={st.ago}>{daysAgo(lastDone(p))}</Text> : null}</View>
            </View>
            <IconBtn name="play" tint={c.accent} onPress={() => launch(p)} label={`Lancer ${p.name}`} />
          </PressScale>);
      })}

      <SectionHead title="Outils" />
      <View style={st.tools}>
        {[
          { t: 'Exercices', sub: 'Illustrations et astuces', i: 'grid', col: c.cyan, go: () => navigation.navigate('SportBiblio') },
          { t: 'Historique', sub: 'Séances et records', i: 'clock', col: c.amber, go: () => navigation.navigate('Carnet', { tab: 'hist' }) },
          { t: 'Cardio et sports', sub: 'Course, vélo, foot…', i: 'run', col: c.mint, go: () => navigation.navigate('Cardio') },
          { t: 'Saisie rapide', sub: 'Séance déjà faite', i: 'edit', col: c.coral, go: () => navigation.navigate('Carnet', { tab: 'quick' }) },
          { t: 'Dicter', sub: 'À la voix', i: 'mic', col: c.indigo, go: () => navigation.navigate('Dictée', { mode: 'seance' }) },
        ].map((x) => (
          <PressScale key={x.t} morph={x.col} onPress={x.go} outer={{ width: '31%', flexGrow: 1 }} style={[st.tool, { width: '100%' }] as any}>
            <View style={st.toolIcon}><Icon name={x.i as IconName} size={21} color={x.col} /></View>
            <Text style={st.toolT}>{x.t}</Text><Text style={st.toolS}>{x.sub}</Text>
          </PressScale>))}
      </View>

      <ShopTeaser onPress={() => { hTap(); navigation.navigate('SportSuppl'); }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  kicker: { color: c.amber, fontFamily: font.semi, fontSize: 11, letterSpacing: 2, marginTop: 4 },
  title: { color: c.text, fontFamily: font.display, fontSize: 28, marginTop: 6, marginBottom: 4 },
  heroLabel: { color: c.amber, fontFamily: font.medium, fontSize: 13 },
  heroTitle: { color: c.text, fontFamily: font.display, fontSize: 26, marginTop: 2 },
  heroSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  liveBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(233,184,114,0.45)', marginBottom: 12 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.amber, shadowColor: c.amber, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  liveTitle: { color: c.text, fontFamily: font.bold, fontSize: 15 },
  liveSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 2 },
  stat: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 12, backgroundColor: 'rgba(255,255,255,0.03)' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 19, marginTop: 6, letterSpacing: -0.3 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.45)' },
  emptyT: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  prog: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.border, marginBottom: 10, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.025)' },
  ago: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, alignSelf: 'center', marginBottom: 6 },
  progName: { color: c.text, fontFamily: font.bold, fontSize: 16.5, letterSpacing: -0.2 },
  progSub: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  create: { flex: 1, padding: 14, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  createIcon: { marginBottom: 14 },
  createT: { color: c.text, fontFamily: font.display, fontSize: 17 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tool: { width: '31%', flexGrow: 1, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
  toolIcon: { marginBottom: 10 },
  toolT: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  toolS: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 2 },
});
