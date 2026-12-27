import { PAGE_END } from '../lib/pageEnd';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgImage } from '../SvgImage';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { today } from '../lib/nutrition';
import { cancel, dailyAt } from '../services/notify';
import { SUPPL_CATALOG } from '../data/supplements';
import { SHOP_SVG } from '../shopDecor';
import { useOffers } from '../services/offers';
import { useOrbActions } from '../orb/OrbContext';
import { play } from '../orb/sounds';
import { Ring } from '../Ring';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { BigBtn, IconBtn, Pill } from '../sport/kit';
import { Card, Chip, Input, PressScale, c, font, s } from '../ui';
import { Supplement } from '../types';
import { byTime, dosesOf, minOf, potLeft, potText, shortName } from '../lib/suppl';
import { Flacon, Vitrine } from '../sport/Vitrine';

const AMBER = '#E9B872', STEEL = '#D3D8E8';
const fdate = (d?: string) => { if (!d) return ''; const t = new Date(d); return isNaN(+t) ? '' : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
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
    <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: W / 2 + 1, backgroundColor: '#14131B', borderColor: 'rgba(206,212,230,0.35)', borderWidth: 1, [side === 'l' ? 'left' : 'right']: 0, overflow: 'hidden' }, side === 'l' ? left : right]}>
      {[0.12, 0.3, 0.5, 0.7, 0.88].map((p) => <View key={p} style={{ position: 'absolute', left: `${p * 100}%`, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(196,181,253,0.18)' }} />)}
      {[0.2, 0.55, 0.8].map((p) => <View key={p} style={{ position: 'absolute', top: `${p * 100}%`, left: 0, right: 0, height: 10, backgroundColor: 'rgba(0,0,0,0.35)', borderTopWidth: 1, borderColor: 'rgba(206,212,230,0.25)' }} />)}
      <View style={{ position: 'absolute', [side === 'l' ? 'right' : 'left']: 14, top: H * 0.48, width: 10, height: 56, borderRadius: 5, backgroundColor: STEEL, opacity: 0.8 }} />
      <LinearGradient colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.45)']} style={StyleSheet.absoluteFill} />
    </Animated.View>);
  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, { zIndex: 50 }, fade]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#07050D' }, light]} />
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, light]}><View style={{ width: 80, height: H, backgroundColor: STEEL, opacity: 0.25 }} /></Animated.View>
      <Door side="l" /><Door side="r" />
      <View pointerEvents="none" style={{ position: 'absolute', top: H * 0.2, left: 0, right: 0, alignItems: 'center' }}>
        <View style={{ paddingVertical: 10, paddingHorizontal: 22, borderRadius: 8, borderWidth: 1, borderColor: STEEL, backgroundColor: '#0B0816' }}>
          <Text style={{ color: STEEL, fontFamily: font.display, fontSize: 22 }}>Boutique d'Olos</Text>
        </View>
      </View>
    </Animated.View>);
}

/** Page Compléments (onglet Sport) : la boutique tenue par Olos. Vitrine des doses du jour, rappels, comptoir de questions, bonnes affaires. */
export default function Supplements({ navigation }: any) {
  const { supplements, setSupplements, suppLogs, setSuppLogs, settings } = useStore();
  const { say, energize } = useOrbActions();
  const { width: W, height: H } = useWindowDimensions();
  const offers = useOffers();
  const [doors, setDoors] = useState(true), [more, setMore] = useState(false);
  const [sn, setSn] = useState(''), [sd, setSd] = useState(''), [sh, setSh] = useState(''), [sc, setSc] = useState('1');

  const welcome = () => {
    energize();
    if (!pitched) { pitched = true; say("Oyé oyé ! Bienvenue dans ma boutique. Ici tu notes tes compléments, je te rappelle tes doses, et je te dégote les bonnes affaires.", 'ok'); }
    else say('Te revoilà ! Ta vitrine t’attend.', 'ok');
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
  const [potFor, setPotFor] = useState<string | null>(null);
  const openPot = (x: Supplement, doses: number) => { hTap(); setPotFor(null); const base = suppLogs.filter((l) => l.supplementId === x.id).length; setSupplements((p) => p.map((y) => (y.id === x.id ? { ...y, pot: doses ? { doses, base } : undefined } : y))); };
  const have = (n: string) => supplements.some((x) => x.name.toLowerCase() === n.toLowerCase());
  const sorted = supplements.slice().sort(byTime);
  const totalDoses = supplements.reduce((t, x) => t + dosesOf(x), 0);
  const taken = supplements.reduce((t, x) => t + Math.min(count(x.id), dosesOf(x)), 0);
  const keys = new Set(supplements.map((x) => SUPPL_CATALOG.find((k) => k.name === x.name)?.key).filter(Boolean));
  const shown = offers.offers.slice().sort((a, b) => Number(keys.has(b.supplement)) - Number(keys.has(a.supplement)));

  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.9 }]}><SvgImage xml={SHOP_SVG} width={W} height={H} slice /></View>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingTop: 12, paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false}>
        {/* Étagère du jour : toutes les doses d'un coup d'œil, un seul geste pour prendre */}
        <Card pad={14}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 19 }}>{!totalDoses ? 'Ta vitrine est vide' : taken >= totalDoses ? 'Tout est pris, bravo !' : `${totalDoses - taken} dose${totalDoses - taken > 1 ? 's' : ''} à prendre`}</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>{totalDoses ? 'Touche un flacon quand tu as pris la dose.' : 'Ajoute un complément plus bas pour la garnir.'}</Text>
            </View>
            {totalDoses ? <Ring value={taken} target={totalDoses} size={56} stroke={5} color={taken >= totalDoses ? c.mint : c.accentSoft} label={`${taken}/${totalDoses}`} /> : null}
          </View>
          <Vitrine supplements={supplements} logs={suppLogs} seen={!doors} onPick={take} />
        </Card>

        {sorted.map((x) => {
          const n = count(x.id), max = dosesOf(x), full = n >= max, m = minOf(x.reminderTime), due = !full && m != null && m <= nowMin(), pot = potLeft(x, suppLogs);
          return (
            <View key={x.id} style={[sh2.item, due && { borderColor: AMBER, backgroundColor: 'rgba(233,184,114,0.07)' }, full && { borderColor: 'rgba(52,211,153,0.45)' }]}>
              <Flacon name={x.name} height={78} />
              <View style={{ flex: 1, marginLeft: 8, marginRight: 8 }}>
                <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.semi, fontSize: 15.5 }}>{x.name}</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{[x.dose, x.reminderTime, max > 1 && `${n}/${max} prises`].filter(Boolean).join(', ') || 'Dose libre'}</Text>
                {pot ? <Text style={{ color: pot.days <= 7 ? c.amber : c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>Pot : {potText(pot)}</Text> : null}
                {due ? <View style={{ flexDirection: 'row', marginTop: 5 }}><Pill text="À prendre maintenant" color={AMBER} /></View> : n > 0 ? <Pressable onPress={() => undo(x)} hitSlop={8}><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 4, textDecorationLine: 'underline' }}>Annuler la dernière prise</Text></Pressable> : null}
              </View>
              <Pressable disabled={full} onPress={() => take(x)} accessibilityLabel={`Prendre ${x.name}`} style={({ pressed }) => [sh2.btn, full ? { backgroundColor: 'rgba(52,211,153,0.16)', borderColor: 'rgba(52,211,153,0.5)' } : { backgroundColor: due ? AMBER : c.light, borderColor: 'transparent' }, pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] }]}>
                <Text style={{ color: full ? c.mint : c.ink, fontFamily: font.semi, fontSize: 14 }}>{full ? 'Pris' : max > 1 ? `Dose ${n + 1}` : 'Prendre'}</Text>
              </Pressable>
            </View>);
        })}

        {/* Comptoir : poser une question à Olos le marchand */}
        <Pressable onPress={() => { hTap(); navigation.navigate('Olos', { topic: 'suppl' }); }} style={({ pressed }) => [sh2.counter, pressed && { opacity: 0.8 }]}>
          <LinearGradient colors={['rgba(201,184,255,0.14)', 'rgba(12,14,14,0.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Icon name="sparkle" size={22} color={c.accentSoft} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 15.5 }}>Demander à Olos</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>Utilité, dose, moment, qualité d'un complément</Text>
          </View>
          <Icon name="chevron" size={18} color={c.text} />
        </Pressable>

        {/* Ajouter */}
        <Pressable onPress={() => { hTap(); setMore(!more); }} style={sh2.head}><Text style={sh2.headT}>Ajouter un complément</Text><Icon name={more || !sorted.length ? 'minus' : 'plus'} size={18} color={c.accentSoft} /></Pressable>
        {(more || !sorted.length) && (
          <>
            <View style={sh2.cat}>
              {SUPPL_CATALOG.filter((k) => !have(k.name)).map((k) => (
                <PressScale key={k.key} scale={0.96} outer={{ width: '48.5%' }} style={sh2.catI} onPress={() => add(k.name, k.dose, k.time, k.doses)}>
                  <Flacon name={k.name} height={92} />
                  <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 13.5, marginTop: 4 }} numberOfLines={1}>{shortName(k.name)}</Text>
                  <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, lineHeight: 15, marginTop: 2, textAlign: 'center' }} numberOfLines={3}>{k.why}</Text>
                  <View style={sh2.plus}><Icon name="plus" size={14} color={c.ink} stroke={2.2} /></View>
                </PressScale>))}
            </View>
            <Card>
              <Input placeholder="Autre complément (ex. Zinc)" value={sn} onChangeText={setSn} />
              <Input placeholder="Dose (ex. 15 mg)" value={sd} onChangeText={setSd} />
              <Input placeholder="Prises par jour (1 à 4)" value={sc} onChangeText={setSc} keyboardType="number-pad" />
              <Input placeholder="Rappel quotidien HH:MM (optionnel)" value={sh} onChangeText={setSh} keyboardType="numbers-and-punctuation" />
              <BigBtn style={{ marginTop: 6 }} icon="plus" title="Ajouter à la vitrine" onPress={async () => { await add(sn, sd, sh, Math.min(4, Math.max(1, Math.round(+sc) || 1))); setSn(''); setSd(''); setSh(''); setSc('1'); }} />
            </Card>
          </>)}
        {sorted.length > 0 && (
          <View>
            <Text style={sh2.small}>Rappels, doses et pots</Text>
            {sorted.map((x) => (
              <View key={x.id}>
              <View style={sh2.row}>
                <Text style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13.5 }}>{x.name}, {dosesOf(x)}×/jour{x.reminderTime ? `, rappel ${x.reminderTime}` : ''}</Text>
                <IconBtn name="trash" size={32} label={`Supprimer ${x.name}`} onPress={() => { cancel(x.id); setSupplements((p) => p.filter((y) => y.id !== x.id)); }} />
              </View>
                <Pressable hitSlop={6} onPress={() => { hTap(); setPotFor(potFor === x.id ? null : x.id); }}><Text style={sh2.pot}>{x.pot ? `Pot : ${potText(potLeft(x, suppLogs)!)}, nouveau pot` : 'Suivre mon pot pour savoir quand racheter'}</Text></Pressable>
                {potFor === x.id ? (
                  <View style={{ marginBottom: 8 }}>
                    <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginBottom: 6 }}>Combien de doses contient le pot que tu ouvres ?</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {[30, 60, 90, 120, 200].map((d) => <Chip key={d} label={`${d} doses`} onPress={() => openPot(x, d)} />)}
                      {x.pot ? <Chip label="Ne plus suivre" color={c.coral} onPress={() => openPot(x, 0)} /> : null}
                    </View>
                  </View>) : null}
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
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{o.brand}{o.checkedAt ? `, relevé le ${fdate(o.checkedAt)}` : ''}</Text>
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
  counter: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.32)', marginTop: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 8 },
  headT: { color: c.text, fontFamily: font.bold, fontSize: 18, letterSpacing: -0.3 },
  small: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginTop: 14, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  pot: { color: c.accentSoft, fontFamily: font.regular, fontSize: 12.5, marginTop: -2, marginBottom: 8 },
  cat: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 12 },
  catI: { alignItems: 'center', padding: 12, minHeight: 184, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(15,11,26,0.78)' },
  plus: { position: 'absolute', right: 10, top: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
});
