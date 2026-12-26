import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { Carnet, Choix, Vu, apresRepas, grandMoment, noter, petitMoment, seanceAVenir } from '../lib/olosMoments';
import { waterOn } from '../lib/progress';
import { Panneau, Vie } from './moteur';
import { Args } from './moments';
import { ENNUIS, GRANDES, RETOURS, Scene, atGlass, filer, isAsleep, jouer, reveil } from './scenes';
import { Fenetre, Tools, VIDE, makeTools, peindre } from './peinture';
import { holdAwake, lastTouch, noteFrames, nextMove, noteActivity, noteTreat, setStage, viePlaying, wire } from './activite';
import { isFlying, placeOf, presence } from './relais';

const TABS = ['Accueil', 'Journal', 'Sport', 'Progrès'];
/** Fondu entre son dessin de la page et celui de la scène (ms). `WAKE` : le temps que le canevas qui prend le relais ait dessiné. */
const FADE = 200, WAKE = 110;
const SEEN = 'olosVeilleAt', BOOK = 'olosMoments', AWAKE = 'olos-veille';

/**
 * Olos vivant : quand tu ne touches pas l'écran il s'occupe, puis vient voir si tu es là ; quand tu notes une douceur, il te taquine.
 * Hors scène, rien ne tourne ici sauf un contrôle toutes les 2 secondes : le canevas du bas reste monté, vide et caché.
 */
export function VieHost() {
  const { route, message, mood } = useOrb(), store = useStore(), { settings, setSettings, ready, meals } = store, a = useOlosAnchor(), ins = useSafeAreaInsets(), typing = useKeyboardOpen();
  const [scene, setScene] = useState<Scene | null>(null), [kept, setKept] = useState(false), [line, setLine] = useState<Vie['line']>(null), [panneau, setPanneau] = useState<Panneau | null>(null);
  const vie = useRef<Vie | null>(null), tools = useRef<Tools | null>(null), raf = useRef(0), veil = useSharedValue(0);
  const near = useSharedValue<SkPicture | null>(null), wide = useSharedValue<SkPicture | null>(null);
  const veilSt = useAnimatedStyle(() => ({ opacity: veil.value }));
  const drop = TAB_ROUTES.includes(route) ? 0 : DOCK_DROP, floor = a.top + a.size + 2 + drop;
  // bande du bas à pleine finesse, plein écran à demi-finesse
  const bandRef = useRef<Fenetre>({ x: 0, y: floor - 250, w: a.W, h: a.H - floor + 250, s: 1 }), band = bandRef.current, full: Fenetre = { x: 0, y: 0, w: a.W, h: a.H, s: 0.5 };
  const at = useRef({ antic: Date.now() - 170000, veille: Date.now(), n: Math.floor(Math.random() * ENNUIS.length), treat: 0, back: 0, leaving: false });
  const grande = !!scene && GRANDES.has(scene);
  const on = settings.olosVie !== false && !settings.lightFx;
  // dernière veille, gardée d'une ouverture à l'autre (une par heure au plus)
  useEffect(() => { AsyncStorage.getItem(SEEN).then((v) => { at.current.veille = v ? Math.min(Date.now(), +v) : 0; }).catch(() => { at.current.veille = 0; }); }, []);

  const stop = useCallback(() => { cancelAnimationFrame(raf.current); vie.current = null; near.value = VIDE(); setScene(null); setLine(null); setPanneau(null); setStage(0); presence.value = 1; at.current.leaving = false; }, []);
  const startRef = useRef<(s: Scene, args?: Args) => void>(() => {});
  const start = (s: Scene, args: Args = {}) => {
    if (vie.current) return;
    if (isFlying()) { setTimeout(() => startRef.current(s, args), 250); return; } // il change de place : il se pose d'abord
    // sa place exacte dans la page, relue pendant la scène : la page a pu bouger
    const h = { x: a.left + a.size / 2, y: a.top + a.size * 0.61 + drop, r: a.size * 0.175 };
    const locate = (done?: () => void) => {
      const p = getPerch(), q = p && p.route === route ? placeOf(route) : undefined; if (!p || !q?.ref.current) { done?.(); return; }
      q.ref.current.measureInWindow((_x: number, y: number) => { if (Number.isFinite(y)) { h.x = p.cx; h.y = y + q.size * 0.61; h.r = q.size * 0.175; } done?.(); });
    };
    locate(() => { if (!vie.current) begin(s, args, h, locate); });
  };
  startRef.current = start;
  const begin = (s: Scene, args: Args, h: { x: number; y: number; r: number }, locate: () => void) => {
    const o = new Vie({ W: a.W, H: a.H, safeTop: a.safeTop, floor, lens: a.H - Math.max(ins.bottom, 8) - 58, home: h }, mood, route === 'Sport');
    // la bande monte jusqu'à l'endroit d'où il part, sinon il serait coupé
    const top = Math.max(0, Math.min(floor - 250, h.y - h.r * 4.5)), band = (bandRef.current = { x: 0, y: top, w: a.W, h: a.H - top, s: 1 });
    const tl = (tools.current = makeTools()), empty = VIDE();
    let big = false; near.value = wide.value = empty;
    // contre la vitre : l'autre canevas ; jamais les deux à la fois
    const draw = () => { const r = o.v('r'), b = GRANDES.has(s) && ((o.large && s !== 'veille') || r > (big ? 30 : 34) || o.v('y') - r * 3.4 < top); if (b !== big) { (b ? near : wide).value = empty; big = b; } (b ? wide : near).value = peindre(o, tl, b ? full : band); veil.value = Math.max(0, Math.min(1, o.v('veil'))); }; o.onLine = setLine; o.onPanneau = setPanneau; o.onAnswer = (i) => answered.current(s, i); o.onKnock = () => { hTap(); };
    vie.current = o; at.current.leaving = false; o.halo = 0; draw(); setStage(1); setKept(true); setScene(s);
    // relais : la scène se pose par-dessus dans la même pose, l'autre dessin s'efface, puis il joue ; et l'inverse au retour
    let t0 = performance.now(), n = 0, sum = 0, worst = 0, phase: 'in' | 'on' | 'out' = 'in', age = 0, look = t0;
    const loop = (t: number) => {
      const v = vie.current; if (v !== o) return;
      const ms = t - t0, dt = Math.max(0.001, Math.min(0.034, ms / 1000)); t0 = t; age += Math.min(ms, 34); // une image en retard ne saute pas une partie du fondu
      const k = Math.max(0, Math.min(1, (age - WAKE) / FADE));
      if (phase === 'in') { o.halo = k; presence.value = 1 - k; if (age > WAKE + FADE) { phase = 'on'; setStage(2); if (!o.busy) o.run(jouer(o, s, args)); } }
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
  const leave = (force = false) => { const o = vie.current; if (!o || at.current.leaving || (scene === 'veille' ? atGlass(o) : grande && !force)) return; // en grand, c'est la scène qui reçoit le doigt
    at.current.leaving = true; o.run(filer(o)); };
  const touch = () => {
    const o = vie.current; if (!o || at.current.leaving) return;
    if (!atGlass(o)) { leave(); return; }
    at.current.leaving = true; hTap(); play('speak'); const back = isAsleep(o) && at.current.back % 2 ? RETOURS[2] : RETOURS[at.current.back % 2]; at.current.back += 1;
    o.run((function* () { yield* reveil(o, back); yield* o.goHome(); })());
  };

  /** Un toucher pendant une grande scène : elle l'attendait, sinon il rentre. */
  const tap = () => { const o = vie.current; if (!o || at.current.leaving) return; hTap(); if (o.waiting) o.tapped = true; else leave(true); };

  // ses moments : ce qu'il a déjà partagé est gardé sur le téléphone, d'une ouverture à l'autre
  const book = useRef<Carnet | null>(null), data = useRef(store); data.current = store;
  useEffect(() => { AsyncStorage.getItem(BOOK).then((v) => { book.current = v ? { vus: {}, ...JSON.parse(v) } : { vus: {} }; }).catch(() => { book.current = { vus: {} }; }); }, []);
  const keep = (c: Carnet) => { book.current = c; AsyncStorage.setItem(BOOK, JSON.stringify(c)).catch(() => {}); };
  const vu = (): Vu => { const d = data.current; return { now: new Date(), sessions: d.sessions, meals: d.meals, checkins: d.checkins, weighIns: d.weighIns, workouts: d.workouts, profile: d.profile, settings: d.settings, programs: d.programs, water: waterOn(d.water) / Math.max(1, d.settings.waterGoalMl) }; };
  const real = useRef(false);
  const partager = (x: Choix) => {
    if (vie.current || !book.current) return; const now = new Date(), big = GRANDES.has(x.scene), c = noter(book.current, x, big, now); real.current = true;
    if (x.scene === 'soir') c.passe = (c.passe ?? 0) + 1; // remis à zéro s'il a une réponse
    if (x.scene === 'soir' || x.scene === 'seance') setSettings((s) => ({ ...s, askedOn: today() }));
    keep(c); at.current.antic = Date.now(); cur.current.start(x.scene, x.args);
  };
  const answered = useRef((_s: Scene, _i: number) => {}); answered.current = (s, i) => {
    hTap(); if (!real.current || !book.current) return; // un essai depuis les outils développeur ne change rien
    if (s === 'soir') keep({ ...book.current, passe: 0, humeur: { day: today(), v: i } });
    if (s === 'seance') { const q = seanceAVenir(vu()); if (q) data.current.feelSession(q.session.id, ([1, 0, -1] as const)[i]); }
  };
  const cur = useRef({ start, leave }); cur.current = { start, leave };
  // un toucher hors de la veille : il rentre tout de suite, la page répond normalement
  useEffect(() => { wire((f) => cur.current.leave(f), (s, l) => { real.current = false; cur.current.start(s, l); }); return () => wire(null, null); }, []);
  useEffect(() => { noteActivity(true); }, [route, typing]);
  useEffect(() => { if (!grande) return; const b = BackHandler.addEventListener('hardwareBackPress', () => { if (scene === 'veille') touch(); else leave(true); return true; }); return () => b.remove(); }, [scene]);
  useEffect(() => { const s = AppState.addEventListener('change', (v) => { if (v !== 'active') stop(); noteActivity(); }); return () => { s.remove(); cancelAnimationFrame(raf.current); setStage(0); presence.value = 1; }; }, [stop]);
  // il a quelque chose d'utile à dire : son message passe avant ses jeux
  useEffect(() => { if (message) cur.current.leave(); }, [message]);
  const peek = useRef(0);

  const calm = ready && on && !!settings.onboarded && !!settings.olosPresented && TABS.includes(route) && !typing;
  useEffect(() => {
    if (!calm) return;
    let awake = false; const hold = (v: boolean) => { if (v === awake) return; awake = v; (v ? activateKeepAwakeAsync(AWAKE) : deactivateKeepAwake(AWAKE))?.catch?.(() => {}); };
    const tick = () => {
      const now = Date.now(), idle = now - lastTouch(), q = at.current, o = vie.current, quiet = !live.get() && !cook.get()?.timers.length && !introPlaying() && !sheetOpen() && AppState.currentState === 'active';
      hold(quiet && (o && scene === 'veille' ? !isAsleep(o) : holdAwake(idle, now - q.veille)));
      if (!quiet || viePlaying() || message) return;
      // sur l'accueil, une fois la page au calme : ce qu'il a à partager passe avant ses jeux. Relu une fois par minute, le calcul lit tout l'historique
      if (route === 'Accueil' && book.current && idle >= 3500 && now - peek.current > 60000) {
        peek.current = now; const v = vu(), x = grandMoment(v, book.current) ?? petitMoment(v, book.current); if (x) { partager(x); return; }
      }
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
    const t = freshTreat(was, meals, today()), r = t || !book.current ? null : apresRepas(was, meals, book.current); if (t) noteTreat(); else if (!r) return;
    if (!on || (t && Date.now() - at.current.treat < 20 * 60000)) return; if (t) at.current.treat = Date.now(); const text = treatLine(new Date().getDate() + new Date().getHours(), !!t?.again);
    let tries = 0; const go = () => { if (tries++ > 12 || live.get()) return; if (!msgRef.current && TABS.includes(pageRef.current) && !viePlaying() && !sheetOpen()) { if (r) partager(r); else cur.current.start('gourmand', { text }); } else wait.current = setTimeout(go, 1500); };
    clearTimeout(wait.current); wait.current = setTimeout(go, 1600);
  }, [ready, meals, on]);
  useEffect(() => () => clearTimeout(wait.current), []);

  // une fois créé, le canevas du bas reste monté, vide et caché : le recréer figeait l'image à chaque départ et à chaque retour
  if (!kept) return null;
  const glass = grande, veille = scene === 'veille', ask = !!panneau?.choix, bw = Math.min(250, a.W - 32);
  const finger = (e: any) => { const o = vie.current; if (!o) return null; const p = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }, was = o.ptr; o.ptr = p; o.ptrAt = o.T; return { o, p, was }; };
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 45, opacity: scene ? 1 : 0 }]} pointerEvents={glass ? 'auto' : 'none'} accessibilityElementsHidden={!glass} accessible={glass && !ask} accessibilityLabel={!glass ? undefined : veille ? 'Olos te demande si tu es toujours là. Touche pour revenir.' : [panneau?.big, panneau?.small, ...(panneau?.lignes ?? []), line?.text, 'Touche pour revenir.'].filter(Boolean).join('. ')} accessibilityRole={glass ? 'button' : undefined} onAccessibilityTap={veille ? touch : tap}
      onStartShouldSetResponder={() => glass} onMoveShouldSetResponder={() => glass}
      onResponderGrant={(e) => { const f = finger(e); if (!f) return; if (!veille) { tap(); return; } const { o, p } = f; if (!atGlass(o) || isAsleep(o) || Math.hypot(p.x - o.v('x'), p.y - o.v('y')) < o.v('r')) touch(); }}
      onResponderMove={(e) => { const f = finger(e); if (f?.was && f.o.puffs.length && f.o.wipes.length < 160 && Math.hypot(f.p.x - f.was.x, f.p.y - f.was.y) > 3) f.o.wipes.push({ x0: f.was.x, y0: f.was.y, x1: f.p.x, y1: f.p.y }); }}>
      {glass && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#07050F' }, veilSt]} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: band.x, top: band.y, width: band.w, height: band.h }}><Canvas style={{ flex: 1 }}><Picture picture={near as any} /></Canvas></View>
      {glass && <View pointerEvents="none" style={{ position: 'absolute', left: a.W / 4, top: a.H / 4, width: a.W / 2, height: a.H / 2, transform: [{ scale: 2 }] }}><Canvas style={{ flex: 1 }}><Picture picture={wide as any} /></Canvas></View>}
      {line && (
        <Animated.View key={line.text} entering={FadeIn.duration(200)} exiting={FadeOut.duration(160)} pointerEvents="none" style={[st.slot, { left: Math.max(16, Math.min(a.W - bw - 16, line.x - bw / 2)), width: bw }, glass ? { top: line.y } : { bottom: a.H - line.y }]}>
          <View style={st.bubble}><Text style={st.text}>{line.text}</Text></View>
        </Animated.View>)}
      {panneau?.big ? <View pointerEvents="none" style={[st.titre, { top: panneau.y }]}><Text style={st.big}>{panneau.big}</Text>{panneau.small ? <Text style={st.small}>{panneau.small}</Text> : null}</View> : null}
      {panneau?.lignes ? <View pointerEvents="none" style={[st.lettre, { top: panneau.y }]}>{panneau.lignes.map((l, i) => <Text key={i} numberOfLines={1} adjustsFontSizeToFit style={[st.ligne, { fontSize: panneau.taille ?? 21 }]}>{l}</Text>)}</View> : null}
      {panneau?.choix ? (
        <Animated.View entering={FadeIn.duration(220)} style={[st.choix, { top: panneau.y }]}>
          <View style={{ flexDirection: 'row', gap: 10 }}>{panneau.choix.map((l, i) => <Pressable key={l} accessibilityRole="button" onPress={() => { const o = vie.current; if (o && o.answer < 0) o.answer = i; }} style={({ pressed }) => [st.btn, pressed && { backgroundColor: 'rgba(139,92,246,0.35)' }]}><Text style={st.btnText}>{l}</Text></Pressable>)}</View>
          <Pressable accessibilityRole="button" hitSlop={12} onPress={tap} style={{ marginTop: 18 }}><Text style={st.small}>Passer</Text></Pressable>
        </Animated.View>) : null}
    </View>);
}
const st = StyleSheet.create({
  slot: { position: 'absolute', alignItems: 'center' },
  bubble: { backgroundColor: 'rgba(18,14,28,0.96)', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 13, borderWidth: 1, borderColor: 'rgba(214,206,238,0.32)' },
  text: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 19 },
  titre: { position: 'absolute', left: 16, right: 16, alignItems: 'center' }, big: { color: '#F6F2FF', fontFamily: font.num, fontSize: 52, lineHeight: 60 }, small: { color: 'rgba(222,214,245,0.85)', fontFamily: font.medium, fontSize: 14, textAlign: 'center' },
  lettre: { position: 'absolute', left: 34, right: 34 }, ligne: { color: '#EFEAFF', fontFamily: font.displayLight, fontSize: 21, lineHeight: 32, height: 44 },
  choix: { position: 'absolute', left: 16, right: 16, alignItems: 'center' }, btn: { minWidth: 92, paddingHorizontal: 14, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: 'rgba(24,19,38,0.95)' }, btnText: { color: c.text, fontFamily: font.semi, fontSize: 15 },
});
