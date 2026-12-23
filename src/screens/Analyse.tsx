import React, { useEffect, useRef, useState } from 'react';
import { Image, Text, View, LayoutChangeEvent } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { analyzePhoto, AnalyzedItem } from '../services/vision';
import { entryFor, scale, slotForHour, sum } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess } from '../haptics';
import { play } from '../orb/sounds';
import { PortionStepper } from '../PortionStepper';
import { Btn, Card, H, T, c, font, s } from '../ui';
import { EmptyState, ErrorState, SkeletonRows, alert, humanError } from '../kit';
import { Food } from '../types';
import { AUTO_ADD_CONFIDENCE } from '../lib/nutrition';
import { dropReview, enqueuePhoto, useQueue } from '../services/queue';
import { isOfflineError } from '../services/net';

/** Photo -> Olos balaie l'image d'un faisceau et entoure les aliments -> ajout direct si confiant, sinon validation avec curseurs. */
export default function Analyse({ route, navigation }: any) {
  const { uri: uri0, base64, review, meal: meal0, date: date0 } = route.params ?? {};
  const q = useQueue();
  // Mode « à vérifier » : analyse déjà faite au retour du réseau, on affiche la première en attente.
  const rv = review ? q.reviews[0] : undefined;
  const uri = rv?.uri ?? uri0;
  const { addMeal, slots } = useStore();
  const { say, absorb } = useOrbActions();
  const [items, setItems] = useState<(AnalyzedItem & { base: number })[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const errObj = useRef<any>(null);
  const [box, setBox] = useState({ w: 1, h: 1 });
  const beam = useSharedValue(0);
  const meal = rv?.meal ?? meal0 ?? slotForHour(slots), date = rv?.date ?? date0;

  useEffect(() => {
    if (!rv) return;
    setErr(null); setItems(rv.items.map((i: any) => ({ ...i, base: i.grams })));
  }, [rv?.id]);
  useEffect(() => {
    if (!base64) return;
    setItems(null); setErr(null); play('scan');
    beam.value = 0; beam.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, true);
    analyzePhoto(base64).then((a) => {
      beam.value = 0;
      const its = a.items.map((i) => ({ ...i, base: i.grams }));
      if (a.autoAdd) commit(its, true); else { setItems(its); say(its.length ? "Je ne suis pas sûr de tout. Vérifie les quantités." : "Je ne vois pas d'aliment. Réessaie ?", 'tap'); }
    }).catch((e) => { beam.value = 0; errObj.current = e; setErr(isOfflineError(e) ? 'offline' : e.message); });
  }, [base64]);

  const commit = (its: (AnalyzedItem & { base: number })[], auto = false) => {
    const ok = its.filter((i) => i.food);
    ok.forEach((i) => addMeal(entryFor(i.food as Food, i.grams, meal, date)));
    if (rv) dropReview(rv.id);
    hSuccess(); absorb();
    say(auto ? `Ajouté automatiquement : ${Math.round(sum(ok.map((i) => scale(i.food as Food, i.grams))).kcal)} kcal. Bien joué.` : 'Repas absorbé. Les anneaux se remplissent.', 'ok');
    navigation.navigate(rv && q.reviews.length > 1 ? 'Analyse' : 'Accueil', rv && q.reviews.length > 1 ? { review: true } : undefined);
  };
  const beamSt = useAnimatedStyle(() => ({ top: `${beam.value * 100}%`, opacity: beam.value > 0 ? 1 : 0 }));
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  if (!base64 && !rv) return <View style={s.screen}><EmptyState icon="camera" title={review ? 'Rien à vérifier' : 'Aucune photo'} body="Prends ton repas en photo : Olos reconnaît les aliments et estime les portions." action="Prendre une photo" onAction={() => navigation.navigate('Tabs', { screen: 'Photo' })} /></View>;
  const total = items ? sum(items.filter((i) => i.food).map((i) => scale(i.food as Food, i.grams))) : null;
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      <View onLayout={onLayout} style={{ height: 260, borderRadius: 20, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: c.border }}>
        <Image source={{ uri }} style={{ flex: 1 }} resizeMode="cover" />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: '#C4B5FD', shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 14 }, beamSt]} />
        {items?.map((i, k) => i.box && (
          <View key={k} style={{ position: 'absolute', left: i.box[0] * box.w, top: i.box[1] * box.h, width: i.box[2] * box.w, height: i.box[3] * box.h, borderWidth: 2, borderColor: i.confidence >= AUTO_ADD_CONFIDENCE ? c.accentSoft : c.warn, borderRadius: 12, shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 8 }} />))}
      </View>
      {err === 'offline' && <Card><T bold>Pas de réseau</T><T mute>Garde la photo : Olos l'analysera dès le retour du réseau et ajoutera le repas à l'heure de la prise de vue.</T>
        <Btn title="Garder pour plus tard" onPress={async () => { try { await enqueuePhoto(base64, uri, meal, date); say('Photo gardée. Je m’en occupe au retour du réseau.', 'ok'); navigation.navigate('Accueil'); } catch (e: any) { setErr(e.message); } }} /></Card>}
      {err && err !== 'offline' && (() => { const p = humanError(errObj.current ?? err); return <ErrorState error={errObj.current ?? err} actions={[
        p.kind === 'auth' ? { title: 'Se connecter', onPress: () => navigation.navigate('Connexion') } : { title: 'Saisir le repas à la main', onPress: () => navigation.navigate('Ajouter', { meal, date }) },
        ...(p.kind === 'quota' ? [{ title: 'Garder la photo pour demain', onPress: async () => { try { await enqueuePhoto(base64, uri, meal, date); say('Photo gardée.', 'ok'); navigation.navigate('Accueil'); } catch (e: any) { alert('Photo', humanError(e).body); } } }] : []),
        ...(p.kind === 'server' || p.kind === 'other' || p.kind === 'photo' ? [{ title: 'Reprendre une photo', onPress: () => navigation.goBack() }] : []),
      ]} />; })()}
      {!items && !err && !rv && <View style={{ gap: 10 }}>
        <Text style={{ color: c.mute, fontFamily: font.medium, fontSize: 13 }}>Reconnaissance des aliments…</Text>
        <SkeletonRows n={3} />
      </View>}
      {items && (<>
        {items.map((i, k) => (
          <Card key={k} style={!i.food ? { borderColor: c.warn } : undefined}>
            <View style={s.row}><H>{i.name}</H><T bold>{i.grams} g</T></View>
            {i.food ? <T mute>{i.food.name} · {Math.round(scale(i.food, i.grams).kcal)} kcal · P{scale(i.food, i.grams).protein} G{scale(i.food, i.grams).carbs} L{scale(i.food, i.grams).fat}</T>
              : <T color={c.warn}>Introuvable dans la base : ignoré. Ajoute-le à la main depuis « Ajouter ».</T>}
            {i.confidence < AUTO_ADD_CONFIDENCE && <T color={c.warn} size={12}>Confiance {Math.round(i.confidence * 100)} %, vérifie la quantité.</T>}
            {i.food ? <PortionStepper food={i.food} grams={i.grams} onChange={(g) => setItems(items.map((x, j) => (j === k ? { ...x, grams: g } : x)))} /> : null}
            <Btn small ghost title="Retirer" onPress={() => setItems(items.filter((_, j) => j !== k))} />
          </Card>))}
        {total && <Card glow><T bold>Total : {Math.round(total.kcal)} kcal · P{Math.round(total.protein)} G{Math.round(total.carbs)} L{Math.round(total.fat)}</T></Card>}
        <Btn title="Valider le repas" onPress={() => commit(items)} />
      </>)}
    </ScrollView>
  );
}
