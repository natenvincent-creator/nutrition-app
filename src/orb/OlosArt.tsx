import React, { useContext, useEffect, useMemo, useState } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { View } from 'react-native';
import { BlurMask, Canvas, Circle, Group, LinearGradient, Oval, Path, RadialGradient, Skia, usePathInterpolation, vec } from '@shopify/react-native-skia';
import { SharedValue, interpolateColor, useDerivedValue, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import { Mood } from './types';
import { useIntroDone } from './intro/gate';
import { MECHES, YEUX, allure, cycle, gaze, horloge, lids, pose, wave, yeux } from './vivant';
import { diagOlos, perf } from '../perf';

/**
 * Olos, dessin validé (tour 6 « épuré et lumineux ») :
 * - noyau de matière organique qui ondule lentement (pas une sphère parfaite) ;
 * - flamme en trois couches + deux petites langues ;
 * - lumière intérieure qui circule comme un plasma, cœur qui respire ;
 * - deux yeux blancs simples, sans bouche : ronds (ça va), tombants (retard), plissés (très en retard / séance) ;
 * - bandana de muscu en mode coach.
 * Dessiné dans un repère 200 × 200, mis à l'échelle de `size`.
 */
const P = (d: string) => Skia.Path.MakeFromSVGString(d)!;
const B = [
  'M100 87 C121 86 135 102 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 102 79 88 100 87 Z',
  'M101 86 C123 88 136 104 134 123 C132 143 119 156 99 157 C79 156 64 141 66 121 C68 102 80 85 101 86 Z',
  'M99 88 C120 85 134 101 136 121 C137 142 121 158 101 156 C81 158 64 143 64 123 C64 103 78 90 99 88 Z',
].map(P);
const F = [
  'M100 34 C114 60 148 86 148 122 A48 48 0 0 1 52 122 C52 94 72 80 82 60 C88 70 94 74 98 72 C96 58 96 46 100 34 Z',
  'M106 31 C117 62 145 88 148 122 A48 48 0 0 1 52 122 C52 97 70 82 80 65 C86 72 92 76 98 74 C100 60 101 45 106 31 Z',
  'M95 37 C112 58 150 84 148 122 A48 48 0 0 1 52 122 C52 92 74 78 85 57 C90 68 96 72 100 70 C97 57 92 48 95 37 Z',
].map(P);
const [WISP_L, WISP_R] = MECHES.map(P);
const BAND = P('M52 80 Q100 68 148 80 L151 93 Q100 82 49 93 Z');
const HAT_CROWN = P('M80 88 L84 62 Q100 55 116 62 L120 88 Z');
const HAT_BRIM = P('M66 88 Q100 98 134 88 Q100 82 66 88 Z');
const HAT_BAND = P('M81 82 Q100 88 119 82 L120 88 Q100 94 80 88 Z');
const STRIPE = P('M51 87 Q100 76 149 87');
const TAIL1 = P('M154 84 Q170 82 184 70 L187 80 Q172 90 155 90 Z');
const TAIL2 = P('M154 89 Q168 95 178 110 L170 114 Q163 101 153 93 Z');

const EYES = { sad: YEUX.sad.map(P), firm: YEUX.firm.map(P) };
const MAIN = ['#8B5CF6', '#F97316', '#EF4444'], LIGHT = ['#D8B4FE', '#FED7AA', '#FECACA'], DEEP = ['#2A0E5C', '#5A200E', '#5C1414'];
export const MOOD_IDX: Record<Mood, number> = { ok: 0, late: 1, angry: 2 };

/** Tache de lumière douce : disque à bord dégradé (rendu bien plus léger qu'un flou). */
function Blob({ cx, cy, r, color, opacity }: { cx: SharedValue<number>; cy: SharedValue<number>; r: number; color: SharedValue<string> | string; opacity: number }) {
  // le dégradé est dessiné une fois à l'origine, seul le groupe se déplace : plus de nouveau dégradé à chaque image
  const at = useDerivedValue(() => [{ translateX: cx.value }, { translateY: cy.value }]);
  const cols = useDerivedValue(() => {
    const k: string = typeof color === 'string' ? color : color.value;
    return [k, k.startsWith('rgba') ? k.replace(/,\s*[\d.]+\)$/, ', 0)') : k + '00'];
  });
  return <Group transform={at}><Circle cx={0} cy={0} r={r} opacity={opacity}><RadialGradient c={vec(0, 0)} r={r} colors={cols} /></Circle></Group>;
}

export interface OlosArtProps {
  size: number;
  mood?: Mood;
  /** Mode coach (Sport, séance) : bandana + regard déterminé. */
  bandana?: boolean;
  /** Petit chapeau de commerçant (page Compléments). */
  hat?: boolean;
  /** 0..1, éclat ponctuel (toucher, changement d'onglet). */
  flash?: SharedValue<number>;
  /** Version réduite des écrans de saisie : flamme et lumière atténuées. */
  dim?: boolean;
  /** Caché : toutes les boucles s'arrêtent (le canevas reste monté, rien n'est redessiné). */
  paused?: boolean;
}

export function OlosArt({ size, mood = 'ok', bandana = false, hat = false, flash, dim = false, paused = false }: OlosArtProps) {
  // dans une page cachée (autre onglet, page par-dessus) : figé, plus aucun dessin
  const nav = useContext(NavigationContext);
  const [shown, setShown] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => { if (!nav) return; const f = nav.addListener('focus', () => setShown(true)), b = nav.addListener('blur', () => setShown(false)); return () => { f(); b(); }; }, [nav]);
  const introDone = useIntroDone(); // caché derrière l'intro : il ne bouge pas encore
  paused = paused || !shown || !introDone;
  const m = useSharedValue(MOOD_IDX[mood]);
  const fallback = useSharedValue(0);
  const fl = flash ?? fallback;
  useEffect(() => { m.value = withTiming(MOOD_IDX[mood], { duration: 900 }); }, [mood]);
  // Une seule horloge pour tout le dessin. Les boucles d'avant reprenaient chaque pause depuis l'endroit où elles s'étaient
  // arrêtées : leur course rétrécissait à chaque fois, et il finissait figé. Une horloge n'a pas ce défaut.
  const T = useSharedValue(horloge()), flame = useSharedValue(cycle(horloge(), allure(mood, bandana))), wait = useSharedValue(0), was = useSharedValue(0), lag = useSharedValue(0);
  const speed = allure(mood, bandana);
  const base = perf.low || perf.light ? 48 : 31; // 30 images par seconde suffisent au repos, 20 sur un téléphone modeste
  // Adaptatif : si le fil d'interface tient mal la cadence (écran qui saccade, économie d'énergie, téléphone chargé), Olos
  // ralentit son horloge (12 images par seconde) pendant 15 s, puis réessaie. Il reste vivant, mais ne pèse plus sur le reste.
  const ema = useSharedValue(16), slowUntil = useSharedValue(0);
  const clock = useFrameCallback((f) => {
    'worklet';
    if (diagOlos.value) return;
    const dtf = Math.min(100, f.timeSincePreviousFrame ?? 0);
    ema.value = ema.value * 0.9 + dtf * 0.1;
    if (ema.value > 27 && f.timestamp > slowUntil.value) slowUntil.value = f.timestamp + 15000;
    const gap = f.timestamp < slowUntil.value ? 85 : base;
    wait.value += dtf; if (wait.value < gap) return;
    wait.value = 0; const t = horloge();
    // changement d'humeur : la flamme garde sa forme et rattrape doucement son nouveau rythme, sans saut
    if (was.value !== speed) { if (was.value) { const d = flame.value - cycle(t, speed); lag.value = d - Math.round(d); } was.value = speed; }
    lag.value *= 0.94; flame.value = cycle(t / speed + lag.value, 1); T.value = t;
  }, false);
  useEffect(() => { clock.setActive(!paused); }, [paused]);
  const tF = flame, tB = useDerivedValue(() => cycle(T.value, 6)), breath = useDerivedValue(() => wave(T.value, 1.6));

  const body = usePathInterpolation(tB, [0, 0.33, 0.66, 1], [B[0], B[1], B[2], B[0]]);
  const flameA = usePathInterpolation(tF, [0, 0.33, 0.66, 1], [F[0], F[1], F[2], F[0]]);
  const flameB = usePathInterpolation(tF, [0, 0.33, 0.66, 1], [F[2], F[0], F[1], F[2]]);
  const flameC = usePathInterpolation(tF, [0, 0.33, 0.66, 1], [F[1], F[2], F[0], F[1]]);

  const main = useDerivedValue(() => interpolateColor(m.value, [0, 1, 2], MAIN));
  const light = useDerivedValue(() => interpolateColor(m.value, [0, 1, 2], LIGHT));
  const deep = useDerivedValue(() => interpolateColor(m.value, [0, 1, 2], DEEP));
  const glowCols = useDerivedValue(() => [interpolateColor(m.value, [0, 1, 2], ['#8B5CF699', '#F9731699', '#EF444499']), interpolateColor(m.value, [0, 1, 2], ['#8B5CF600', '#F9731600', '#EF444400'])]);
  const bodyCols = useDerivedValue(() => [deep.value, main.value, light.value]);
  const outerCols = useDerivedValue(() => [interpolateColor(m.value, [0, 1, 2], ['#8B5CF699', '#F9731699', '#EF444499']), interpolateColor(m.value, [0, 1, 2], ['#D8B4FE10', '#FED7AA10', '#FECACA10'])]);
  const midCols = useDerivedValue(() => [interpolateColor(m.value, [0, 1, 2], ['#8B5CF6DD', '#F97316DD', '#EF4444DD']), interpolateColor(m.value, [0, 1, 2], ['#D8B4FE18', '#FED7AA18', '#FECACA18'])]);
  const innerCols = useDerivedValue(() => ['#FFFFFFE6', interpolateColor(m.value, [0, 1, 2], ['#D8B4FE8C', '#FED7AA8C', '#FECACA8C']), interpolateColor(m.value, [0, 1, 2], ['#D8B4FE00', '#FED7AA00', '#FECACA00'])]);
  const rimCols = useDerivedValue(() => ['#FFFFFFF2', interpolateColor(m.value, [0, 1, 2], ['#D8B4FE26', '#FED7AA26', '#FECACA26']), interpolateColor(m.value, [0, 1, 2], ['#D8B4FE55', '#FED7AA55', '#FECACA55'])]);

  const glowO = useDerivedValue(() => (dim ? 0.55 : 0.85) + 0.15 * breath.value + 0.6 * fl.value);
  // jamais plus de 80 : au-delà, le bas du halo est coupé net par le bord du dessin
  const glowR = useDerivedValue(() => 70 + 4 * breath.value + 6 * fl.value);
  // le halo est un disque de rayon 70 mis à l'échelle : son dégradé n'est pas recréé à chaque image
  const glowT = useDerivedValue(() => { const k = glowR.value / 70; return [{ translateX: 100 }, { translateY: 120 }, { scale: k }, { translateX: -100 }, { translateY: -120 }]; });
  const coreO = useDerivedValue(() => 0.65 + 0.35 * breath.value + 0.4 * fl.value);
  const wispO = useDerivedValue(() => 0.35 + 0.45 * wave(T.value, 1.3));
  // la flamme se tasse et se penche quand on prend du retard
  const flameT = useDerivedValue(() => {
    const k = m.value; const sx = 1 - 0.07 * k, sy = 1 - 0.15 * k + 0.08 * fl.value, rot = -0.1 * k;
    return [{ translateX: 100 }, { translateY: 160 }, { rotate: rot }, { scaleX: sx }, { scaleY: sy }, { translateX: -100 }, { translateY: -160 }];
  });
  const p1x = useDerivedValue(() => 90 + 10 * Math.sin(T.value / 7 * 2 * Math.PI)), p1y = useDerivedValue(() => 126 - 9 * Math.sin(T.value / 7 * 4 * Math.PI) - 4);
  const p2x = useDerivedValue(() => 112 - 11 * Math.sin(T.value / 9 * 2 * Math.PI)), p2y = useDerivedValue(() => 112 + 12 * (0.5 - 0.5 * Math.cos(T.value / 9 * 2 * Math.PI)));
  const p3x = useDerivedValue(() => 104 - 10 * (0.5 - 0.5 * Math.cos(T.value / 11 * 2 * Math.PI))), p3y = useDerivedValue(() => 140 - 10 * (0.5 - 0.5 * Math.cos(T.value / 11 * 2 * Math.PI)));
  const eyeT = useDerivedValue(() => { const [x, y] = gaze(T.value); return [{ translateX: x }, { translateY: 124 + y }, { scaleY: lids(T.value) }, { translateY: -124 }]; });
  const poseT = useDerivedValue(() => { const p = pose(T.value); return [{ translateX: 100 }, { translateY: 158 - p.up }, { rotate: p.rot }, { scaleX: p.sx }, { scaleY: p.sy }, { translateX: -100 }, { translateY: -158 }]; });
  const tailT = useDerivedValue(() => [{ translateX: 154 }, { translateY: 87 }, { rotate: -0.3 * wave(T.value, 0.45) }, { translateX: -154 }, { translateY: -87 }]);

  const eyeMode = yeux(mood, bandana);
  const scale = size / 200;
  const transform = useMemo(() => [{ scale }], [scale]);

  return (
    <View pointerEvents="none" style={{ width: size, height: size }}><Canvas style={{ width: size, height: size }}>
      <Group transform={transform}>
        <Group transform={glowT}>
          <Circle cx={100} cy={120} r={70} opacity={glowO}>
            <RadialGradient c={vec(100, 120)} r={70} colors={glowCols} />
          </Circle>
        </Group>
        <Group transform={poseT}>
        <Group transform={flameT} opacity={dim ? 0.6 : 1}>
          <Path path={WISP_L} opacity={wispO}><LinearGradient start={vec(0, 110)} end={vec(0, 76)} colors={midCols} /></Path>
          <Path path={WISP_R} opacity={wispO}><LinearGradient start={vec(0, 106)} end={vec(0, 78)} colors={midCols} /></Path>
          <Path path={flameA}><LinearGradient start={vec(0, 170)} end={vec(0, 30)} colors={outerCols} /></Path>
          <Group transform={[{ translateX: 100 }, { translateY: 156 }, { scale: 0.8 }, { translateX: -100 }, { translateY: -156 }]} opacity={0.8}>
            <Path path={flameB}><LinearGradient start={vec(0, 170)} end={vec(0, 30)} colors={midCols} /></Path>
          </Group>
          <Group transform={[{ translateX: 100 }, { translateY: 136 }, { scale: 0.52 }, { translateX: -100 }, { translateY: -136 }]}>
            <Path path={flameC}><LinearGradient start={vec(0, 170)} end={vec(0, 30)} colors={innerCols} /></Path>
          </Group>
        </Group>
        <Path path={body}><RadialGradient c={vec(100, 128)} r={43} colors={bodyCols} positions={[0, 0.7, 1]} /></Path>
        <Group clip={body}>
          <Path path={body} opacity={coreO}><RadialGradient c={vec(93, 112)} r={38} colors={['#FFFFFF99', '#FFFFFF22', '#FFFFFF00']} positions={[0, 0.45, 1]} /></Path>
          {!dim && (<>
            <Blob cx={p3x} cy={p3y} r={19} color={main} opacity={0.8} />
            <Blob cx={p1x} cy={p1y} r={18} color={light} opacity={0.55} />
            <Blob cx={p2x} cy={p2y} r={14} color="#FFFFFF" opacity={0.4} />
          </>)}
        </Group>
        <Path path={body} style="stroke" strokeWidth={1.6}><LinearGradient start={vec(0, 86)} end={vec(0, 158)} colors={rimCols} /></Path>
        <Group transform={[{ translateX: 86 }, { translateY: 101 }, { rotate: -0.56 }, { translateX: -86 }, { translateY: -101 }]}>
          <Oval x={78} y={97.2} width={16} height={7.6} color="#FFFFFF" opacity={0.55} />
        </Group>
        <Group transform={eyeT}>
          {eyeMode === 'round' ? (<>
            <Oval x={84.5} y={116} width={11} height={16} color="#FFFFFF" />
            <Oval x={104.5} y={116} width={11} height={16} color="#FFFFFF" />
          </>) : EYES[eyeMode].map((e, i) => (
            <Group key={i}>
              <Path path={e} color="#FFFFFF" />
              <Path path={e} color="#FFFFFF" style="stroke" strokeWidth={1.5} strokeJoin="round" />
            </Group>))}
        </Group>
        {hat && !bandana && (
          <Group transform={[{ translateX: 100 }, { translateY: 96 }, { rotate: -0.08 }, { translateX: -100 }, { translateY: -96 }]}>
            <Path path={HAT_CROWN} color="#F59E0B" />
            <Path path={HAT_BAND} color="#7C2D12" />
            <Path path={HAT_BRIM} color="#FCD34D" />
          </Group>)}
        {bandana && (
          <Group transform={[{ translateX: 100 }, { translateY: 121 }, { scale: 0.7 }, { translateX: -100 }, { translateY: -100 }]}>
            <Path path={BAND} color="#F5F3FF" />
            <Path path={STRIPE} color={main} style="stroke" strokeWidth={3} />
            <Circle cx={151} cy={86} r={6.5} color="#DDD6FE" />
            <Group transform={tailT}>
              <Path path={TAIL1} color="#F5F3FF" />
              <Path path={TAIL2} color="#DDD6FE" />
            </Group>
          </Group>)}
        </Group>
      </Group>
    </Canvas></View>
  );
}
