import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, FadeIn, LinearTransition, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useStore } from '../store';
import { useNow } from '../home/useHome';
import { useRecovery } from '../sport/recoveryKit';
import { foodWaterOn, waterOn } from '../lib/progress';
import { today } from '../lib/nutrition';
import { clockText } from '../lib/moment';
import { hhmm } from '../lib/suivi';
import { reminderIn } from '../lib/night';
import { BriefNode, NodeKey, applyBrief, morningBrief, undoBrief } from '../lib/morning';
import { PAGE_END } from '../lib/pageEnd';
import { cancel, inSeconds } from '../services/notify';
import { Footer, useFooterEnd } from '../nav/footer';
import { StageOlos, useStagePerch } from '../orb/StageOlos';
import { KScroll as ScrollView } from '../keyboard';
import { hSuccess, hTap } from '../haptics';
import { Icon, IconName } from '../icons';
import { Button, alert } from '../kit';
import { c, font, s } from '../ui';

const FERN = require('../../assets/plants/fougere.webp');
const SCENE = 214, OLOS = 76, DISC = 38, TUBE = 8, STEP = 620, SAP = '#9B7BFF';
const ICONS: Record<NodeKey, IconName> = { night: 'moon', session: 'dumbbell', food: 'leaf', bed: 'clock' };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Le point du matin : une seule sève relie la nuit, la séance, l'assiette et le coucher. Chaque réglage s'explique et se refuse. */
export default function PointMatin({ navigation }: any) {
  const store = useStore(), now = useNow(), rec = useRecovery(), { width: W } = useWindowDimensions(), footerEnd = useFooterEnd();
  const { meals, water, weighIns, profile, settings, setSettings, slots, programs, sessions, workouts, checkins } = store;
  const day = today(), done = settings.morning?.date === day ? settings.morning : undefined;
  const live = useMemo(() => {
    const last = weighIns.reduce((a, w) => (!a || w.date > a.date ? w : a), null as (typeof weighIns)[number] | null);
    return morningBrief({ now, profile, meals, workouts, slots, programs, sessions, settings, rec, waterMl: waterOn(water) + foodWaterOn(meals), lastKg: last?.weightKg }, checkins);
  }, [now, profile, meals, workouts, slots, programs, sessions, settings, rec, water, weighIns, checkins]);
  const brief = done?.brief ?? live;
  const [picked, setPicked] = useState<string[]>([]), off = done?.off ?? picked;
  const [open, setOpen] = useState<NodeKey | null>(null), busy = useRef(false);
  useEffect(() => { if (settings.morningSeen !== day) setSettings((p) => ({ ...p, morningSeen: day })); }, [day]);

  // La sève descend une seule fois, à l'ouverture
  const v = useSharedValue(0);
  useEffect(() => { v.value = withDelay(350, withTiming(brief.nodes.length, { duration: STEP * brief.nodes.length, easing: Easing.inOut(Easing.quad) })); }, []);
  const olos = useStagePerch('Matin');

  const wait = brief.bed ? reminderIn(brief.bed.bed) : null;
  const usable = brief.nodes.filter((n) => n.change && (n.change !== 'bed' || wait != null)).map((n) => n.change!), kept = usable.filter((k) => !off.includes(k));
  const flip = (k: string) => { hTap(); setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])); };
  const apply = async () => {
    if (busy.current || !kept.length) return; busy.current = true;
    const was = settings.dayEdits, skip = usable.filter((k) => picked.includes(k)), base = { date: day, brief, off: skip, was };
    setSettings((p) => ({ ...p, dayEdits: applyBrief(brief, skip, p.dayEdits), morning: base })); hSuccess();
    if (kept.includes('bed') && brief.bed && wait != null) {
      const id = await inSeconds('Bientôt l\'heure de dormir', `Couche-toi vers ${hhmm(brief.bed.bed)} pour te lever reposé à ${hhmm(brief.bed.wake)}.`, wait);
      if (id) setSettings((p) => (p.morning?.date === day ? { ...p, morning: { ...p.morning, bedId: id } } : p));
      else { setSettings((p) => (p.morning?.date === day ? { ...p, morning: { ...p.morning, off: [...p.morning.off, 'bed'] } } : p)); alert('Rappel du coucher impossible', `${kept.length > 1 ? 'Le reste est appliqué. ' : ''}Autorise les notifications de Holmos dans les réglages de ton téléphone.`); }
    }
    busy.current = false;
  };
  const undo = () => { if (!done || busy.current) return; hTap(); cancel(done.bedId ?? null); setSettings((p) => ({ ...p, dayEdits: undoBrief(done, p.dayEdits), morning: undefined })); setPicked(done.off); };

  const name = profile.about?.name, date = cap(now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
  const footer = !!done || usable.length > 0, only = usable.length === 1 && usable[0] === 'bed';
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: footer ? footerEnd : PAGE_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => olos.scroll(e.nativeEvent.contentOffset.y)}>
        <View style={{ marginHorizontal: -16 }}>
          <View style={{ height: SCENE, overflow: 'hidden' }}>
            <LinearGradient colors={['#3B3157', '#5E4D78', '#7A6187']} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
            <Svg width={W} height={SCENE} viewBox={`0 0 390 ${SCENE}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
              <Path d={`M195 -40 L195 ${SCENE} M195 -40 C120 30 104 120 104 ${SCENE} M195 -40 C270 30 286 120 286 ${SCENE} M195 -40 C50 20 14 110 8 ${SCENE} M195 -40 C340 20 376 110 382 ${SCENE} M-10 128 Q195 86 400 128`} stroke="rgba(233,225,255,0.24)" strokeWidth={1.3} fill="none" />
            </Svg>
            <Image source={FERN} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute', right: -8, bottom: 0, width: 92, height: 163, opacity: 0.85 }} />
            <Text style={{ position: 'absolute', left: 20, top: 14, color: '#E6DFF3', fontFamily: font.regular, fontSize: 14 }}>{date}, {clockText(now.getHours() + now.getMinutes() / 60)}</Text>
            <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', left: 20, right: 90, top: 34, color: '#FFFFFF', fontFamily: font.display, fontSize: 27 }}>{now.getHours() < 18 ? 'Bonjour' : 'Bonsoir'}{name ? `, ${name}` : ''}</Text>
            <View style={{ position: 'absolute', left: 14, right: 92, bottom: 22, flexDirection: 'row', alignItems: 'center', gap: 6 }} onLayout={(e) => { const l = e.nativeEvent.layout; olos.spot(14 + OLOS / 2, 60 + l.y + l.height / 2); }}>
              <StageOlos route="Matin" size={OLOS} />
              <View style={st.bubble}><Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14.5, lineHeight: 20 }}>{brief.line}</Text></View>
            </View>
          </View>
          <LinearGradient colors={['#55515F', '#D9D5E6', '#55515F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5 }} />
          <View style={{ height: 14, backgroundColor: '#121017' }} />
        </View>
        <View style={{ paddingTop: 22, paddingHorizontal: 6 }}>
          {brief.nodes.map((n, i) => (
            <Node key={n.key} n={n} i={i} v={v} last={i === brief.nodes.length - 1} open={open === n.key} onOpen={() => { hTap(); setOpen(open === n.key ? null : n.key); }}
              off={!!n.change && off.includes(n.change)} onFlip={!done && n.change && usable.includes(n.change) ? () => flip(n.change!) : undefined} onGo={n.go ? () => navigation.navigate(n.go!.page, n.go!.params) : undefined} />))}
        </View>
      </ScrollView>
      {footer && <Footer>
        {done ? (
          <View accessibilityLiveRegion="polite" style={st.done}>
            <Icon name="check" size={19} color={c.accentSoft} /><Text style={{ flex: 1, color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>Appliqué</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Annuler les réglages du matin" onPress={undo} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 14 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 }}>Annuler</Text></Pressable>
          </View>
        ) : <Button title={only ? 'Me rappeler le coucher' : 'Appliquer à ma journée'} disabled={!kept.length} onPress={apply} />}
      </Footer>}
    </View>);
}

function Node({ n, i, v, last, open, onOpen, off, onFlip, onGo }: { n: BriefNode; i: number; v: SharedValue<number>; last: boolean; open: boolean; onOpen: () => void; off: boolean; onFlip?: () => void; onGo?: () => void }) {
  const dim = off && n.key !== 'bed'; // refuser le coucher, c'est refuser le rappel : l'heure conseillée reste juste
  const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
  const flow = useAnimatedStyle(() => ({ transform: [{ scaleY: cl(v.value - i) }] }));
  const lit = useAnimatedStyle(() => ({ opacity: cl((v.value - i + 0.35) * 3) }));
  const body = useAnimatedStyle(() => { const k = cl((v.value - i + 0.45) * 2); return { opacity: 0.25 + 0.75 * k, transform: [{ translateY: 8 * (1 - k) }] }; });
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={{ flexDirection: 'row' }}>
      <View style={{ width: DISC, alignItems: 'center' }}>
        {!last && <View style={st.tube}><Animated.View style={[{ flex: 1, backgroundColor: SAP, transformOrigin: 'top' }, flow]} /></View>}
        <View style={st.disc}><Animated.View style={[StyleSheet.absoluteFill, st.ring, lit]} /><Icon name={ICONS[n.key]} size={18} color="#F2F0F7" /></View>
      </View>
      <Animated.View style={[{ flex: 1, paddingLeft: 18, paddingBottom: last ? 8 : 26 }, body]}>
        <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14 }}>{n.label}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8, opacity: dim ? 0.45 : 1 }}>
          <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 40, lineHeight: 48, textDecorationLine: dim ? 'line-through' : 'none' }}>{n.value}</Text>
          {n.unit ? <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14 }}>{n.unit}</Text> : null}
        </View>
        <Text style={{ color: '#CFCADB', fontFamily: font.regular, fontSize: 15.5, lineHeight: 22.5, marginTop: 2 }}>{off ? (dim ? 'Laissé comme prévu.' : 'Sans rappel ce soir.') : <><Text style={{ color: c.text, fontFamily: font.semi }}>{n.head}</Text>{n.text ? ` ${n.text}` : ''}</>}</Text>
        {open && n.why ? <Animated.Text entering={FadeIn.duration(200)} style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: SAP }}>{n.why}</Animated.Text> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 }}>
          {n.why ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Pourquoi ? ${n.label}`} onPress={onOpen} style={st.link}><Text style={st.linkText}>Pourquoi ?</Text><Icon name={open ? 'up' : 'down'} size={14} color={c.accentSoft} /></Pressable> : null}
          {onFlip ? <Pressable accessibilityRole="button" onPress={onFlip} style={st.link}><Text style={[st.linkText, !off && { color: '#B9B4C8' }]}>{off ? 'Remettre' : 'Ne pas changer'}</Text></Pressable> : null}
          {onGo ? <Pressable accessibilityRole="button" onPress={onGo} style={st.link}><Text style={st.linkText}>{n.go!.title}</Text><Icon name="chevron" size={14} color={c.accentSoft} /></Pressable> : null}
        </View>
      </Animated.View>
    </Animated.View>);
}

const st = StyleSheet.create({
  bubble: { flexShrink: 1, borderRadius: 16, borderBottomLeftRadius: 5, backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, paddingVertical: 11 },
  tube: { position: 'absolute', top: DISC / 2, bottom: -DISC / 2, width: TUBE, backgroundColor: '#1D1A26', overflow: 'hidden' },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, borderWidth: 1.2, borderColor: '#4A4558', backgroundColor: '#15131B', alignItems: 'center', justifyContent: 'center' },
  ring: { margin: -1.2, borderRadius: DISC / 2, borderWidth: 1.4, borderColor: '#B9A3FF' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  linkText: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14.5 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 14, paddingLeft: 14, backgroundColor: '#15131B', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)' },
});
