import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, BounceInUp, FadeIn, FadeInDown, FadeInRight, FadeOutLeft, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Constellation } from '../Constellation';
import { OlosArt } from '../orb/OlosArt';
import { welcomeOlos } from '../orb/intro/gate';
import { Icon } from '../icons';
import { hTap } from '../haptics';
import { LEGAL_WEB, SUPPORT_EMAIL } from '../legal';
import { c, font } from '../ui';

type IconName = React.ComponentProps<typeof Icon>['name'];

const DO: [IconName, string, string][] = [
  ['barcode', 'Noter un repas en quelques secondes', 'Scan de code-barres, photo, voix ou recherche.'],
  ['dumbbell', 'Suivre tes séances', 'Séance guidée, charges, repos, historique.'],
  ['chart', 'Garder un œil sur ta progression', 'Poids, tendance, bilan de la semaine.'],
  ['sparkle', 'Olos, ton assistant', 'Il répond à tes questions sur tes données.'],
];
const SOURCES: [string, string][] = [
  ['Aliments', 'Ciqual (Anses)'], ['Produits', 'Open Food Facts'], ['Besoins au repos', 'Mifflin-St Jeor'],
  ['Dépense à l’effort', 'Compendium MET'], ['Perte de poids', '1 % du poids par semaine max'],
];

/**
 * Premier lancement : quatre écrans sobres (ce qu'est Holmos, ce qu'on y fait, d'où viennent les chiffres,
 * pas une application médicale), puis le questionnaire. Fond uni, cartes pleines : même langage que les pages de l'app.
 */
/** Un petit Olos qui descend le long des lignes : il se pose sur chacune quand elle arrive. */
function Follower({ rows, ready }: { rows: React.MutableRefObject<number[]>; ready: boolean }) {
  const y = useSharedValue(-30), o = useSharedValue(0);
  useEffect(() => {
    const ys = rows.current; if (!ready || ys.length < DO.length) return;
    y.value = ys[0]; o.value = withDelay(150, withTiming(1, { duration: 250 }));
    y.value = withDelay(260, withSequence(...ys.map((v, k) => withDelay(k ? 200 : 0, withSpring(v, { damping: 9, stiffness: 160 })))));
    o.value = withDelay(260 + DO.length * 520 + 400, withTiming(0, { duration: 400 }));
  }, [ready]);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value - 14 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -6, top: 8, zIndex: 3 }, a]}><OlosArt size={30} /></Animated.View>;
}

/** Un trait de lumière qui descend la liste des sources une fois, au moment où elles s'affichent. */
function Beam() {
  const y = useSharedValue(0), o = useSharedValue(0);
  useEffect(() => { o.value = withDelay(700, withTiming(1, { duration: 200 })); y.value = withDelay(700, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) })); o.value = withDelay(2200, withTiming(0, { duration: 300 })); }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value * 250 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 34 }, a]}><LinearGradient colors={['rgba(190,170,255,0)', 'rgba(220,208,255,0.35)']} style={{ flex: 1 }} /><View style={{ height: 1.5, backgroundColor: 'rgba(255,255,255,0.8)' }} /></Animated.View>;
}

export default function OlosPresentation({ onDone }: { onDone: () => void }) {
  const ins = useSafeAreaInsets();
  const [i, setI] = useState(0);
  // Retour Android : écran précédent de la présentation, pas de sortie de l'appli.
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => { if (i > 0) { setI(i - 1); return true; } return false; }); return () => b.remove(); }, [i]);
  const olos = useRef<any>(null);
  useEffect(() => { welcomeOlos.measure = (cb) => olos.current?.measureInWindow((x: number, y: number, w: number) => { if (w > 0) cb(x, y, w); }); return () => { welcomeOlos.measure = undefined; }; }, []);
  const rows = useRef<number[]>([]), [ready, setReady] = useState(false);
  const last = i === 3;
  const next = () => { hTap(); last ? onDone() : setI(i + 1); };
  const legal = () => { if (LEGAL_WEB) Linking.openURL(LEGAL_WEB).catch(() => {}); };
  return (
    <View style={[StyleSheet.absoluteFill, st.root, { paddingTop: ins.top + 14, paddingBottom: ins.bottom + 18 }]}>
      <View style={st.dots}>{[0, 1, 2, 3].map((k) => <View key={k} style={[st.dot, k <= i && st.dotOn]} />)}</View>
      <Animated.View key={i} entering={FadeInRight.duration(340).easing(Easing.out(Easing.cubic))} exiting={FadeOutLeft.duration(160)} style={{ flex: 1 }}>
        {i === 0 && <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center', marginBottom: 18 }}><View ref={olos} collapsable={false}><Animated.View entering={BounceInUp.delay(120).duration(900)}><OlosArt size={120} /></Animated.View></View></View>
          <Animated.View entering={FadeInDown.delay(500).duration(420)} style={st.bubble}><Text style={st.bubbleT}>Moi, c’est Olos. Je t’accompagne.</Text></Animated.View>
          <Text style={st.title}>Bienvenue dans Holmos</Text>
          <Text style={st.sub}>Une application pour suivre ton alimentation, tes séances et ton poids, que tu veuilles prendre, perdre ou garder du poids.</Text>
        </View>}
        {i === 1 && <View style={{ flex: 1 }}>
          <Text style={[st.title, { marginTop: 18 }]}>Ce que tu peux faire</Text>
          <View style={[st.card, { marginTop: 20 }]}>
            <Follower rows={rows} ready={ready} />
            {DO.map(([ic, t, d], k) => (
              <Animated.View key={t} onLayout={(e) => { rows.current[k] = e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2; if (rows.current.filter((q) => q != null).length === DO.length) setReady(true); }} entering={FadeInRight.delay(260 + k * 320).duration(380)} style={[st.li, k > 0 && st.liLine]}>
                <View style={st.ic}>
                  <Animated.View entering={FadeIn.delay(420 + k * 320).duration(500)} style={[StyleSheet.absoluteFill, st.icLit]} />
                  <Icon name={ic} size={19} color={c.accentSoft} />
                </View>
                <View style={{ flex: 1 }}><Text style={st.liT}>{t}</Text><Text style={st.liD}>{d}</Text></View>
              </Animated.View>))}
          </View>
          <Constellation step={i} total={4} />
        </View>}
        {i === 2 && <View style={{ flex: 1 }}>
          <Text style={[st.title, { marginTop: 18 }]}>D’où viennent les chiffres</Text>
          <Text style={[st.sub, { marginTop: 8 }]}>Rien n’est inventé. Voici les sources.</Text>
          <View style={[st.card, { marginTop: 18, overflow: 'hidden' }]}>
            {SOURCES.map(([a, b], k) => (
              <Animated.View key={a} entering={FadeInRight.delay(200 + k * 260).duration(340)} style={[st.src, k > 0 && st.liLine]}>
                <Text style={st.srcA}>{a}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
                  <Text style={st.srcB}>{b}</Text>
                  <Animated.View entering={FadeIn.delay(900 + k * 300).duration(300)}><Icon name="check" size={14} color={c.accentSoft} stroke={3} /></Animated.View>
                </View>
              </Animated.View>))}
            <Beam />
          </View>
          <Text style={[st.sub, { fontSize: 13, marginTop: 10 }]}>Le détail reste dans Mon compte, Sources des données.</Text>
          <View style={[st.card, { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <OlosArt size={34} />
            <View style={{ flex: 1 }}><Text style={st.liT}>Créé par Nathan</Text><Text style={st.liD}>Contact : {SUPPORT_EMAIL}</Text></View>
          </View>
          <Constellation step={i} total={4} />
        </View>}
        {i === 3 && <View style={{ flex: 1 }}>
          <Animated.View entering={FadeIn.delay(150).duration(500)} style={{ alignItems: 'center', marginTop: 6 }}><OlosArt size={64} /></Animated.View>
          <Text style={[st.title, { marginTop: 10 }]}>Pas une application médicale</Text>
          <View style={[st.card, { marginTop: 20 }]}>
            <Text style={st.body}>Holmos donne des <Text style={{ color: c.text, fontFamily: font.semi }}>estimations</Text> pour t’aider à t’organiser. Il ne pose aucun diagnostic et ne remplace pas un professionnel de santé.</Text>
            <Text style={[st.body, { marginTop: 12 }]}>Les valeurs peuvent varier de 10 à 30 %. Olos est une intelligence artificielle : il peut se tromper.</Text>
          </View>
          <Text style={[st.sub, { fontSize: 13, marginTop: 12 }]}>Avant de changer fortement ton alimentation, ou en cas de maladie, de grossesse ou de traitement, parles-en à un professionnel de santé.</Text>
          {LEGAL_WEB ? <Pressable onPress={legal} hitSlop={8} style={{ marginTop: 14 }}><Text style={st.link}>Avertissement santé et confidentialité</Text></Pressable> : null}
          <Constellation step={i} total={4} />
        </View>}
      </Animated.View>
      <Animated.View entering={FadeIn.delay(200)}>
        <Pressable accessibilityRole="button" onPress={next} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
          <Text style={st.btnT}>{last ? 'Commencer' : 'Suivant'}</Text>
        </Pressable>
        {!last ? <Pressable onPress={() => { hTap(); setI(3); }} hitSlop={8} style={{ paddingTop: 14 }}><Text style={st.skip}>Passer</Text></Pressable>
          : <Text style={st.skip}>Deux minutes pour calculer ton plan</Text>}
      </Animated.View>
    </View>);
}

const st = StyleSheet.create({
  root: { backgroundColor: c.bg, zIndex: 60, paddingHorizontal: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  dotOn: { backgroundColor: c.accentSoft },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 37, color: c.text, letterSpacing: -0.4 },
  sub: { fontFamily: font.regular, fontSize: 15.5, lineHeight: 23, color: c.mute, marginTop: 12 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: '#CFCBDC' },
  card: { backgroundColor: '#15131B', borderRadius: 20, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14, paddingVertical: 8 },
  li: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 12 },
  liLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
  icLit: { borderRadius: 12, backgroundColor: 'rgba(139,92,246,0.28)' },
  bubble: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(214,206,238,0.28)', backgroundColor: 'rgba(16,13,27,0.9)', marginBottom: 26 },
  bubbleT: { fontFamily: font.regular, fontSize: 14.5, color: c.text },
  ic: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  liT: { fontFamily: font.semi, fontSize: 15, color: c.text },
  liD: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: c.mute, marginTop: 2 },
  src: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12 },
  srcA: { fontFamily: font.medium, fontSize: 14.5, color: c.text },
  srcB: { fontFamily: font.regular, fontSize: 13.5, color: c.mute, flexShrink: 1, textAlign: 'right' },
  link: { fontFamily: font.medium, fontSize: 13.5, color: c.accentSoft },
  btn: { height: 54, borderRadius: 16, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
  btnT: { fontFamily: font.semi, fontSize: 16, color: c.ink },
  skip: { textAlign: 'center', fontFamily: font.regular, fontSize: 13.5, color: c.mute },
});
