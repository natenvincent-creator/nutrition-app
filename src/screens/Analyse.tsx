import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnalyzedItem, analyzePhoto, correctItems } from '../services/vision';
import { startDictation, stopDictation } from '../services/voice';
import { dropReview, enqueuePhoto, useQueue } from '../services/queue';
import { isOfflineError } from '../services/net';
import { AUTO_ADD_CONFIDENCE, entryFor, scale, slotForHour, sum } from '../lib/nutrition';
import { LABEL, Size, addTitle, boxOnScreen, fatQuestion, labelWidth, liftFor, placeLabels, shortName, validBox } from '../lib/photo';
import { foodById } from '../lib/portions';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { play } from '../orb/sounds';
import { hSuccess, hTap, hTick } from '../haptics';
import { useKeyboardOpen } from '../keyboard';
import { PortionStepper } from '../PortionStepper';
import { ItemRow } from '../photo/ItemRow';
import { FoodBadge } from '../foodIcons';
import { OlosBeam, sceneFor } from '../photo/OlosBeam';
import { PhotoSheet, TopBar, destText } from '../photo/parts';
import { Icon } from '../icons';
import { Button, Dots, EmptyState, ErrorState, ListGroup, ListRow, alert, humanError, nums, type } from '../kit';
import { c, font, s } from '../ui';
import { Food } from '../types';

type Row = AnalyzedItem & { key: string };
let seq = 0;
const row = (i: AnalyzedItem): Row => ({ ...i, box: validBox(i.box) ? i.box : undefined, key: `r${++seq}` });
const AUTO_MS = 5000;
const FATS = [{ label: 'Huile', id: 'huile-d-olive', grams: 10 }, { label: 'Beurre', id: 'beurre', grams: 10 }];
const kcalOf = (i: Row) => (i.food ? scale(i.food, i.grams).kcal : 0);

/** Résultat d'une photo : Olos éclaire l'assiette, nomme chaque aliment sur l'image, demande le gras de cuisson et accepte une correction en une phrase. */
export default function Analyse({ route, navigation }: any) {
  const { uri: uri0, base64, review, meal: meal0, date: date0 } = route.params ?? {};
  const q = useQueue();
  // Mode « à vérifier » : analyse déjà faite au retour du réseau, on affiche la première en attente.
  const rv = review ? q.reviews[0] : undefined;
  const uri = rv?.uri ?? uri0;
  const { addMeal, slots } = useStore();
  const { say, absorb } = useOrbActions();
  const focused = useIsFocused();
  const ins = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  const win = useWindowDimensions();
  const [view, setView] = useState<Size>({ w: win.width, h: win.height });
  const [img, setImg] = useState<Size | null>(null);
  const [panelH, setPanelH] = useState(300);
  const [items, setItems] = useState<Row[] | null>(null);
  const [error, setError] = useState<any>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [fatDone, setFatDone] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [mealSheet, setMealSheet] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [fixing, setFixing] = useState(false);
  const [fixErr, setFixErr] = useState('');
  const [listening, setListening] = useState(false);
  const [auto, setAuto] = useState(false);
  const field = useRef<React.ComponentRef<typeof TextInput>>(null);
  const done = useRef(false);
  const meal = picked ?? rv?.meal ?? meal0 ?? slotForHour(slots), date = rv?.date ?? date0;
  const slot = slots.find((x) => x.id === meal)?.name ?? 'Repas';

  const reset = () => { done.current = false; setEdit(null); setFatDone(false); setPicked(null); setPhrase(''); setFixErr(''); setAuto(false); setError(null); };
  useEffect(() => { if (rv) { reset(); setItems(rv.items.map(row)); } }, [rv?.id]);
  useEffect(() => {
    if (!base64) return;
    let live = true;
    reset(); setItems(null); play('scan');
    analyzePhoto(base64).then((a) => {
      if (!live) return;
      setItems(a.items.map(row)); hTick();
      // Sûr de tout et rien à demander : ajout automatique après quelques secondes, que le moindre toucher annule.
      if (a.autoAdd && !fatQuestion(a.items)) setAuto(true);
    }).catch((e) => { if (live) setError(e); });
    return () => { live = false; };
  }, [base64]);
  useEffect(() => { if (uri) Image.getSize(uri, (w, h) => setImg({ w, h }), () => setImg(null)); }, [uri]);
  useEffect(() => () => stopDictation(), []);

  const commit = () => {
    if (done.current || !items) return;
    const ok = items.filter((i) => i.food);
    if (!ok.length) return;
    done.current = true;
    ok.forEach((i) => addMeal(entryFor(i.food as Food, i.grams, meal, date)));
    const more = !!rv && q.reviews.length > 1;
    if (rv) dropReview(rv.id);
    hSuccess(); absorb();
    say(`${Math.round(sum(ok.map((i) => scale(i.food as Food, i.grams))).kcal)} kcal ajoutées. Les fioles se remplissent.`, 'ok');
    if (!more) navigation.navigate('Accueil');
  };

  // ── Ajout automatique : la barre se remplit dans le bouton, tout toucher rend la main.
  const fill = useSharedValue(0);
  const commitRef = useRef(commit); commitRef.current = commit;
  const fire = () => commitRef.current();
  useEffect(() => {
    if (!auto || !focused) { cancelAnimation(fill); fill.value = 0; return; }
    fill.value = withTiming(1, { duration: AUTO_MS, easing: Easing.linear }, (end) => { if (end) runOnJS(fire)(); });
    return () => cancelAnimation(fill);
  }, [auto, focused]);
  const fillSt = useAnimatedStyle(() => ({ transform: [{ translateX: `${(fill.value - 1) * 100}%` }] }));

  const patch = (key: string, p: Partial<Row>) => setItems((l) => l && l.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const addFat = (f: (typeof FATS)[number]) => {
    const food = foodById(f.id);
    if (food) setItems((l) => l && [...l, row({ name: food.name, grams: f.grams, confidence: 1, food })]);
    setFatDone(true); hTick();
  };
  const fix = async () => {
    const t = phrase.trim();
    if (!items || t.length < 2 || fixing) return;
    Keyboard.dismiss(); stopDictation(); setFixing(true); setFixErr('');
    try {
      const next = await correctItems(items, t);
      setItems(next.map((n) => ({ ...n, key: (n as Row).key ?? `r${++seq}` }))); setPhrase(''); setEdit(null); hSuccess();
    } catch (e) { setFixErr(humanError(e).body); }
    setFixing(false);
  };
  const dictate = async () => {
    if (listening) { stopDictation(); return; }
    const ok = await startDictation((t) => setPhrase(t), () => setListening(false));
    if (ok) setListening(true); else field.current?.focus(); // pas de dictée native : le micro du clavier prend le relais
  };
  const keep = async () => {
    try { await enqueuePhoto(base64, uri, meal, date); say('Photo gardée. Je l’analyserai plus tard.', 'ok'); navigation.navigate('Accueil'); }
    catch (e) { alert('Photo', humanError(e).body); }
  };

  // ── Étiquettes sur l'image
  const g = sceneFor(view.w, view.h, ins.top);
  const panelTop = view.h - panelH - Math.max(ins.bottom, 10);
  const geo = useMemo(() => {
    if (!items || !img) return { lift: 0, labels: [] };
    const boxes = items.map((i, k) => ({ k, kcal: kcalOf(i), b: i.box && boxOnScreen(i.box, img, view) })).filter((x) => x.b) as { k: number; kcal: number; b: { x: number; y: number; w: number; h: number } }[];
    const top = g.top + 104, bottom = panelTop - 12;
    const lift = liftFor(boxes.map((x) => x.b), top, bottom, view.h);
    const clampX = (x: number) => Math.max(10, Math.min(view.w - 10, x));
    const anchors = boxes.map((x) => ({ i: x.k, w: Math.max(labelWidth(shortName(items[x.k].name)), items[x.k].food && items[x.k].confidence >= AUTO_ADD_CONFIDENCE ? 0 : 108), kcal: x.kcal, x: clampX(x.b.x + x.b.w / 2), y: x.b.y + x.b.h / 2 - lift }))
      .filter((a) => a.y > g.top + 40 && a.y < bottom).sort((a, b) => b.kcal - a.kcal).slice(0, LABEL.max);
    return { lift, labels: placeLabels(anchors, { w: view.w, top, bottom }) };
  }, [items, img, view.w, view.h, panelTop, g.top]);
  const [peek, setPeek] = useState(false); // « Revoir la photo » : le panneau s'efface, on voit l'image et toutes les étiquettes
  const lift = useSharedValue(0);
  useEffect(() => { if (!typing) lift.value = withTiming(-geo.lift, { duration: 520, easing: Easing.out(Easing.cubic) }); }, [geo.lift, typing]);
  const photoSt = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));

  if (!base64 && !rv) return (
    <View style={[s.screen, { paddingTop: ins.top + 60 }]}>
      <EmptyState icon="camera" title={review ? 'Rien à vérifier' : 'Aucune photo'} body="Prends ton repas en photo : Olos reconnaît les aliments et estime les portions." action="Prendre une photo" onAction={() => navigation.popTo('Tabs', { screen: 'Photo' })} />
      <TopBar title={destText(slot, date)} onTitle={() => {}} onClose={() => navigation.goBack()} />
    </View>);

  const total = items && sum(items.filter((i) => i.food).map((i) => scale(i.food as Food, i.grams)));
  const cur = items?.find((i) => i.key === edit);
  const ask = items && !fatDone ? fatQuestion(items) : null;
  const missing = items?.filter((i) => !i.food).length ?? 0;
  const p = error && humanError(error);
  const retake = () => navigation.popTo('Tabs', { screen: 'Photo', params: { meal, date } });

  return (
    <View style={{ flex: 1, backgroundColor: '#07060C' }} onTouchStart={() => auto && setAuto(false)}
      onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (!typing && h > 0 && (w !== view.w || h !== view.h)) setView({ w, h }); }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: view.w, height: view.h }, photoSt]}>
        <Image source={{ uri }} style={{ width: view.w, height: view.h }} resizeMode="cover" />
      </Animated.View>
      <LinearGradient pointerEvents="none" colors={['rgba(7,6,12,0.78)', 'rgba(7,6,12,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: g.cy - g.r + 40 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(7,6,12,0)', 'rgba(7,6,12,0.95)']} style={{ position: 'absolute', left: 0, right: 0, top: panelTop - 60, bottom: 0 }} />
      <OlosBeam W={view.w} H={view.h} safeTop={ins.top} stage={items || error ? 'result' : 'scan'} active={focused} />

      {items && geo.labels.length > 0 && (
        <Animated.View key={geo.labels.map((l) => l.i).join()} entering={FadeIn.delay(260).duration(320)} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Svg pointerEvents="none" width={view.w} height={view.h} style={StyleSheet.absoluteFill}>
            {geo.labels.map((l) => { const it = items[l.i]; if (!it || (typing && it.food)) return null; 
              // à hauteur de l'aliment, le trait part du bord ; sinon du dessous ou du dessus de l'étiquette
              const level = l.anchor.y >= l.top && l.anchor.y <= l.top + LABEL.h, left = l.side === 'l';
              const x = level ? l.left + (left ? l.w : 0) : l.left + l.w * (left ? 0.8 : 0.2);
              const y = level ? l.top + LABEL.h / 2 : l.anchor.y > l.top ? l.top + LABEL.h : l.top;
              return (
              <React.Fragment key={it.key}>
                <Line x1={x} y1={y} x2={l.anchor.x} y2={l.anchor.y} stroke="rgba(12,10,20,0.62)" strokeWidth={4.5} strokeLinecap="round" />
                <Line x1={x} y1={y} x2={l.anchor.x} y2={l.anchor.y} stroke={it.food ? '#D9CBFF' : c.amber} strokeWidth={1.5} />
                <Circle cx={l.anchor.x} cy={l.anchor.y} r={5} fill="#FFFFFF" stroke={it.food ? c.accentSoft : c.amber} strokeWidth={2} />
              </React.Fragment>); })}
          </Svg>
          {geo.labels.map((l) => { const it = items[l.i]; if (!it || (typing && it.food)) return null; const doubt = !it.food || it.confidence < AUTO_ADD_CONFIDENCE; return (
            <Pressable key={it.key} accessibilityRole="button" accessibilityLabel={`${it.name}, ${it.grams} grammes. Modifier`} onPress={() => { hTap(); setPeek(false); setEdit(it.key); }}
              style={[st.label, { left: l.left, top: l.top, width: l.w, borderColor: edit === it.key ? c.accentSoft : doubt ? 'rgba(233,184,114,0.7)' : 'rgba(201,184,255,0.28)' }]}>
              <Text numberOfLines={1} style={st.labelName}>{shortName(it.name)}</Text>
              <Text numberOfLines={1} style={[st.labelQty, doubt && { color: c.amber }]}>{!it.food ? 'À préciser' : `${it.grams} g${doubt ? ' environ' : ''}`}</Text>
            </Pressable>); })}
        </Animated.View>)}

      <TopBar title={destText(slot, date)} onTitle={() => setMealSheet(true)} onClose={() => navigation.goBack()} />

      {!items && !error && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: g.cy + g.r + 34, alignItems: 'center', gap: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15 }}>Olos regarde ton assiette</Text><Dots />
        </View>)}

      {p && (
        <View style={{ position: 'absolute', left: 10, right: 10, bottom: Math.max(ins.bottom, 10) }}>
          <ErrorState error={error} style={{ backgroundColor: 'rgba(12,14,14,0.96)', marginBottom: 0 }} actions={[
            ...(isOfflineError(error) ? [{ title: 'Garder pour plus tard', onPress: keep }] : []),
            ...(p.kind === 'auth' ? [{ title: 'Se connecter', onPress: () => navigation.navigate('Connexion') }] : []),
            ...(p.kind === 'quota' ? [{ title: 'Garder la photo pour demain', onPress: keep }] : []),
            ...(['server', 'other', 'photo'].includes(p.kind) ? [{ title: 'Reprendre une photo', onPress: retake }] : []),
            { title: 'Saisir le repas à la main', onPress: () => navigation.navigate('Ajouter', { meal, date }), variant: 'secondary' as const },
          ]} />
        </View>)}

      {items && total && (
        <Animated.View entering={FadeInDown.duration(420).easing(Easing.out(Easing.cubic))} onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); if (!typing && Math.abs(h - panelH) > 2) setPanelH(h); }}
          pointerEvents={peek ? 'none' : 'auto'} style={[st.panel, { bottom: typing ? 8 : Math.max(ins.bottom, 10), maxHeight: view.h * (typing ? 0.5 : 0.56), opacity: peek ? 0 : 1 }]}>
          {!items.length ? (
            <View style={{ gap: 10 }}>
              <Text style={type.title}>Je ne vois pas d'aliment</Text>
              <Text style={type.footnote}>Rapproche-toi de l'assiette et évite les reflets.</Text>
              <Button title="Reprendre une photo" onPress={retake} />
              {!!base64 && <Button title="C'est un produit emballé" variant="secondary" onPress={() => navigation.navigate('Produit', { base64, uri, meal, date })} />}
              {rv && <Button title="Retirer cette photo" variant="plain" onPress={() => dropReview(rv.id)} />}
            </View>
          ) : cur ? (
            <ScrollView overScrollMode="never" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                <FoodBadge name={cur.name} size={40} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={type.headline}>{cur.name}</Text>
                  <Text numberOfLines={1} style={type.footnote}>{cur.food ? `${cur.food.name}, ${Math.round(kcalOf(cur))} kcal` : 'Introuvable dans la base'}</Text>
                </View>
              </View>
              {cur.food ? <PortionStepper key={cur.key} food={cur.food} grams={cur.grams} onChange={(grams) => patch(cur.key, { grams, confidence: 1 })} />
                : <Text style={[type.footnote, { marginVertical: 8 }]}>Dis à Olos ce que c'est, en une phrase, ou retire-le.</Text>}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <View style={{ flex: 1 }}><Button title="Retirer" variant="secondary" onPress={() => { setItems(items.filter((x) => x.key !== cur.key)); setEdit(null); }} /></View>
                <View style={{ flex: 1 }}>{cur.food ? <Button title="C'est bon" onPress={() => { patch(cur.key, { confidence: 1 }); setEdit(null); }} />
                  : <Button title="Préciser" onPress={() => { setEdit(null); setPhrase(`« ${cur.name} », c'est `); setTimeout(() => field.current?.focus(), 60); }} />}</View>
              </View>
            </ScrollView>
          ) : (<>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <Text style={nums.hero} accessibilityLabel={`${Math.round(total.kcal)} kilocalories`}>{Math.round(total.kcal)}<Text style={{ fontFamily: font.regular, fontSize: 14, color: c.mute }}> kcal</Text></Text>
              <View style={{ flexDirection: 'row', gap: 12, paddingBottom: 9 }}>
                {([['P', total.protein, c.accentSoft], ['G', total.carbs, c.amber], ['L', total.fat, c.coral]] as const).map(([k, v, col]) => (
                  <Text key={k} style={{ fontFamily: font.semi, fontSize: 14, color: c.text }}><Text style={{ color: col }}>{k} </Text>{Math.round(v)} g</Text>))}
              </View>
            </View>
            {!typing && missing > 0 && (
              <Pressable accessibilityRole="button" onPress={() => { hTap(); setPeek(true); }} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
                <Text style={{ color: c.amber, fontFamily: font.medium, fontSize: 13 }}>{missing === 1 ? 'Voir sur la photo l’aliment à préciser' : `Voir sur la photo les ${missing} aliments à préciser`}</Text>
              </Pressable>)}
            {!typing && (items.length > 0 || ask) && (
              <ScrollView overScrollMode="never" style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 10 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {ask && (
                  <Animated.View entering={FadeIn.duration(240)} style={st.ask}>
                    <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Avec quoi as-tu cuit {ask} ?</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Choice title="Rien" sub="0 kcal" onPress={() => { hTick(); setFatDone(true); }} />
                      {FATS.map((f) => { const food = foodById(f.id); return food ? <Choice key={f.id} title={f.label} sub={`+ ${Math.round(scale(food, f.grams).kcal)} kcal`} onPress={() => addFat(f)} /> : null; })}
                      <Choice title="Sauce" sub="à préciser" onPress={() => { setFatDone(true); setPhrase('Avec une sauce '); setTimeout(() => field.current?.focus(), 60); }} />
                    </View>
                  </Animated.View>)}
                {items.map((i) => (
                  <ItemRow key={i.key} item={i} highlight={edit === i.key} onExact={() => setEdit(i.key)}
                    onGrams={(grams) => patch(i.key, { grams, confidence: 1 })} onFood={(food) => patch(i.key, { food, confidence: 1 })}
                    onRemove={() => setItems((l) => l && l.filter((x) => x.key !== i.key))} />))}
              </ScrollView>)}
            {!!fixErr && <Text style={[type.footnote, { color: c.amber }]}>{fixErr}</Text>}
            <View style={st.field}>
              <TextInput ref={field} value={phrase} onChangeText={setPhrase} editable={!fixing} onSubmitEditing={fix} returnKeyType="send" placeholder={listening ? 'Je t’écoute…' : 'Corriger en une phrase'} placeholderTextColor={c.mute}
                accessibilityLabel="Corriger en une phrase" style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15, paddingVertical: 0, height: 46 }} />
              {fixing ? <View style={{ paddingHorizontal: 12 }}><Dots /></View> : (
                <Pressable accessibilityRole="button" accessibilityLabel={phrase && !listening ? 'Envoyer la correction' : listening ? 'Arrêter la dictée' : 'Dicter la correction'} onPress={() => { hTap(); phrase && !listening ? fix() : dictate(); }}
                  style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: listening || phrase ? c.light : 'rgba(155,123,255,0.26)' }}>
                  <Icon name={listening ? 'stop' : phrase ? 'up' : 'mic'} size={18} color={listening || phrase ? c.ink : c.text} />
                </Pressable>)}
            </View>
            {!typing && (
              <Pressable accessibilityRole="button" disabled={missing === items.length || fixing} onPress={() => { hTap(); commit(); }} style={({ pressed }) => [st.add, { opacity: missing === items.length || fixing ? 0.45 : pressed ? 0.88 : 1 }]}>
                {auto && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(155,123,255,0.42)' }, fillSt]} />}
                <Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 16 }}>{addTitle(slot)}</Text>
              </Pressable>)}
            {!typing && (auto || missing > 0) && (
              <Text style={[type.caption, { textAlign: 'center', color: missing ? c.amber : c.mute }]}>
                {auto ? "Ajout automatique. Touche l'écran pour garder la main." : missing === 1 ? '1 aliment à préciser ne sera pas compté.' : `${missing} aliments à préciser ne seront pas comptés.`}</Text>)}
          </>)}
        </Animated.View>)}

      {peek && (
        <Pressable accessibilityRole="button" onPress={() => { hTap(); setPeek(false); }} style={{ position: 'absolute', left: 24, right: 24, bottom: Math.max(ins.bottom, 10) + 8, height: 52, borderRadius: 26, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 16 }}>Revenir aux aliments</Text>
        </Pressable>)}

      {mealSheet && (
        <PhotoSheet title="Dans quel repas ?" onClose={() => setMealSheet(false)}>
          <ListGroup>{slots.map((x) => <ListRow key={x.id} label={x.name} value={x.id === meal ? 'Choisi' : undefined} onPress={() => { setPicked(x.id); setMealSheet(false); }} />)}</ListGroup>
        </PhotoSheet>)}
    </View>);
}

const Choice = ({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st.choice, pressed && { borderColor: c.accentSoft, backgroundColor: 'rgba(155,123,255,0.2)' }]}>
    <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>{title}</Text>
    <Text numberOfLines={1} style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}>{sub}</Text>
  </Pressable>);

const st = StyleSheet.create({
  label: { position: 'absolute', height: LABEL.h, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(12,14,14,0.86)', paddingHorizontal: 12, justifyContent: 'center' },
  labelName: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  labelQty: { color: c.accentSoft, fontFamily: font.medium, fontSize: 12.5, marginTop: 1 },
  panel: { position: 'absolute', left: 10, right: 10, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(201,184,255,0.22)', backgroundColor: 'rgba(12,11,17,0.97)', padding: 16, gap: 12 },
  ask: { borderRadius: 16, borderWidth: 1, borderColor: 'rgba(155,123,255,0.42)', backgroundColor: '#1D172C', padding: 14, gap: 12 },
  choice: { flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(9,8,12,0.6)', alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  field: { flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(9,8,12,0.7)', paddingLeft: 16, paddingRight: 4 },
  add: { height: 52, borderRadius: 14, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
