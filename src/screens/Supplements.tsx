import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { today } from '../lib/nutrition';
import { cancel, dailyAt } from '../services/notify';
import { SUPPL_CATALOG } from '../data/supplements';
import { SHOP_SVG } from '../shopDecor';
import { useOffers } from '../services/offers';
import { useOrb } from '../orb/OrbContext';
import { play } from '../orb/sounds';
import { Ring } from '../Ring';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { BigBtn, IconBtn, Pill } from '../sport/kit';
import { Card, Chip, Input, c, font, s } from '../ui';
import { Supplement } from '../types';

const AMBER = '#FBBF24', WOOD = '#1A1224';
const dosesOf = (x: Supplement) => Math.max(1, x.doses ?? 1);
const fdate = (d?: string) => { if (!d) return ''; const t = new Date(d); return isNaN(+t) ? '' : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const minOf = (t?: string) => { const m = t && /^(\d{1,2}):(\d{2})$/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };
let pitched = false; // la grande présentation d'Olos ne se fait qu'une fois par lancement de l'appli

/** Les deux portes de la boutique : elles s'ouvrent en s'écartant, puis disparaissent. */
function Doors({ onOpen, onDone }: { onOpen: () => void; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const k = useSharedValue(0), glow = useSharedValue(0);
  useEffect(() => {
    play('tab');
    glow.value = withDelay(350, withTiming(1, { duration: 700 }));
    k.value = withDelay(650, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }, (f) => { if (f) runOnJS(onDone)(); }));
    const t = setTimeout(onOpen, 1000); return () => clearTimeout(t);
  }, []);
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -k.value * (W / 2 + 8) }, { perspective: 800 }, { rotateY: `${k.value * 38}deg` }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * (W / 2 + 8) }, { perspective: 800 }, { rotateY: `${-k.value * 38}deg` }] }));
  const light = useAnimatedStyle(() => ({ opacity: glow.value * (1 - k.value * 0.9) }));
  const fade = useAnimatedStyle(() => ({ opacity: k.value > 0.97 ? 0 : 1 }));
  const Door = ({ side }: { side: 'l' | 'r' }) => (
    <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: W / 2 + 1, backgroundColor: WOOD, borderColor: 'rgba(251,191,36,0.35)', borderWidth: 1, [side === 'l' ? 'left' : 'right']: 0, overflow: 'hidden' }, side === 'l' ? left : right]}>
      {[0.12, 0.3, 0.5, 0.7, 0.88].map((p) => <View key={p} style={{ position: 'absolute', left: `${p * 100}%`, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(196,181,253,0.18)' }} />)}
      {[0.2, 0.55, 0.8].map((p) => <View key={p} style={{ position: 'absolute', top: `${p * 100}%`, left: 0, right: 0, height: 10, backgroundColor: 'rgba(0,0,0,0.35)', borderTopWidth: 1, borderColor: 'rgba(251,191,36,0.25)' }} />)}
      <View style={{ position: 'absolute', [side === 'l' ? 'right' : 'left']: 14, top: H * 0.48, width: 10, height: 56, borderRadius: 5, backgroundColor: AMBER, opacity: 0.8 }} />
      <LinearGradient colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.45)']} style={StyleSheet.absoluteFill} />
    </Animated.View>);
  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, { zIndex: 50 }, fade]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#07050D' }, light]} />
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, light]}><View style={{ width: 80, height: H, backgroundColor: AMBER, opacity: 0.25 }} /></Animated.View>
      <Door side="l" /><Door side="r" />
      <View pointerEvents="none" style={{ position: 'absolute', top: H * 0.2, left: 0, right: 0, alignItems: 'center' }}>
        <View style={{ paddingVertical: 10, paddingHorizontal: 22, borderRadius: 8, borderWidth: 1, borderColor: AMBER, backgroundColor: '#0B0816', transform: [{ rotate: '-2deg' }] }}>
          <Text style={{ color: AMBER, fontFamily: font.bold, fontSize: 18, letterSpacing: 4 }}>BOUTIQUE D'OLOS</Text>
        </View>
      </View>
    </Animated.View>);
}

/** Page Compléments (onglet Sport) : une boutique un peu délabrée tenue par Olos. Étagère de doses du jour, rappels, comptoir de questions, bonnes affaires. */
export default function Supplements({ navigation }: any) {
  const { supplements, setSupplements, suppLogs, setSuppLogs, settings } = useStore();
  const { say, energize } = useOrb();
  const { width: W, height: H } = useWindowDimensions();
  const offers = useOffers();
  const [doors, setDoors] = useState(true), [more, setMore] = useState(false);
  const [sn, setSn] = useState(''), [sd, setSd] = useState(''), [sh, setSh] = useState(''), [sc, setSc] = useState('1');

  const welcome = () => {
    energize();
    if (!pitched) { pitched = true; say("Oyé oyé ! Bienvenue dans ma boutique. Ici tu notes tes compléments, je te rappelle tes doses, et je te dégote les bonnes affaires.", 'ok'); }
    else say('Te revoilà ! Ton étagère t’attend.', 'ok');
  };

  const count = (id: string) => suppLogs.filter((l) => l.supplementId === id && l.date === today()).length;
  const take = (x: Supplement) => {
    const n = count(x.id), max = dosesOf(x); if (n >= max) return;
    setSuppLogs((p) => [...p, { id: uid(), date: today(), supplementId: x.id }]);
    if (n + 1 >= max) { hSuccess(); play('ok'); } else hTap();
  };
  const undo = (x: Supplement) => { hTap(); setSuppLogs((p) => { const i = p.map((l, j) => (l.supplementId === x.id && l.date === today() ? j : -1)).filter((j) => j >= 0).pop(); return i == null ? p : p.filter((_, j) => j !== i); }); };
  const add = async (name: string, dose: string, time: string, doses: number) => {
    if (!name.trim()) return; const ok = /^\d{1,2}:\d{2}$/.test(time);
    const id = ok && settings.notifications.supplements ? await dailyAt('Holmos', `${name.trim()} : c'est l'heure.`, +time.split(':')[0], +time.split(':')[1]) : null;
    setSupplements((p) => [...p, { id: id ?? uid(), name: name.trim(), dose, reminderTime: ok ? time : undefined, doses }]);
  };
  const have = (n: string) => supplements.some((x) => x.name.toLowerCase() === n.toLowerCase());
  const sorted = supplements.slice().sort((a, b) => (minOf(a.reminderTime) ?? 9999) - (minOf(b.reminderTime) ?? 9999));
  const totalDoses = supplements.reduce((t, x) => t + dosesOf(x), 0);
  const taken = supplements.reduce((t, x) => t + Math.min(count(x.id), dosesOf(x)), 0);
  const keys = new Set(supplements.map((x) => SUPPL_CATALOG.find((k) => k.name === x.name)?.key).filter(Boolean));
  const shown = offers.offers.slice().sort((a, b) => Number(keys.has(b.supplement)) - Number(keys.has(a.supplement)));

  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.9 }]}><SvgXml xml={SHOP_SVG} width={W} height={H} preserveAspectRatio="xMidYMid slice" /></View>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 14 }}>
          <View style={{ paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(251,191,36,0.55)', backgroundColor: 'rgba(11,8,22,0.85)', transform: [{ rotate: '-1.5deg' }] }}>
            <Text style={{ color: AMBER, fontFamily: font.bold, fontSize: 17, letterSpacing: 3 }}>BOUTIQUE D'OLOS</Text>
          </View>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 8 }}>Compléments · doses · bonnes affaires</Text>
        </View>

        {/* Étagère du jour : toutes les doses d'un coup d'œil, un seul geste pour prendre */}
        <Card glow pad={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Ring value={taken} target={Math.max(1, totalDoses)} size={96} stroke={7} color={totalDoses && taken >= totalDoses ? c.mint : AMBER} label={`${taken}/${totalDoses}`} sub="doses" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: AMBER, fontFamily: font.semi, fontSize: 11, letterSpacing: 1.2 }}>L'ÉTAGÈRE DU JOUR</Text>
              <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 18, marginTop: 2 }}>{!totalDoses ? 'Étagère vide' : taken >= totalDoses ? 'Tout est pris, bravo !' : `${totalDoses - taken} dose${totalDoses - taken > 1 ? 's' : ''} à prendre`}</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Appuie sur « Prendre » quand c'est fait.</Text>
            </View>
          </View>
        </Card>

        {sorted.map((x) => {
          const n = count(x.id), max = dosesOf(x), full = n >= max, m = minOf(x.reminderTime), due = !full && m != null && m <= nowMin();
          return (
            <View key={x.id} style={[sh2.item, due && { borderColor: AMBER, backgroundColor: 'rgba(251,191,36,0.07)' }, full && { borderColor: 'rgba(52,211,153,0.45)' }]}>
              <Ring value={n} target={max} size={68} stroke={5} color={full ? c.mint : c.accentSoft} label={full ? '✓' : `${n}/${max}`} intensity={full ? 1 : 0.6} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 15.5 }}>{x.name}</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{[x.dose, x.reminderTime].filter(Boolean).join(' · ') || 'Dose libre'}</Text>
                {due ? <View style={{ flexDirection: 'row', marginTop: 5 }}><Pill text="À prendre maintenant" color={AMBER} /></View> : n > 0 ? <Pressable onPress={() => undo(x)} hitSlop={8}><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 4, textDecorationLine: 'underline' }}>Annuler la dernière prise</Text></Pressable> : null}
              </View>
              <Pressable disabled={full} onPress={() => take(x)} accessibilityLabel={`Prendre ${x.name}`} style={({ pressed }) => [sh2.btn, full ? { backgroundColor: 'rgba(52,211,153,0.16)', borderColor: 'rgba(52,211,153,0.5)' } : { backgroundColor: due ? AMBER : c.accent, borderColor: 'transparent' }, pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] }]}>
                <Text style={{ color: full ? c.mint : due ? '#1A1224' : '#fff', fontFamily: font.bold, fontSize: 14 }}>{full ? 'Pris' : max > 1 ? `Dose ${n + 1}` : 'Prendre'}</Text>
              </Pressable>
            </View>);
        })}
        {!sorted.length && <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13.5, marginVertical: 8 }}>Garnis ton étagère avec « Ajouter un complément » plus bas.</Text>}

        {/* Comptoir : poser une question à Olos le marchand */}
        <Pressable onPress={() => { hTap(); navigation.navigate('Olos', { topic: 'suppl' }); }} style={({ pressed }) => [sh2.counter, pressed && { opacity: 0.8 }]}>
          <LinearGradient colors={['rgba(251,191,36,0.2)', 'rgba(139,92,246,0.16)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Icon name="sparkle" size={22} color={AMBER} glow />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 15.5 }}>Demander au marchand Olos</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>Utilité, dose, moment, qualité d'un complément</Text>
          </View>
          <Icon name="chevron" size={18} color={c.text} />
        </Pressable>

        {/* Ajouter */}
        <Pressable onPress={() => { hTap(); setMore(!more); }} style={sh2.head}><Text style={sh2.headT}>Ajouter un complément</Text><Icon name={more ? 'minus' : 'plus'} size={18} color={c.accentSoft} /></Pressable>
        {more && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {SUPPL_CATALOG.filter((k) => !have(k.name)).map((k) => <Chip key={k.key} label={`+ ${k.name}`} color={c.mint} onPress={() => add(k.name, k.dose, k.time, k.doses)} />)}
            </View>
            <Card>
              <Input placeholder="Autre complément (ex. Zinc)" value={sn} onChangeText={setSn} />
              <Input placeholder="Dose (ex. 15 mg)" value={sd} onChangeText={setSd} />
              <Input placeholder="Prises par jour (1 à 4)" value={sc} onChangeText={setSc} keyboardType="number-pad" />
              <Input placeholder="Rappel quotidien HH:MM (optionnel)" value={sh} onChangeText={setSh} keyboardType="numbers-and-punctuation" />
              <BigBtn style={{ marginTop: 6 }} icon="plus" title="Ajouter à l'étagère" onPress={async () => { await add(sn, sd, sh, Math.min(4, Math.max(1, Math.round(+sc) || 1))); setSn(''); setSd(''); setSh(''); setSc('1'); }} />
            </Card>
          </>)}
        {sorted.length > 0 && (
          <View>
            <Text style={sh2.small}>Rappels et doses</Text>
            {sorted.map((x) => (
              <View key={x.id} style={sh2.row}>
                <Text style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5 }}>{x.name} · {dosesOf(x)}×/jour{x.reminderTime ? ` · rappel ${x.reminderTime}` : ''}</Text>
                <IconBtn name="trash" size={32} label={`Supprimer ${x.name}`} onPress={() => { cancel(x.id); setSupplements((p) => p.filter((y) => y.id !== x.id)); }} />
              </View>))}
          </View>)}

        {/* Bonnes affaires */}
        <Text style={[sh2.headT, { marginTop: 22 }]}>Les bonnes affaires</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 6 }}>
          {SUPPL_CATALOG.map((k) => <Chip key={k.key} label={`Promos ${k.name.split(' ')[0].toLowerCase()}`} color={AMBER} onPress={() => Linking.openURL(`https://www.dealabs.com/search?q=${encodeURIComponent(k.key === 'creatine' ? 'creatine' : k.key === 'whey' ? 'whey' : k.name.split(' ')[0])}`).catch(() => {})} />)}
        </View>
        <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginBottom: 10 }}>Dealabs : promos vérifiées par la communauté. {offers.live ? `Prix des marques mis à jour le ${fdate(offers.updatedAt)}.` : 'Les prix des marques s’afficheront ici dès que le flux sera branché.'}</Text>
        {shown.map((o) => (
          <Pressable key={o.id} onPress={() => { hTap(); Linking.openURL(o.url).catch(() => {}); }} style={({ pressed }) => [sh2.item, keys.has(o.supplement) && { borderColor: 'rgba(52,211,153,0.4)' }, pressed && { opacity: 0.7 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{o.product}</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{o.brand}{o.checkedAt ? ` · relevé le ${fdate(o.checkedAt)}` : ''}</Text>
              {o.promo ? <View style={{ flexDirection: 'row', marginTop: 6 }}><Pill text={o.promo} color={AMBER} /></View> : null}
            </View>
            {o.price != null ? <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 17 }}>{o.price.toFixed(2).replace('.', ',')} €</Text> : <Icon name="chevron" size={18} color={c.accentSoft} />}
          </Pressable>))}
      </ScrollView>
      {doors && <Doors onOpen={() => { welcome(); }} onDone={() => setDoors(false)} />}
    </View>
  );
}

const sh2 = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.border, marginTop: 10, backgroundColor: 'rgba(15,11,26,0.78)' },
  btn: { minWidth: 86, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(251,191,36,0.5)', marginTop: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 8 },
  headT: { color: c.text, fontFamily: font.bold, fontSize: 18, letterSpacing: -0.3 },
  small: { color: c.mute, fontFamily: font.semi, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 14, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
});
