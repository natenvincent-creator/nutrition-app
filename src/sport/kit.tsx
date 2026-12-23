import React, { useEffect, useRef } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, Vibration, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../icons';
import { c, font } from '../ui';
import { hSuccess, hTap, hTick } from '../haptics';
import { Mannequin } from './Mannequin';
import { GROUP_LOOK, info, liftGroup } from '../data/liftInfo';
import { live, useLive } from './live';
import { play } from '../orb/sounds';
import { cancel, restAlarm } from '../services/notify';
import { clearChrono, showChrono } from './focus';
import { sessionNative } from './session';
import { useOrbActions } from '../orb/OrbContext';

export const groupColor = (id: string) => { const g = liftGroup(id); return g ? GROUP_LOOK[g].color : c.accentSoft; };

/** Vignette d'exercice : illustration au trait fin dans un médaillon de verre teinté par le groupe musculaire. */
export const Thumb = React.memo(function Thumb({ id, size = 56, pose, color, animate }: { id?: string; size?: number; pose?: any; color?: string; animate?: boolean }) {
  const col = color ?? (id ? groupColor(id) : c.accentSoft);
  return (
    <View style={[k.thumb, { width: size, height: size, borderRadius: size * 0.3, borderColor: `${col}40` }]}>
      <LinearGradient colors={[`${col}26`, 'rgba(255,255,255,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Mannequin id={id} pose={pose} size={size * 0.92} animate={animate} />
    </View>);
});

/** Bouton rond à icône (trait fin). */
export const IconBtn = ({ name, onPress, size = 40, color = c.text, tint, label }: { name: IconName; onPress: () => void; size?: number; color?: string; tint?: string; label?: string }) => (
  <Pressable accessibilityLabel={label} hitSlop={8} onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [k.iconBtn, { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.6 : 1 }, tint ? { backgroundColor: `${tint}22`, borderColor: `${tint}66` } : null]}>
    <Icon name={name} size={size * 0.5} color={color} />
  </Pressable>);

/** Réglage +/- avec valeur centrale (charge, reps, séries, repos). */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, format, big }: { label?: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; format?: (v: number) => string; big?: boolean }) {
  const set = (v: number) => { hTick(); onChange(Math.max(min, Math.min(max, Math.round(v * 100) / 100))); };
  const b = big ? 46 : 34;
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      {label ? <Text style={k.stepLabel}>{label}</Text> : null}
      <View style={[k.stepper, big && { paddingVertical: 6 }]}>
        <Pressable hitSlop={6} onPress={() => set(value - step)} style={[k.stepBtn, { width: b, height: b, borderRadius: b / 2 }]}><Icon name="minus" size={b * 0.45} color={c.text} /></Pressable>
        <Text style={[k.stepVal, big && { fontSize: 26 }]} numberOfLines={1}>{format ? format(value) : value}</Text>
        <Pressable hitSlop={6} onPress={() => set(value + step)} style={[k.stepBtn, { width: b, height: b, borderRadius: b / 2 }]}><Icon name="plus" size={b * 0.45} color={c.text} /></Pressable>
      </View>
    </View>);
}

export const SectionHead = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => (
  <View style={k.sectionHead}>
    <Text style={k.sectionTitle}>{title}</Text>
    {action ? <Pressable hitSlop={8} onPress={() => { hTap(); onAction?.(); }}><Text style={k.sectionAction}>{action}</Text></Pressable> : null}
  </View>);

export const Pill = ({ text, color = c.accentSoft, style }: { text: string; color?: string; style?: ViewStyle }) => (
  <View style={[k.pill, { borderColor: `${color}55`, backgroundColor: `${color}14` }, style]}><Text style={[k.pillText, { color }]}>{text}</Text></View>);

/** Grand bouton principal en dégradé (actions de la séance). */
export const BigBtn = ({ title, icon, onPress, color = c.accent, ghost, style }: { title: string; icon?: IconName; onPress: () => void; color?: string; ghost?: boolean; style?: ViewStyle }) => (
  <Pressable onPress={() => { hTap(); onPress(); }} style={({ pressed }) => [k.big, ghost && { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: c.border, shadowOpacity: 0 }, { shadowColor: color, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
    {/* Bouton principal mat et clair (la lumière violette est réservée à Olos) ; couleur pleine pour les autres tons. */}
    {!ghost && <View style={[StyleSheet.absoluteFill, { backgroundColor: color === c.accent ? c.light : color }]} />}
    {icon ? <Icon name={icon} size={20} color={ghost ? c.text : c.ink} stroke={1.8} /> : null}
    <Text style={[k.bigText, { color: ghost ? c.text : c.ink }]}>{title}</Text>
  </Pressable>);

// ───── Minuteur de repos ─────
let notifId: string | null = null;
/** kind 'timer' : minuteur d'un mouvement guidé (cardio, tenue, étirement) au lieu d'un repos. */
export function startRest(sec: number, exerciseId?: string, kind: 'rest' | 'timer' = 'rest') {
  const at = Date.now() + sec * 1000;
  const cur = live.get(), it = cur?.items.find((x) => x.exerciseId === exerciseId);
  armRest(at, kind, kind === 'rest' ? `Ensuite : ${it?.name ?? 'série suivante'}` : 'En cours', it?.name);
  live.set((l) => ({ ...l, restEnd: at, restTotal: sec, restFor: exerciseId, restKind: kind }));
}
export function adjustRest(d: number) {
  const l = live.get(); if (!l?.restEnd) return;
  const end = Math.max(Date.now() + 1000, l.restEnd + d * 1000);
  armRest(end, l.restKind ?? 'rest', 'Temps ajusté');
  live.set((x) => ({ ...x, restEnd: end, restTotal: Math.max(1, x.restTotal + d) }));
}
export function stopRest() { cancel(notifId); notifId = null; if (!sessionNative) clearChrono(); live.set((l) => ({ ...l, restEnd: null })); }
/** Ancien APK : notification planifiée + chrono simple. Avec le service de séance, c'est lui qui suit `restEnd` et qui sonne. */
function armRest(at: number, kind: 'rest' | 'timer', sub: string, name?: string) {
  cancel(notifId); notifId = null;
  if (sessionNative) return;
  showChrono(at, kind === 'rest' ? 'Repos' : (name ?? 'Minuteur'), sub);
  (kind === 'rest' ? restAlarm('Repos terminé', 'Série suivante, on y retourne.', at) : restAlarm('Temps écoulé', 'On passe à la suite.', at)).then((id) => (notifId = id));
}

/**
 * Veille globale (montée une fois dans l'app) : décompte sonore sur les 3 dernières secondes,
 * puis alarme cristalline + vibration + message d'Olos, quelle que soit la page ouverte.
 */
export function LiveTicker() {
  const l = useLive();
  const { say } = useOrbActions();
  const beeped = useRef(0);
  useEffect(() => {
    if (!l?.restEnd) return;
    const end = l.restEnd;
    const t = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 3 && left > 0 && beeped.current !== left) { beeped.current = left; play('tap', true); hTick(); }
      if (left <= 0) {
        clearInterval(t); beeped.current = 0;
        // App ouverte : l'alarme d'Holmos sonne et remplace la notification. App en arrière-plan : on laisse la
        // notification système sonner (l'annuler ici, au même instant, l'empêchait parfois de s'afficher).
        // De retour dans l'app bien après la fin : le repos a déjà sonné, on ne le refait pas.
        if (left < -2) { cancel(notifId); notifId = null; live.set((x) => (x.restEnd === end ? { ...x, restEnd: null } : x)); return; }
        if (AppState.currentState === 'active') { play('alarm', true); hSuccess(); Vibration.vibrate([0, 350, 180, 350]); cancel(notifId); }
        notifId = null;
        say(live.get()?.restKind === 'timer' ? 'Temps écoulé. On enchaîne.' : 'Repos terminé. Série suivante.', 'ok');
        live.set((x) => (x.restEnd === end ? { ...x, restEnd: null } : x));
      }
    }, 250);
    return () => clearInterval(t);
  }, [l?.restEnd]);
  return null;
}

export const k = StyleSheet.create({
  thumb: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.03)' },
  iconBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: c.border },
  stepLabel: { color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginBottom: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 999, borderWidth: 1, borderColor: c.border, padding: 3 },
  stepBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
  stepVal: { color: c.text, fontFamily: font.bold, fontSize: 17, letterSpacing: -0.3, flexShrink: 1, textAlign: 'center', paddingHorizontal: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 10 },
  sectionTitle: { color: c.text, fontFamily: font.display, fontSize: 19 },
  sectionAction: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, borderWidth: 1, marginRight: 6, marginBottom: 6 },
  pillText: { fontFamily: font.semi, fontSize: 11.5 },
  big: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 18, paddingVertical: 17, overflow: 'hidden', shadowOpacity: 0 },
  bigText: { color: c.ink, fontFamily: font.medium, fontSize: 16 },
});

/** Barre d'action en bas de page, à droite d'Olos (qui reste chez lui en bas à gauche). */
export function useFooter() {
  const ins = useSafeAreaInsets();
  return { position: 'absolute' as const, left: 96, right: 16, bottom: Math.max(ins.bottom, 10) + 14 };
}
