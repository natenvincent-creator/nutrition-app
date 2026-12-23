import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useStore } from '../store';
import Animated, { Easing, interpolate, runOnJS, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { SvgImage } from '../SvgImage';
import { Backdrop, Decor } from '../Backdrop';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, RadialGradient, Stop } from 'react-native-svg';
import { hSuccess } from '../haptics';
import { play } from './sounds';
import { font } from '../ui';
import { OlosArt } from './OlosArt';
import { useOlosAnchor } from './fluid';
import { useOrbActions } from './OrbContext';
import { SERRE_HOME_SVG, SERRE_HOME_SWAY } from '../scenes/serreHome';
import { Sway } from '../serrePages';
import { homeAnchor } from '../serreHome';
import { getPerch, usePerched } from './perch';

/**
 * Intro « L'éclat tombe, la serre naît » (validée par Nathan, planche Intro2).
 * Noir. Un éclat solaire tombe ; au choc, un flash dévoile la jungle. La comète de lumière trace la cloche,
 * le décor se pose, les plantes frémissent. L'éclat écrit HOLMOS, O-L-O-S restent allumées (nom caché).
 * Olos naît de l'éclat et file dans son coin ; la cloche est celle de l'accueil, qui apparaît sans coupure.
 * Première ouverture : ~10 s. Ensuite : version courte (~2,4 s), à partir de la naissance d'Olos.
 */
const END = 10;
const SHORT_FROM = 7.4;
const ORB = 96;
const DOME = 'M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406';
const DL = 860; // longueur approximative du contour de la cloche (unités du dessin)
const ARMS = [[105, 140], [150, 170], [240, 220], [285, 250]].map(([x0, cx]) => `M${x0} 406 L${x0} ${Math.round(264 - Math.abs(195 - x0) * 0.25)} C${x0} 184 ${cx} 114 195 98`);
const LETTERS = ['H', 'O', 'L', 'M', 'O', 'S'];
const KEEP = [1, 2, 4, 5];

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const cl = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const seg = (t: number, a: number, b: number) => { 'worklet'; return cl((t - a) / (b - a)); };
const E = (x: number) => { 'worklet'; return 1 - Math.pow(1 - x, 3); };

export function SplashSerre({ onDone }: { onDone: () => void }) {
  const { ready, settings } = useStore();
  if (!ready) return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#020203', zIndex: 100 }]} />;
  // Intro complète à chaque lancement ; version courte si l'option « Intro rapide » est active. Un toucher passe l'intro.
  return (
    <>
      <Intro short={!!settings.quickIntro} onDone={onDone} />
      <Pressable accessibilityLabel="Passer l'intro" onPress={onDone} style={[StyleSheet.absoluteFill, { zIndex: 101 }]} />
    </>);
}

function Intro({ short, onDone }: { short: boolean; onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const corner = useOlosAnchor();
  usePerched();
  const a = { ...corner, ...getPerch() }; // il finit là où l'accueil l'attend
  const { energize } = useOrbActions();
  const k = W / 390;
  const t = useSharedValue(short ? SHORT_FROM : 0);
  // La cloche est posée là où l'accueil la montrera (mesurée par l'accueil), pour enchaîner sans coupure.
  const [top, setTop] = useState(homeAnchor.y ?? H * 0.13);
  useEffect(() => { const id = setInterval(() => { if (homeAnchor.y != null) { setTop(homeAnchor.y); clearInterval(id); } }, 250); return () => clearInterval(id); }, []);
  const Y = (y: number) => top + (y - 80) * k;
  useEffect(() => {
    t.value = withTiming(END, { duration: (END - t.value) * 1000, easing: Easing.linear }, (fin) => { if (fin) { runOnJS(hSuccess)(); runOnJS(onDone)(); } });
  }, []);
  useAnimatedReaction(() => t.value > 1.25, (on, prev) => { if (on && !prev && !short) runOnJS(play)('splash'); });
  useAnimatedReaction(() => t.value > 9.1, (on, prev) => { if (on && !prev) runOnJS(energize)(); });
  const p = useDerivedValue(() => t.value / END);

  // 1. chute de l'éclat + flash au choc
  // natif : pas de transform en chaîne sur un groupe SVG (Reanimated la rejette et l'app plante) ; on anime une vue
  const fall = useAnimatedStyle(() => { const f = E(seg(t.value, 0.4, 1.4)); return { opacity: t.value < 3.7 ? 1 : 0, transform: [{ translateY: 154 * f * k }, { rotate: `${200 * f}deg` }] }; });
  const trail = useAnimatedProps(() => { const f = E(seg(t.value, 0.4, 1.4)), y = 80 + 154 * f; return { d: `M195 ${Math.max(80, y - 140 * (1 - seg(t.value, 1.2, 1.6)))} L195 ${y}`, strokeOpacity: 1 - seg(t.value, 1.4, 1.7) }; });
  const flash = useAnimatedProps(() => { const fl = seg(t.value, 1.4, 2.2); return { r: 10 + 300 * E(fl), opacity: fl > 0 && fl < 1 ? 1 - fl : 0 }; });
  // le monde : entrevu au flash, puis posé
  const world = useAnimatedStyle(() => ({ opacity: Math.max(Math.sin(Math.PI * seg(t.value, 1.4, 2.3)) * 0.55, E(seg(t.value, 3.4, 4.4))) }));
  // 2. la comète trace la cloche
  const frame = useAnimatedProps(() => ({ strokeDashoffset: DL * (1 - E(seg(t.value, 2.0, 3.5))), strokeOpacity: 1 - seg(t.value, 4.2, 4.8) }));
  const frameG = useAnimatedProps(() => ({ strokeDashoffset: DL * (1 - E(seg(t.value, 2.0, 3.5))), strokeOpacity: 0.35 * (1 - seg(t.value, 4.2, 4.8)) }));
  const head = useAnimatedProps(() => { const tr = E(seg(t.value, 2.0, 3.5)); return { strokeDashoffset: 26 - tr * DL, strokeOpacity: tr > 0 && tr < 1 ? 1 : 0 }; });
  const arm0 = useAnimatedProps(() => ({ strokeDashoffset: 400 * (1 - E(seg(t.value, 2.6, 3.6))), strokeOpacity: 0.5 * (1 - seg(t.value, 4.2, 4.8)) }));
  const arm1 = useAnimatedProps(() => ({ strokeDashoffset: 400 * (1 - E(seg(t.value, 2.75, 3.75))), strokeOpacity: 0.5 * (1 - seg(t.value, 4.2, 4.8)) }));
  const arm2 = useAnimatedProps(() => ({ strokeDashoffset: 400 * (1 - E(seg(t.value, 2.9, 3.9))), strokeOpacity: 0.5 * (1 - seg(t.value, 4.2, 4.8)) }));
  const arm3 = useAnimatedProps(() => ({ strokeDashoffset: 400 * (1 - E(seg(t.value, 3.05, 4.05))), strokeOpacity: 0.5 * (1 - seg(t.value, 4.2, 4.8)) }));
  const arms = [arm0, arm1, arm2, arm3];
  // 3. le nom écrit par l'éclat
  const [row, setRow] = useState({ x: 0, w: 0 });
  const spark = useAnimatedStyle(() => { const wr = seg(t.value, 4.6, 6.2); return { opacity: !short && wr > 0 && wr < 1 ? 1 : 0, transform: [{ translateX: row.x + row.w * E(wr) - 4 }, { rotate: `${45 + 360 * wr}deg` }] }; });
  const name = useAnimatedStyle(() => ({ opacity: short ? 0 : 1 - seg(t.value, 9.0, 9.4) }));
  const tag = useAnimatedStyle(() => ({ opacity: short ? 0 : seg(t.value, 6.2, 6.8) * (1 - seg(t.value, 9.0, 9.4)) }));
  // 4. Olos naît de l'éclat et file dans son coin
  const sx = W / 2, sy = Y(234);
  const orb = useAnimatedStyle(() => {
    const born = seg(t.value, 7.8, 8.4), go = E(seg(t.value, 8.5, 9.4));
    const x = sx + (a.cx - sx) * go, y = sy + (a.cy - sy) * go - 120 * Math.sin(Math.PI * go);
    const s = (0.3 + 0.7 * E(born)) * (1 - (1 - a.size / ORB) * go);
    return { opacity: born * (1 - seg(t.value, 9.75, 9.95)), transform: [{ translateX: x - ORB / 2 }, { translateY: y - ORB / 2 }, { scale: s }] };
  });
  // 5. le noir s'efface : l'accueil est déjà là, autour de la même cloche
  const root = useAnimatedStyle(() => ({ opacity: 1 - seg(t.value, 9.3, 10) }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100 }, root]} pointerEvents="auto">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#020203' }]} />
      {/* le monde entier, comme sur l'accueil : fond et jungle jusqu'en haut de l'écran, la cloche posée dessus */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, world]}>
        <Backdrop />
        <Decor route="Accueil" />
        <View style={{ position: 'absolute', left: 0, top, width: W, height: 764 * k }}>
          <SvgImage xml={SERRE_HOME_SVG} width={W} height={764 * k} />
          <Sway items={SERRE_HOME_SWAY} k={k} y0={80} v={p} at={3.6 / END} />
        </View>
      </Animated.View>
      <Svg pointerEvents="none" width={W} height={764 * k} viewBox="0 80 390 764" style={{ position: 'absolute', left: 0, top }}>
        <Defs>
          <SvgLinear id="itrail" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#9B7BFF" stopOpacity={0} /><Stop offset="1" stopColor="#FFF4DE" /></SvgLinear>
          <RadialGradient id="iflash"><Stop offset="0" stopColor="#FFF6E4" stopOpacity={0.95} /><Stop offset="0.3" stopColor="#C9B8FF" stopOpacity={0.5} /><Stop offset="1" stopColor="#9B7BFF" stopOpacity={0} /></RadialGradient>
        </Defs>
        <APath d={DOME} fill="none" stroke="#9B7BFF" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${DL} ${DL}`} animatedProps={frameG} />
        <APath d={DOME} fill="none" stroke="#FFF1DA" strokeWidth={2} strokeLinecap="round" strokeDasharray={`${DL} ${DL}`} animatedProps={frame} />
        {ARMS.map((d, i) => <APath key={i} d={d} fill="none" stroke="#E9E2FF" strokeWidth={1} strokeDasharray="400 400" animatedProps={arms[i]} />)}
        <APath d={DOME} fill="none" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" strokeDasharray={`26 ${DL + 26}`} animatedProps={head} />
        {!short && <APath d="M195 80 L195 80" stroke="url(#itrail)" strokeWidth={3} strokeLinecap="round" animatedProps={trail} />}
        {/* l'éclat qui tombe est dessiné hors de ce SVG (vue animée, plus bas) */}
        <ACircle cx={195} cy={234} fill="url(#iflash)" animatedProps={flash} />
      </Svg>
      {!short && (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 40 * k, top: Y(80) - 40 * k, width: 80 * k, height: 80 * k }, fall]}>
          <Svg width={80 * k} height={80 * k} viewBox="-40 -40 80 80">
            <Circle r={40} fill="#C9B8FF" opacity={0.25} />
            <Path d="M0 -34 L13 -8 L9 22 L0 34 L-10 20 L-13 -6Z" fill="#7C5CE6" /><Path d="M0 -34 L13 -8 L0 0Z" fill="#E9E2FF" /><Path d="M0 -34 L-13 -6 L0 0Z" fill="#B9A3FF" />
            <Path d="M13 -8 L9 22 L0 0Z" fill="#6A4BD6" /><Path d="M0 0 L9 22 L0 34 L-10 20Z" fill="#5B3BCF" />
          </Svg>
        </Animated.View>)}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: Y(560) }, name]}>
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row' }} onLayout={(e) => setRow({ x: (W - e.nativeEvent.layout.width) / 2, w: e.nativeEvent.layout.width })}>
            {LETTERS.map((l, i) => <Letter key={i} l={l} i={i} t={t} />)}
          </View>
        </View>
        <Animated.Text style={[{ textAlign: 'center', marginTop: 10, fontFamily: font.regular, fontSize: 10.5, letterSpacing: 3.6, color: '#A99BD6' }, tag]}>NUTRITION · PERFORMANCE</Animated.Text>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 26, width: 9, height: 9, borderRadius: 2, backgroundColor: '#FFFAF0', shadowColor: '#FFD9A0', shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }, spark]} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: ORB, height: ORB }, orb]}>
        <OlosArt size={ORB} />
      </Animated.View>
    </Animated.View>);
}

function Letter({ l, i, t }: { l: string; i: number; t: any }) {
  const keep = KEEP.includes(i);
  const st = useAnimatedStyle(() => {
    const lt = seg(t.value, 4.6 + i * 0.27, 4.9 + i * 0.27), off = keep ? 0 : seg(t.value, 7.0, 7.8);
    return { opacity: lt * (1 - off * 0.88) };
  });
  // la lueur des lettres d'OLOS : une copie à ombre fixe dont seule l'opacité s'anime (pas de textShadow animé en natif)
  const glow = useAnimatedStyle(() => ({ opacity: keep ? seg(t.value, 7.0, 7.8) : 0 }));
  const base = { fontFamily: font.display, fontSize: 46, letterSpacing: 8, color: '#EDE6FF' } as const;
  return (
    <View>
      <Animated.Text style={[base, st]}>{l}</Animated.Text>
      {keep && <Animated.Text style={[base, { position: 'absolute', left: 0, top: 0, textShadowColor: 'rgba(201,184,255,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 18 }, glow]}>{l}</Animated.Text>}
    </View>);
}
