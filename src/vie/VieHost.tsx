import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas, Picture, SkPicture } from '@shopify/react-native-skia';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useOrb } from '../orb/OrbContext';
import { useOlosAnchor } from '../orb/fluid';
import { DOCK_DROP, TAB_ROUTES } from '../orb/Orb';
import { getPerch } from '../orb/perch';
import { introPlaying } from '../orb/intro/gate';
import { useStore } from '../store';
import { useKeyboardOpen } from '../keyboard';
import { live } from '../sport/live';
import { cook } from '../cuisine/session';
import { today } from '../lib/nutrition';
import { freshTreat, treatLine } from '../lib/gourmand';
import { play } from '../orb/sounds';
import { hTap } from '../haptics';
import { c, font } from '../ui';
import { sheetOpen } from '../kit';
import { Vie } from './moteur';
import { ENNUIS, RETOURS, Scene, atGlass, filer, isAsleep, jouer, reveil } from './scenes';
import { Fenetre, Tools, VIDE, makeTools, peindre } from './peinture';
import { holdAwake, lastTouch, noteFrames, nextMove, noteActivity, noteTreat, setStage, viePlaying, wire } from './activite';
import { placeOf, presence } from './relais';

const TABS = ['Accueil', 'Journal', 'Sport', 'Progrès'];
/** Fondu entre son dessin de la page et celui de la scène (ms). `WAKE` : le temps que le canevas qui prend le relais ait dessiné. */
const FADE = 200, WAKE = 110;
const SEEN = 'olosVeilleAt', AWAKE = 'olos-veille';

/**
 * Olos vivant : quand tu ne touches pas l'écran il s'occupe, puis vient voir si tu es là ; quand tu notes une douceur, il te taquine.
 * Hors scène, rien ne tourne ici sauf un contrôle toutes les 2 secondes : le canevas du bas reste monté, vide et caché.
 */
export function VieHost() {
  const { route, message, mood } = useOrb(), { settings, ready, meals } = useStore(), a = useOlosAnchor(), ins = useSafeAreaInsets(), typing = useKeyboardOpen();
  const [scene, setScene] = useState<Scene | null>(null), [kept, setKept] = useState(false), [line, setLine] = useState<Vie['line']>(null);
  const vie = useRef<Vie | null>(null), tools = useRef<Tools | null>(null), raf = useRef(0), veil = useSharedValue(0);
  const near = useSharedValue<SkPicture | null>(null), wide = useSharedValue<SkPicture | null>(null);
  const veilSt = useAnimatedStyle(() => ({ opacity: veil.value }));
  const drop = TAB_ROUTES.includes(route) ? 0 : DOCK_DROP, floor = a.top + a.size + 2 + drop;
  // bande du bas à pleine finesse, plein écran à demi-finesse
  const bandRef = useRef<Fenetre>({ x: 0, y: floor - 250, w: a.W, h: a.H - floor + 250, s: 1 }), band = bandRef.current, full: Fenetre = { x: 0, y: 0, w: a.W, h: a.H, s: 0.5 };
  const at = useRef({ antic: Date.now() - 170000, veille: Date.now(), n: Math.floor(Math.random() * ENNUIS.length), treat: 0, back: 0, leaving: false });
  const on = settings.olosVie !== false && !settings.lightFx;
  // dernière veille, gardée d'une ouverture à l'autre (une par heure au plus)
  useEffect(() => { AsyncStorage.getItem(SEEN).then((v) => { at.current.veille = v ? Math.min(Date.now(), +v) : 0; }).catch(() => { at.current.veille = 0; }); }, []);

  const stop = useCallback(() => { cancelAnimationFrame(raf.current); vie.current = null; near.value = VIDE(); setScene(null); setLine(null); setStage(0); presence.value = 1; at.current.leaving = false; }, []);
  const start = (s: Scene, text = '') => {
    if (vie.current) return;
    // sa place exacte dans la page, relue pendant la scène : la page a pu bouger
    const small = !TABS.includes(route) ? 0.72 : 1, h = { x: a.left + (a.size * small) / 2, y: a.top + a.size * (1 - 0.39 * small) + drop, r: a.size * 0.175 * small };
    const locate = (done?: () => void) => {
      const p = getPerch(), q = p && p.route === route ? placeOf(route) : undefined; if (!p || !q?.ref.current) { done?.(); return; }
      q.ref.current.measureInWindow((_x: number, y: number) => { if (Number.isFinite(y)) { h.x = p.cx; h.y = y + q.size * 0.61; h.r = q.size * 0.175; } done?.(); });
    };
    locate(() => { if (!vie.current) begin(s, text, h, locate); });
  };
  const begin = (s: Scene, text: string, h: { x: number; y: number; r: number }, locate: () => void) => {
    const o = new Vie({ W: a.W, H: a.H, safeTop: a.safeTop, floor, lens: a.H - Math.max(ins.bottom, 8) - 58, home: h }, mood, route === 'Sport');
    // la bande monte jusqu'à l'endroit d'où il part, sinon il serait coupé
    const top = Math.max(0, Math.min(floor - 250, h.y - h.r * 4.5)), band = (bandRef.current = { x: 0, y: top, w: a.W, h: a.H - top, s: 1 });
    const tl = (tools.current = makeTools()), empty = VIDE();
    let big = false; near.value = wide.value = empty;
    // contre la vitre : l'autre canevas ; jamais les deux à la fois
    const draw = () => { const r = o.v('r'), b = s === 'veille' && (r > (big ? 30 : 34) || o.v('y') - r * 3.4 < top); if (b !== big) { (b ? near : wide).value = empty; big = b; } (b ? wide : near).value = peindre(o, tl, b ? full : band); veil.value = Math.max(0, Math.min(1, o.v('veil'))); }; o.onLine = setLine; o.onKnock = () => { hTap(); };
    vie.current = o; at.current.leaving = false; o.halo = 0; draw(); setStage(1); setKept(true); setScene(s);
    // relais : la scène se pose par-dessus dans la même pose, l'autre dessin s'efface, puis il joue ; et l'inverse au retour
    let t0 = performance.now(), n = 0, sum = 0, worst = 0, phase: 'in' | 'on' | 'out' = 'in', age = 0, look = t0;
    const loop = (t: number) => {
      const v = vie.current; if (v !== o) return;
      const ms = t - t0, dt = Math.max(0.001, Math.min(0.034, ms / 1000)); t0 = t; age += Math.min(ms, 34); // une image en retard ne saute pas une partie du fondu
      const k = Math.max(0, Math.min(1, (age - WAKE) / FADE));
      if (phase === 'in') { o.halo = k; presence.value = 1 - k; if (age > WAKE + FADE) { phase = 'on'; setStage(2); if (!o.busy) o.run(jouer(o, s, text)); } }
      else {
        if (t - look > 250) { look = t; locate(); }
        if (n++ > 3 && phase === 'on') { sum += ms; worst = Math.max(worst, ms); }
        o.step(dt);
        if (phase === 'on' && !o.busy) { noteFrames(s, n - 4, sum, worst); phase = 'out'; age = 0; at.current.leaving = true; setStage(1); }
        else if (phase === 'out') { o.set({ x: h.x, y: h.y }); o.halo = 1 - k; presence.value = k; if (age > WAKE + FADE + 60) { stop(); return; } }
      }
      draw(); raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };
  const leave = () => { const o = vie.current; if (!o || at.current.leaving || atGlass(o)) return; // contre la vitre, c'est lui qui reçoit le doigt
    at.current.leaving = true; o.run(filer(o)); };
  const touch = () => {
    const o = vie.current; if (!o || at.current.leaving) return;
    if (!atGlass(o)) { leave(); return; }
    at.current.leaving = true; hTap(); play('speak'); const back = isAsleep(o) && at.current.back % 2 ? RETOURS[2] : RETOURS[at.current.back % 2]; at.current.back += 1;
    o.run((function* () { yield* reveil(o, back); yield* o.goHome(); })());
  };

  const cur = useRef({ start, leave }); cur.current = { start, leave };
  // un toucher hors de la veille : il rentre tout de suite, la page répond normalement
  useEffect(() => { wire(() => cur.current.leave(), (s, l) => cur.current.start(s, l)); return () => wire(null, null); }, []);
  useEffect(() => { noteActivity(); }, [route, typing]);
  useEffect(() => { const s = AppState.addEventListener('change', (v) => { if (v !== 'active') stop(); noteActivity(); }); return () => { s.remove(); cancelAnimationFrame(raf.current); setStage(0); presence.value = 1; }; }, [stop]);
  // il a quelque chose d'utile à dire : son message passe avant ses jeux
  useEffect(() => { if (message) cur.current.leave(); }, [message]);

  const calm = ready && on && !!settings.onboarded && !!settings.olosPresented && TABS.includes(route) && !typing;
  useEffect(() => {
    if (!calm) return;
    let awake = false; const hold = (v: boolean) => { if (v === awake) return; awake = v; (v ? activateKeepAwakeAsync(AWAKE) : deactivateKeepAwake(AWAKE))?.catch?.(() => {}); };
    const tick = () => {
      const now = Date.now(), idle = now - lastTouch(), q = at.current, o = vie.current, quiet = !live.get() && !cook.get()?.timers.length && !introPlaying() && !sheetOpen() && AppState.currentState === 'active';
      hold(quiet && (o && scene === 'veille' ? !isAsleep(o) : holdAwake(idle, now - q.veille)));
      if (!quiet || viePlaying() || message) return;
      const m = nextMove(idle, now - q.antic, now - q.veille);
      if (m === 'veille') { q.veille = q.antic = now; AsyncStorage.setItem(SEEN, String(now)).catch(() => {}); cur.current.start('veille'); }
      else if (m) { q.antic = now; cur.current.start(ENNUIS[q.n++ % ENNUIS.length]); }
    };
    const i = setInterval(tick, 2000); tick(); return () => { clearInterval(i); hold(false); };
  }, [calm, message, scene]);

  // une douceur vient d'être notée : il la savoure avec toi, une fois la page revenue au calme
  const seen = useRef<Set<string> | null>(null), wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), pageRef = useRef(route), msgRef = useRef(message); pageRef.current = route; msgRef.current = message;
  useEffect(() => {
    if (!ready) return; const was = seen.current; seen.current = new Set(meals.map((m) => m.id)); if (!was) return;
    const t = freshTreat(was, meals, today()); if (!t) return; noteTreat();
    if (!on || Date.now() - at.current.treat < 20 * 60000) return; at.current.treat = Date.now(); const text = treatLine(new Date().getDate() + new Date().getHours(), t.again);
    let tries = 0; const go = () => { if (tries++ > 12 || live.get()) return; if (!msgRef.current && TABS.includes(pageRef.current) && !viePlaying() && !sheetOpen()) cur.current.start('gourmand', text); else wait.current = setTimeout(go, 1500); };
    clearTimeout(wait.current); wait.current = setTimeout(go, 1600);
  }, [ready, meals, on]);
  useEffect(() => () => clearTimeout(wait.current), []);

  // une fois créé, le canevas du bas reste monté, vide et caché : le recréer figeait l'image à chaque départ et à chaque retour
  if (!kept) return null;
  const glass = scene === 'veille', bw = Math.min(250, a.W - 32);
  const finger = (e: any) => { const o = vie.current; if (!o) return null; const p = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }, was = o.ptr; o.ptr = p; o.ptrAt = o.T; return { o, p, was }; };
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 45, opacity: scene ? 1 : 0 }]} pointerEvents={glass ? 'auto' : 'none'} accessibilityElementsHidden={!glass} accessible={glass} accessibilityLabel={glass ? 'Olos te demande si tu es toujours là. Touche pour revenir.' : undefined} accessibilityRole={glass ? 'button' : undefined} onAccessibilityTap={touch}
      onStartShouldSetResponder={() => glass} onMoveShouldSetResponder={() => glass}
      onResponderGrant={(e) => { const f = finger(e); if (!f) return; const { o, p } = f; if (!atGlass(o) || isAsleep(o) || Math.hypot(p.x - o.v('x'), p.y - o.v('y')) < o.v('r')) touch(); }}
      onResponderMove={(e) => { const f = finger(e); if (f?.was && f.o.puffs.length && f.o.wipes.length < 160 && Math.hypot(f.p.x - f.was.x, f.p.y - f.was.y) > 3) f.o.wipes.push({ x0: f.was.x, y0: f.was.y, x1: f.p.x, y1: f.p.y }); }}>
      {glass && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#07050F' }, veilSt]} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: band.x, top: band.y, width: band.w, height: band.h }}><Canvas style={{ flex: 1 }}><Picture picture={near as any} /></Canvas></View>
      {glass && <View pointerEvents="none" style={{ position: 'absolute', left: a.W / 4, top: a.H / 4, width: a.W / 2, height: a.H / 2, transform: [{ scale: 2 }] }}><Canvas style={{ flex: 1 }}><Picture picture={wide as any} /></Canvas></View>}
      {line && (
        <Animated.View key={line.text} entering={FadeIn.duration(200)} exiting={FadeOut.duration(160)} pointerEvents="none" style={[st.slot, { left: Math.max(16, Math.min(a.W - bw - 16, line.x - bw / 2)), width: bw }, glass ? { top: line.y } : { bottom: a.H - line.y }]}>
          <View style={st.bubble}><Text style={st.text}>{line.text}</Text></View>
        </Animated.View>)}
    </View>);
}
const st = StyleSheet.create({
  slot: { position: 'absolute', alignItems: 'center' },
  bubble: { backgroundColor: 'rgba(18,14,28,0.96)', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 13, borderWidth: 1, borderColor: 'rgba(214,206,238,0.32)' },
  text: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 19 },
});
