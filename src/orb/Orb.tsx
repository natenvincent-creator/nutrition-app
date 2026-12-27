import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
// Toucher géré par le gestionnaire de gestes natif : il suit Olos même quand il se déplace par transformation pure.
import { Pressable } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, runOnJS, runOnUI, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { INPUT_ROUTES, useEnergy, useOrb } from './OrbContext';
import { OlosArt } from './OlosArt';
import Svg, { Defs, Ellipse, LinearGradient as SvgLG, Path, RadialGradient as SvgRG, Stop } from 'react-native-svg';
import { OLOS_SIZE, FluidTarget, currentTargets, measureTarget, useOlosAnchor } from './fluid';
import { tapLine } from '../services/coach';
import { talk } from './talk';
import { getPerch, onPerch, traceOf, usePerched } from './perch';
import { useViePlaying, viePlaying } from '../vie/activite';
import { placeOf, setFlying, setLanded, useLanded, usePresence } from '../vie/relais';
import { perf } from '../perf';
import { useIntroDone } from './intro/gate';
import { hTap, hWarn } from '../haptics';
import { c, font } from '../ui';
import { kb } from '../keyboard';
import { LinearGradient } from 'expo-linear-gradient';

export { OLOS_SIZE, useOlosAnchor };
const COACH_ROUTES = ['Sport', 'Séance', 'Cardio', 'SportProgramme', 'SportEditeur', 'SportRelecture', 'SportPretes', 'SportComplet', 'Amis', 'AmisInviter', 'SportPrete', 'SportBiblio', 'SportExercice', 'SportLive', 'SportBilan', 'SportNouvelExo', 'SportRecup', 'SportMuscle', 'SportCycle', 'SportCourbe', 'SportRoutine', 'SportHistorique', 'Carnet', 'SeanceIA'];
const WANDER_ROUTES = ['Accueil', 'Journal', 'Sport', 'Progrès'];
/** Pages où Olos est déjà dans la scène (il éclaire l'assiette ou le produit) : pas de second Olos dans le coin. */
const ON_STAGE = ['Photo', 'Analyse', 'Produit', 'Recette', 'Cuisiner', 'Frigo', 'Connexion', 'MotDePasse'];
export const TAB_ROUTES = ['Accueil', 'Journal', 'Produits', 'Photo', 'Sport', 'Progrès'];
/** Hauteur de la barre d'onglets (au-dessus de laquelle Olos se tient sur les onglets). */
export const DOCK_DROP = 58;
const BUBBLE_W = 230;
/** Zone réservée : la bulle s'affiche toujours à droite d'Olos, juste au-dessus de la barre d'onglets, jamais sur le contenu. */
const BUBBLE_ZONE = true;

/**
 * Olos : coach IA et source d'énergie de l'appli.
 * Chez lui en bas à gauche. Il est vivant : il flotte, part expliquer un élément de la page (ou s'y promène
 * de temps en temps), puis revient. On ne peut jamais le déplacer soi-même : seulement le toucher pour qu'il parle.
 */
export function Olos() {
  const { mood, progress, route, message, say, px, py, near, msgId } = useOrb();
  const energy = useEnergy();
  const a0 = useOlosAnchor();
  // Pages sans barre d'onglets : Olos descend dans le coin (dans le « dock » du bas de page) au lieu de flotter au-dessus du contenu.
  const docked = !TAB_ROUTES.includes(route);
  const a = React.useMemo(() => (docked ? { ...a0, top: a0.top + DOCK_DROP, cy: a0.cy + DOCK_DROP } : a0), [a0.top, a0.W, a0.H, docked]);
  const drop = useSharedValue(docked ? DOCK_DROP : 0); // le socle ; Olos, lui, y va en volant (voir useVoyage)
  useEffect(() => { drop.value = withTiming(docked ? DOCK_DROP : 0, { duration: 260, easing: Easing.out(Easing.cubic) }); }, [docked]);
  const compact = INPUT_ROUTES.includes(route) || route === 'Profil';
  const coach = COACH_ROUTES.includes(route);
  const merchant = route === 'SportSuppl';
  const flash = useSharedValue(0);
  const pop = useSharedValue(1);
  const tx = useSharedValue(0), ty = useSharedValue(0), tilt = useSharedValue(0);
  const away = useRef(false);
  const wasCoach = useRef(false);
  // Où se trouvera Olos (centre, en coordonnées écran) : la bulle s'y accroche et reste toujours entière dans l'écran.
  const [spot, setSpot] = useState<{ cx: number; cy: number } | null>(null);
  const [bh, setBh] = useState(60);

  // dessiné dans la page ; ailleurs que sur l'accueil (qui affiche ses messages), il revient dans son coin pour parler
  const perched = usePerched() === route && (route === 'Accueil' || !message);
  useEffect(() => { const p = perched ? getPerch() : null; px.value = p?.cx ?? a.cx; py.value = p?.cy ?? a.cy; }, [a.cx, a.cy, perched]);

  const stage = ON_STAGE.includes(route), landed = useLanded() === route && perched;
  const vol = useVoyage({ perched, route, stage, cx: a0.cx, cy: a0.cy, low: docked ? DOCK_DROP : 0, H: a0.H });
  // il part se poser dans la page : sa petite promenade en cours se fond dans le trajet
  useEffect(() => { if (!perched) return; away.current = false; setSpot(null); tx.value = withTiming(0, { duration: 300 }); ty.value = withTiming(0, { duration: 300 }); }, [perched]);
  const inPage = useRef(false); inPage.current = perched || stage;

  // Déplacement vivant : départ un peu tassé, trajet en arc, léger penché dans le sens du mouvement.
  const fly = (dx: number, dy: number, speed = 1) => {
    const d = Math.hypot(dx - tx.value, dy - ty.value);
    const dur = Math.max(520, Math.min(1300, d * 2.1)) / speed;
    const dir = Math.sign(dx - tx.value) || 1;
    tx.value = withTiming(dx, { duration: dur, easing: Easing.inOut(Easing.cubic) });
    ty.value = withTiming(dy, { duration: dur * 0.92, easing: Easing.bezier(0.5, 0, 0.2, 1) });
    tilt.value = withSequence(withTiming(dir * 9, { duration: dur * 0.35 }), withTiming(-dir * 3, { duration: dur * 0.45 }), withTiming(0, { duration: 260 }));
    pop.value = withSequence(withTiming(0.9, { duration: 110 }), withTiming(1.04, { duration: dur * 0.5 }), withTiming(1, { duration: 300, easing: Easing.out(Easing.back(2)) }));
    px.value = a.cx + dx; py.value = a.cy + dy;
  };
  const home = () => { setSpot(null); if (!away.current) return; away.current = false; fly(0, 0); };
  // Va se placer à côté d'un élément ; la bulle se met là où il y a de la place.
  const visit = (t: FluidTarget) => {
    const cx = Math.max(52, Math.min(a.W - 52, t.x + t.w - 34));
    const cy = Math.max(a.safeTop + 120, Math.min(a.cy, t.y + 4));
    away.current = true;
    fly(cx - a.cx, cy - a.cy);
    setSpot({ cx, cy });
  };

  // Quand il a quelque chose à dire sur un élément, il y va ; il rentre quand la bulle disparaît.
  useEffect(() => {
    // La bulle vit dans la zone réservée, à côté d'Olos chez lui : il ne part plus se poser sur un élément
    // (sa bulle cachait des chiffres). L'élément dont il parle reste visible.
    if (!message || !near || compact || BUBBLE_ZONE) { home(); return; }
    let live = true;
    (async () => {
      const t = typeof near === 'string' ? currentTargets().find((x) => x.key === near) : near;
      const m = t ? await measureTarget(t) : null;
      if (live && m && m.y < a.H - 60 && m.y + m.h > 60) visit(m);
    })();
    return () => { live = false; };
  }, [msgId, message == null]);

  // De temps en temps, de lui-même : il part expliquer un élément de la page, ou fait juste un petit tour.
  useEffect(() => {
    if (compact || !WANDER_ROUTES.includes(route)) return;
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(async () => {
        if (!away.current && !inPage.current && !viePlaying()) {
          const hints = currentTargets().filter((x) => x.hint);
          if (hints.length && Math.random() < 0.65) {
            const ask = hints.find((x) => x.key === 'ask'); // le bouton « Demander à Olos » : visite privilégiée
            const t = await measureTarget(ask && Math.random() < 0.4 ? ask : hints[Math.floor(Math.random() * hints.length)]);
            if (t && t.y > 60 && t.y < a.H - 140 && t.hint) say(t.hint, 'tap', t);
          } else {
            // petit tour sans parler : il monte un peu, regarde, et revient
            away.current = true;
            fly(40 + Math.random() * (a.W - 180), -(120 + Math.random() * 200), 0.8);
            setTimeout(home, 2600);
          }
        }
        loop();
      }, 32000 + Math.random() * 38000);
    };
    loop();
    return () => clearTimeout(timer);
  }, [route, compact]);

  // Changement d'écran : il rentre chez lui, s'illumine et libère le fluide.
  useEffect(() => {
    if (!energy) return;
    setSpot(null);
    if (away.current) { away.current = false; tx.value = withTiming(0, { duration: 300 }); ty.value = withTiming(0, { duration: 300 }); px.value = a.cx; py.value = a.cy; }
    flash.value = withSequence(withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 650, easing: Easing.inOut(Easing.quad) }));
    pop.value = withSequence(withTiming(1.16, { duration: 150 }), withTiming(0.94, { duration: 140 }), withTiming(1, { duration: 420, easing: Easing.out(Easing.back(2)) }));
  }, [energy]);
  useEffect(() => {
    if (coach && !wasCoach.current && route === 'Sport') say('Bandana serré. On va chercher la séance.', 'ok');
    wasCoach.current = coach;
  }, [coach, route]);

  const tap = () => {
    hTap(); if (mood !== 'ok') hWarn();
    flash.value = withSequence(withTiming(0.8, { duration: 120 }), withTiming(0, { duration: 700 }));
    pop.value = withSequence(withTiming(0.92, { duration: 90 }), withTiming(1, { duration: 400, easing: Easing.out(Easing.back(3)) }));
    if (route === 'Olos') return;
    if (mood === 'ok') talk.open(); else { say(tapLine(mood, progress > 1), 'warn'); setTimeout(() => talk.open(), 1400); }
  };
  // Clavier ouvert : Olos reste visible, plus petit, posé juste au-dessus du clavier côté droit (il ne disparaît jamais).
  const homeBottom = a0.H - (a0.top + a0.size);
  const dockX = a.W - a.left - a.size * 0.55 - 12;
  const move = useAnimatedStyle(() => {
    const k = Math.min(1, kb.value / 80);
    return { transform: [{ translateX: vol.x.value + tx.value + (dockX - a.size * 0.225) * k }, { translateY: vol.y.value * (1 - k) + ty.value - kb.value + (homeBottom - 10 + a.size * 0.225) * k }] };
  });
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, kb.value / 80);
    return { transform: [{ rotate: `${tilt.value + vol.lean.value}deg` }, { scale: pop.value * vol.s.value * (1 - 0.45 * k) }] };
  });
  const baseLift = useAnimatedStyle(() => {
    const k = Math.min(1, kb.value / 80);
    return { opacity: (1 - k) * vol.nest.value, transform: [{ translateY: drop.value * (1 - k) - kb.value + (homeBottom - 10) * k }] };
  });

  const o = spot ?? { cx: a.cx, cy: a.cy };
  // Zone réservée : à droite d'Olos, centrée sur lui, toute la largeur restante (au-dessus de la barre d'onglets).
  const zoneLeft = a.left + a.size - 6;
  const bw = BUBBLE_ZONE ? a.W - zoneLeft - 12 : Math.min(BUBBLE_W, a.W - 20);
  const bLeft = BUBBLE_ZONE ? zoneLeft : Math.max(10, Math.min(a.W - bw - 10, o.cx - 26));
  const above = o.cy - 40 - bh;
  const bTop = BUBBLE_ZONE ? Math.min(a.cy - bh / 2, a.top + a.size - bh - 4) : above >= a.safeTop + 8 ? above : o.cy + 44;
  // dessiné dans la page : Olos du coin reste monté mais caché et figé (le recréer à chaque changement de page coûtait un canevas neuf)
  // en scène (il s'ennuie, il vient te voir) : son dessin habituel se cache le temps de la scène
  const acting = useViePlaying(), there = usePresence(), hidden = landed || stage || acting;
  return (
    <Animated.View pointerEvents={hidden ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, { zIndex: 40 }, vol.seen]}>
    <Animated.View pointerEvents="none" style={[st0.base, { left: a0.cx - 34, top: a0.top + OLOS_SIZE * 0.76 }, baseLift]}><OlosBase /></Animated.View>
    <Animated.View pointerEvents="box-none" style={[st0.wrap, { left: a0.left, top: a0.top, width: a0.size, height: a0.size }, move]}>
      <Animated.View style={[{ width: a.size, height: a.size }, st]}>
        <Animated.View style={there}><OlosArt size={a.size} mood={mood} bandana={coach} hat={merchant} flash={flash} paused={hidden} /></Animated.View>
      </Animated.View>
      <Pressable onPress={tap} accessibilityLabel="Parler à Olos" style={st0.hit} />
    </Animated.View>
    {!hidden && !perched && message && !compact && BUBBLE_ZONE && (
      // Zone réservée : pendant qu'Olos parle, le bas de la page s'estompe derrière lui (rien de lisible n'est recouvert).
      <Animated.View key={`z${msgId}`} entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: a.top - 28, height: a.size + 30, zIndex: 38 }}>
        <LinearGradient colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.9)', 'rgba(9,8,12,0.9)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>)}
    {!hidden && !perched && message && !compact && (
      <Animated.View key={msgId} entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} pointerEvents="none"
        onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); if (Math.abs(h - bh) > 2) setBh(h); }}
        style={[st0.bubble, { left: bLeft, top: bTop, width: bw }]}>
        <Text style={st0.bubbleText}>{message}</Text>
      </Animated.View>)}
    </Animated.View>
  );
}
const st0 = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 40 },
  hit: { position: 'absolute', left: 18, top: 22, width: 56, height: 60, borderRadius: 28 },
  base: { position: 'absolute', width: 68, height: 22, zIndex: 39 },
  bubble: { position: 'absolute', zIndex: 41, backgroundColor: 'rgba(18,14,28,0.96)', borderRadius: 14, borderBottomLeftRadius: 4, paddingVertical: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(167,139,250,0.45)', shadowColor: c.accent, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  bubbleText: { color: c.text, fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
});

/** Le socle d'Olos : un arc de lumière discret sous lui, chez lui en bas à gauche. Il le quitte pour se promener et y revient. */
function OlosBase() {
  return (
    <Svg width={68} height={22}>
      <Defs>
        <SvgRG id="bg" cx="50%" cy="40%" rx="50%" ry="50%"><Stop offset="0" stopColor="#A78BFA" stopOpacity={0.35} /><Stop offset="1" stopColor="#A78BFA" stopOpacity={0} /></SvgRG>
        <SvgLG id="bl" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#C4B5FD" stopOpacity={0} /><Stop offset="0.5" stopColor="#E9DDFF" stopOpacity={0.9} /><Stop offset="1" stopColor="#C4B5FD" stopOpacity={0} /></SvgLG>
      </Defs>
      <Ellipse cx={34} cy={8} rx={30} ry={7} fill="url(#bg)" />
      <Path d="M6 8 A28 7 0 0 0 62 8" stroke="url(#bl)" strokeWidth={1.6} fill="none" />
      <Path d="M14 8 A20 4.5 0 0 0 54 8" stroke="#A78BFA" strokeOpacity={0.35} strokeWidth={1} fill="none" />
    </Svg>);
}

const SOFT = Easing.bezier(0.45, 0, 0.15, 1);
type Box = { x: number; y: number; s: number };
/**
 * Le voyage d'Olos entre ses places (son coin, son perchoir dans une page, un autre perchoir). Un seul dessin voyage, celui du
 * coin, par transformations pures : rien n'est créé ni redessiné en plus. À l'arrivée, le dessin de la page prend le relais
 * dans la même pose. Les places sont exprimées en écart avec le coin (centre du cadre) et en échelle.
 */
function useVoyage({ perched, route, stage, cx, cy, low, H }: { perched: boolean; route: string; stage: boolean; cx: number; cy: number; low: number; H: number }) {
  const introDone = useIntroDone();
  // départ, arrivée, avancement (0 à 1) : l'arrivée peut bouger en route si la page défile
  const fx = useSharedValue(0), fy = useSharedValue(low), fs = useSharedValue(1), gx = useSharedValue(0), gy = useSharedValue(low), gs = useSharedValue(1), q = useSharedValue(1);
  const x = useDerivedValue(() => { return fx.value + (gx.value - fx.value) * q.value; }), s = useDerivedValue(() => { return fs.value + (gs.value - fs.value) * q.value; });
  // en arc : il prend un peu de hauteur au milieu du trajet
  const arc = useSharedValue(0), y = useDerivedValue(() => { return fy.value + (gy.value - fy.value) * q.value - Math.sin(Math.PI * q.value) * arc.value; });
  const lean = useSharedValue(0), nest = useSharedValue(1), show = useSharedValue(1);
  const seen = useAnimatedStyle(() => ({ opacity: show.value }));
  const at = useRef(''), settled = useRef(true), wasStage = useRef(stage), trip = useRef(0), lastLow = useRef(low);
  /** Écart entre le perchoir annoncé par la page et le cadre réellement dessiné, mesuré à chaque arrivée. */
  const gaps = useRef<Record<string, { dx: number; dy: number }>>({});

  const boxOf = (r: string): Box | null => {
    const t = traceOf(r), p = placeOf(r), g = gaps.current[r]; if (!t) return null;
    return { x: t.cx + (g?.dx ?? 0) - cx, y: Math.max(-60, Math.min(H + 60, t.cy + (g?.dy ?? 0))) - cy, s: (p?.size ?? OLOS_SIZE) / OLOS_SIZE };
  };
  const measure = (r: string, done: () => void) => {
    const p = placeOf(r); if (!p?.ref.current?.measureInWindow) { done(); return; }
    p.ref.current.measureInWindow((mx: number, my: number, w: number) => {
      const t = traceOf(r); if (t && w > 0 && Number.isFinite(my)) gaps.current[r] = { dx: mx + p.size / 2 - t.cx, dy: my + p.size / 2 - t.cy };
      done();
    });
  };
  const jump = (b: Box) => { q.value = 1; arc.value = 0; lean.value = 0; fx.value = gx.value = b.x; fy.value = gy.value = b.y; fs.value = gs.value = b.s; };
  const steer = (b: Box, ms: number) => { const t = { duration: ms, easing: Easing.out(Easing.quad) }; gx.value = withTiming(b.x, t); gy.value = withTiming(b.y, t); gs.value = withTiming(b.s, t); };
  const go = (from: Box | null, to: Box, id: number) => {
    setFlying(true); settled.current = false;
    const arrived = (n: number) => arriveRef.current(n);
    runOnUI((a: Box | null, b: Box) => {
      'worklet';
      const c = a ?? { x: x.value, y: y.value, s: s.value }, d = Math.hypot(b.x - c.x, b.y - c.y), dur = Math.max(320, Math.min(780, 360 + d * 0.6));
      show.value = 1; fx.value = c.x; fy.value = c.y; fs.value = c.s; gx.value = b.x; gy.value = b.y; gs.value = b.s; q.value = 0;
      arc.value = Math.min(34, Math.abs(b.x - c.x) * 0.16);
      const dir = Math.max(-1, Math.min(1, (b.x - c.x) / 90));
      lean.value = withSequence(withTiming(dir * 9, { duration: dur * 0.35 }), withTiming(-dir * 3, { duration: dur * 0.45 }), withTiming(0, { duration: 220 }));
      q.value = withTiming(1, { duration: dur, easing: SOFT }, (ok) => { if (ok) runOnJS(arrived)(id); });
    })(from, to);
  };
  const land = (r: string) => { setFlying(false); settled.current = true; setLanded(r); if (r) show.value = withDelay(140, withTiming(0, { duration: 80 })); };
  // Arrivé : la page a fini de glisser, on relit sa place exacte ; s'il reste un écart, il s'ajuste avant de passer le relais.
  const arrive = (id: number) => {
    if (id !== trip.current) return;
    const r = at.current; if (!r) { land(''); return; }
    measure(r, () => {
      const b = id === trip.current && boxOf(r); if (!b) return;
      const off = Math.hypot(b.x - gx.value, b.y - gy.value) > 1.5; if (off) steer(b, 150);
      setTimeout(() => { if (id === trip.current) land(r); }, off ? 170 : 0);
    });
  };
  const arriveRef = useRef(arrive); arriveRef.current = arrive;

  useEffect(() => {
    const to = perched ? route : '', from = at.current;
    const snap = !introDone || perf.light || stage || wasStage.current || viePlaying();
    // déjà à sa place : rien à faire
    if (!snap && to === from && settled.current && (to || low === lastLow.current)) return;
    const id = ++trip.current; lastLow.current = low;
    const goal = (to && boxOf(to)) || { x: 0, y: low, s: 1 };
    const start = from && settled.current && from !== to ? boxOf(from) : null; // posé dans une page : il décolle de là
    at.current = to; wasStage.current = stage;
    nest.value = withTiming(to ? 0 : 1, { duration: 300 });
    if (snap) { jump(goal); show.value = withTiming(stage || to ? 0 : 1, { duration: 160 }); land(to); return; }
    setLanded('');
    go(start, goal, id);
  }, [perched, route, stage, low, cx, cy, introDone]);
  // la page défile pendant qu'il arrive : il la suit
  useEffect(() => onPerch(() => { const r = at.current; if (r && !settled.current && getPerch()?.route === r) { const b = boxOf(r); if (b) steer(b, 60); } }), [cx, cy, H]);
  return { x, y, s, lean, nest, seen };
}
