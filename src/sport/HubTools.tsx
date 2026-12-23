import React, { useEffect, useMemo } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, { Easing, SharedValue, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useStore, uid } from '../store';
import { today } from '../lib/nutrition';
import { Card, PressScale, c, font } from '../ui';
import { Head } from '../hubKit';
import { hSuccess } from '../haptics';
import { play } from '../orb/sounds';
import { LIFTS } from '../data/exercises';
import { FINISHERS, better, finisher, scoreText } from '../data/finishers';
import { byTime, dosesOf, hourText, potLeft, potText, shortName, takenToday } from '../lib/suppl';
import { weekStart } from '../lib/training';
import { Session } from '../types';
import { useMannequinPrefs } from './mannequinPrefs';
import { BigBtn } from './kit';
import { Vitrine } from './Vitrine';

const ART = 82;

/** Tuile d'outil : un dessin animé, un nom, un chiffre utile. */
function Tile({ title, value, sub, color, width, onPress, children }: { title: string; value: string; sub: string; color: string; width: number; onPress: () => void; children: React.ReactNode }) {
  return (
    <PressScale morph={color} scale={0.95} onPress={onPress} outer={{ width }}>
      <Card pad={10} accent={color} style={{ marginBottom: 0 }}>
        <View style={t.art}>{children}</View>
        <Text style={t.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{title}</Text>
        <View><Text style={[t.value, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text><Text style={t.sub} numberOfLines={1}>{sub}</Text></View>
      </Card>
    </PressScale>);
}

const FL = { halo: require('../../assets/shop/flamme-halo.png'), a: require('../../assets/shop/flamme-1.png'), b: require('../../assets/shop/flamme-2.png'), d: require('../../assets/shop/flamme-3.png') };
/** Flamme en trois couches qui vacille quelques secondes quand elle arrive à l'écran, puis se pose (pas de boucle sans fin). */
function Flame({ on }: { on: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(p); p.value = 0;
    if (on) p.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), 5, false);
    return () => cancelAnimation(p);
  }, [on]);
  const layer = (ph: number, amp: number) => useAnimatedStyle(() => {
    const e = Math.sin(p.value * Math.PI * 2 + ph) - Math.sin(ph), g = Math.sin(p.value * Math.PI * 4 + ph) - Math.sin(ph);
    return { transform: [{ scaleY: 1 + amp * e }, { scaleX: 1 - amp * 0.5 * g }, { rotate: `${amp * 16 * g}deg` }] };
  });
  const a = layer(0, 0.045), b = layer(1.4, 0.08), d = layer(2.6, 0.11);
  const halo = useAnimatedStyle(() => ({ opacity: 0.42 + 0.2 * Math.sin(p.value * Math.PI * 2) }));
  const box = { position: 'absolute', width: ART, height: ART, transformOrigin: '50% 92%' } as any;
  return (
    <View style={{ width: ART, height: ART }}>
      <Animated.Image source={FL.halo} fadeDuration={0} style={[box, halo]} />
      <Animated.Image source={FL.a} fadeDuration={0} style={[box, a]} />
      <Animated.Image source={FL.b} fadeDuration={0} style={[box, b]} />
      <Animated.Image source={FL.d} fadeDuration={0} style={[box, d]} />
    </View>);
}

const LIFT = { h: [require('../../assets/shop/biblio-h.png'), require('../../assets/shop/biblio-h-halo.png')], f: [require('../../assets/shop/biblio-f.png'), require('../../assets/shop/biblio-f-halo.png')] };
/**
 * Mannequin de la tuile Bibliothèque : une planche de 16 images qu'on décale (scripts/raster-tile.mjs). Il est là dès l'ouverture de
 * l'onglet, fait trois répétitions quand il arrive à l'écran, puis reprend la pose.
 */
function Lift({ on }: { on: boolean }) {
  const prefs = useMannequinPrefs(), p = useSharedValue(0), [body, halo] = LIFT[prefs.sex];
  useEffect(() => {
    cancelAnimation(p); p.value = 0;
    const ease = Easing.inOut(Easing.cubic);
    if (on && prefs.anim) p.value = withRepeat(withSequence(withTiming(1, { duration: 1100, easing: ease }), withTiming(1, { duration: 250 }), withTiming(0, { duration: 1100, easing: ease }), withTiming(0, { duration: 250 })), 3);
    return () => cancelAnimation(p);
  }, [on, prefs.anim]);
  const sheet = useAnimatedStyle(() => { const i = Math.round(p.value * 15); return { transform: [{ translateX: -(i % 4) * ART }, { translateY: -Math.floor(i / 4) * ART }] }; });
  const box = { position: 'absolute', width: ART * 4, height: ART * 4 } as const;
  return (
    <View style={{ width: ART, height: ART, overflow: 'hidden' }}>
      <Animated.View style={[box, sheet]}>
        <Image source={body} fadeDuration={0} style={box} />
        <Image source={halo} fadeDuration={0} style={[box, { tintColor: prefs.color, opacity: 0.55 }]} />
      </Animated.View>
    </View>);
}

const BH = 58;
function WeekBar({ k, i, n, max, now }: { k: SharedValue<number>; i: number; n: number; max: number; now: boolean }) {
  const st = useAnimatedStyle(() => { const x = Math.max(0, Math.min(1, (k.value * 1.5 - i * 0.1))); return { transform: [{ scaleY: Math.max(0.001, 1 - Math.pow(1 - x, 3)) }] }; });
  const bh = n ? Math.max(8, (BH * n) / max) : 3;
  return <View style={t.col}><Animated.View style={[{ width: 7, height: bh, borderRadius: 3.5, backgroundColor: !n ? 'rgba(255,255,255,0.14)' : now ? c.text : c.cyan, opacity: now || !n ? 1 : 0.35 + 0.1 * i, transformOrigin: 'center bottom' } as any, st]} /></View>;
}
/** Séances des six dernières semaines, la semaine en cours en clair. */
function Weeks({ weeks, on }: { weeks: number[]; on: boolean }) {
  const k = useSharedValue(0), max = Math.max(3, ...weeks);
  useEffect(() => { cancelAnimation(k); if (on) { k.value = 0; k.value = withDelay(250, withTiming(1, { duration: 1100 })); } else k.value = 1; return () => cancelAnimation(k); }, [on]);
  return <View style={t.weeks}>{weeks.map((n, i) => <WeekBar key={i} k={k} i={i} n={n} max={max} now={i === weeks.length - 1} />)}</View>;
}

/** Dernier finisher fait, avec le meilleur score sur ce même exercice : c'est le record à battre. */
function lastRecord(sessions: Session[]) {
  const done = sessions.filter((s) => s.finisher && s.finisher.score > 0).sort((a, b) => b.date.localeCompare(a.date));
  const f = done[0]?.finisher; if (!f) return null;
  const k = finisher(f.id).score;
  const best = done.reduce((m, s) => (s.finisher!.id === f.id && s.finisher!.exerciseId === f.exerciseId && better(k, s.finisher!.score, m) ? s.finisher!.score : m), f.score);
  return scoreText(k, best);
}

/** Bas de l'onglet Sport : trois tuiles d'outils, puis la boutique d'Olos en vitrine. `seen` : le bloc est à l'écran. */
export const HubTools = React.memo(function HubTools({ navigation, seen }: { navigation: any; seen: boolean }) {
  const { sessions, supplements, suppLogs, setSuppLogs } = useStore();
  const { width } = useWindowDimensions();
  const on = useIsFocused() && seen;
  const nav = (r: string, p?: any) => () => navigation.navigate(r, p);
  const tw = (width - 32 - 16) / 3;

  const record = useMemo(() => lastRecord(sessions), [sessions]);
  const ws = weekStart();
  const weeks = useMemo(() => { const w = [0, 0, 0, 0, 0, 0]; sessions.forEach((s) => { const i = 5 - Math.floor((ws + 7 * 864e5 - 1 - new Date(s.date).getTime()) / (7 * 864e5)); if (i >= 0 && i < 6) w[i]++; }); return w; }, [sessions, ws]);
  const month = today().slice(0, 7), nMonth = sessions.filter((s) => s.date.startsWith(month)).length;

  const left = supplements.slice().sort(byTime).filter((x) => takenToday(x, suppLogs) < dosesOf(x));
  const next = left[0];
  const low = supplements.map((x) => ({ x, p: potLeft(x, suppLogs) })).filter((y) => y.p && y.p.days <= 7).sort((a, b) => a.p!.days - b.p!.days)[0];
  const take = () => { if (!next) return; hSuccess(); play('ok'); setSuppLogs((p) => [...p, { id: uid(), date: today(), supplementId: next.id }]); };
  const status = !supplements.length ? 'Tes compléments, leurs rappels et les bonnes affaires' : !next ? 'Tout est pris aujourd’hui' : `${left.length} complément${left.length > 1 ? 's' : ''} à prendre${next.reminderTime ? ` · ${shortName(next.name)} à ${hourText(next.reminderTime)}` : ''}`;

  return (
    <>
      <Head title="Outils" />
      <View style={t.tiles}>
        <Tile title="Bibliothèque" value={String(LIFTS.length)} sub="exercices" color={c.accentSoft} width={tw} onPress={nav('SportBiblio')}><Lift on={on} /></Tile>
        <Tile title="Finishers" value={record ?? String(FINISHERS.length)} sub={record ? 'à battre' : 'protocoles'} color={c.coral} width={tw} onPress={nav('SportFinishers')}><Flame on={on} /></Tile>
        <Tile title="Historique" value={String(nMonth)} sub={`séance${nMonth > 1 ? 's' : ''} ce mois`} color={c.cyan} width={tw} onPress={nav('SportHistorique')}><Weeks weeks={weeks} on={on} /></Tile>
      </View>

      <Card pad={14} style={{ marginTop: 16 }}>
        <View style={{ marginBottom: 12 }}>
          <Text style={t.shop}>Boutique d’Olos</Text>
          <Text style={[t.sub, { fontSize: 12.5, marginTop: 3 }, supplements.length > 0 && !next && { color: c.mint }]} numberOfLines={1}>{status}</Text>
        </View>
        <PressScale scale={0.985} morph={c.accentSoft} onPress={nav('SportSuppl')}><Vitrine supplements={supplements} logs={suppLogs} seen={on} /></PressScale>
        {low ? <View style={t.low}><View style={t.lowDot} /><Text style={t.lowT} numberOfLines={1}>{shortName(low.x.name)} : {potText(low.p!)}</Text></View> : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {next ? <BigBtn style={{ flex: 1.25 }} color={c.light} title={`Prendre · ${shortName(next.name)}`} onPress={take} /> : null}
          <BigBtn style={{ flex: 1 }} ghost={!!next} color={c.light} title={next ? 'Boutique' : supplements.length ? 'Ouvrir la boutique' : 'Garnir ma vitrine'} onPress={nav('SportSuppl')} />
        </View>
      </Card>
    </>);
});

const t = StyleSheet.create({
  tiles: { flexDirection: 'row', justifyContent: 'space-between' },
  art: { height: ART, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  value: { fontFamily: font.num, fontSize: 22, lineHeight: 27, marginTop: 4 },
  sub: { color: c.mute, fontFamily: font.regular, fontSize: 11.5 },
  weeks: { flexDirection: 'row', alignItems: 'flex-end', height: BH + 6, gap: 5 },
  col: { height: BH, justifyContent: 'flex-end' },
  shop: { color: c.text, fontFamily: font.display, fontSize: 21 },
  low: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 },
  lowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.amber },
  lowT: { color: c.amber, fontFamily: font.medium, fontSize: 12.5 },
});
