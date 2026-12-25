import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
// Toucher géré par le gestionnaire de gestes natif : il suit Olos même quand il se déplace par transformation pure.
import { Pressable } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { INPUT_ROUTES, useEnergy, useOrb } from './OrbContext';
import { OlosArt } from './OlosArt';
import Svg, { Defs, Ellipse, LinearGradient as SvgLG, Path, RadialGradient as SvgRG, Stop } from 'react-native-svg';
import { OLOS_SIZE, FluidTarget, currentTargets, measureTarget, useOlosAnchor } from './fluid';
import { tapLine } from '../services/coach';
import { talk } from './talk';
import { getPerch, usePerched } from './perch';
import { useViePlaying, viePlaying } from '../vie/activite';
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
  const drop = useSharedValue(docked ? DOCK_DROP : 0);
  useEffect(() => { drop.value = withTiming(docked ? DOCK_DROP : 0, { duration: 260, easing: Easing.out(Easing.cubic) }); }, [docked]);
  const compact = INPUT_ROUTES.includes(route) || route === 'Profil';
  const coach = COACH_ROUTES.includes(route);
  const merchant = route === 'SportSuppl';
  const flash = useSharedValue(0);
  const pop = useSharedValue(1);
  const tx = useSharedValue(0), ty = useSharedValue(0), tilt = useSharedValue(0);
  const bob = useSharedValue(0);
  const away = useRef(false);
  const wasCoach = useRef(false);
  // Où se trouvera Olos (centre, en coordonnées écran) : la bulle s'y accroche et reste toujours entière dans l'écran.
  const [spot, setSpot] = useState<{ cx: number; cy: number } | null>(null);
  const [bh, setBh] = useState(60);

  // dessiné dans la page ; ailleurs que sur l'accueil (qui affiche ses messages), il revient dans son coin pour parler
  const perched = usePerched() === route && (route === 'Accueil' || !message);
  useEffect(() => { const p = perched ? getPerch() : null; px.value = p?.cx ?? a.cx; py.value = p?.cy ?? a.cy; }, [a.cx, a.cy, perched]);
  useEffect(() => { bob.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true); }, []);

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
        if (!away.current && !viePlaying()) {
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
    return { transform: [{ translateX: tx.value + dockX * k }, { translateY: drop.value * (1 - k) + ty.value + (bob.value - 0.5) * 6 - kb.value + (homeBottom - 10) * k }] };
  });
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, kb.value / 80);
    return { transform: [{ rotate: `${tilt.value}deg` }, { scale: pop.value * (compact ? 0.72 : 1) * (1 - 0.45 * k) }] };
  });
  const baseLift = useAnimatedStyle(() => {
    const k = Math.min(1, kb.value / 80);
    return { opacity: 1 - k, transform: [{ translateY: drop.value * (1 - k) - kb.value + (homeBottom - 10) * k }] };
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
  const acting = useViePlaying(), hidden = perched || acting || ON_STAGE.includes(route);
  return (
    <View pointerEvents={hidden ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, { zIndex: 40, opacity: hidden ? 0 : 1 }]}>
    <Animated.View pointerEvents="none" style={[st0.base, { left: a0.cx - 34, top: a0.top + OLOS_SIZE * 0.76 }, baseLift]}><OlosBase /></Animated.View>
    <Animated.View pointerEvents="box-none" style={[st0.wrap, { left: a0.left, top: a0.top, width: a0.size, height: a0.size }, move]}>
      <Animated.View style={[{ width: a.size, height: a.size, opacity: compact ? 0.8 : 1, transformOrigin: 'left bottom' } as any, st]}>
        <OlosArt size={a.size} mood={mood} bandana={coach} hat={merchant} flash={flash} dim={compact} paused={hidden} />
      </Animated.View>
      <Pressable onPress={tap} accessibilityLabel="Parler à Olos" style={st0.hit} />
    </Animated.View>
    {!hidden && message && !compact && BUBBLE_ZONE && (
      // Zone réservée : pendant qu'Olos parle, le bas de la page s'estompe derrière lui (rien de lisible n'est recouvert).
      <Animated.View key={`z${msgId}`} entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: a.top - 28, height: a.size + 30, zIndex: 38 }}>
        <LinearGradient colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.9)', 'rgba(9,8,12,0.9)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>)}
    {!hidden && message && !compact && (
      <Animated.View key={msgId} entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} pointerEvents="none"
        onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); if (Math.abs(h - bh) > 2) setBh(h); }}
        style={[st0.bubble, { left: bLeft, top: bTop, width: bw }]}>
        <Text style={st0.bubbleText}>{message}</Text>
      </Animated.View>)}
    </View>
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
