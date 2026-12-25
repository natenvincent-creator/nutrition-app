/**
 * Kit commun de Holmos : l'échelle (textes, arrondis, espacements) et les composants que TOUTES les pages partagent.
 * Règle : une page n'écrit plus de taille de texte, d'arrondi ou de couleur à la main ; elle prend ce qui est ici.
 * Animations : transformations et opacité seulement (règles de fluidité).
 */
import { Still, StillKind } from './still';
import React, { useEffect, useState } from 'react';
import {Pressable, StyleSheet, Text, TextStyle, View, ViewStyle} from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { hTap } from './haptics';
import { c, font } from './ui';
import { humanError } from './lib/errors';
export { humanError } from './lib/errors';
export type { Problem } from './lib/errors';

// ───────────────────────── Échelle ─────────────────────────
/** 7 tailles de texte. Rien d'autre dans les pages. */
export const type = {
  display: { fontFamily: font.display, fontSize: 28, lineHeight: 34, color: c.text } as TextStyle, // titre de page
  title: { fontFamily: font.display, fontSize: 20, lineHeight: 26, color: c.text } as TextStyle, // titre de carte, de feuille
  headline: { fontFamily: font.semi, fontSize: 16, lineHeight: 22, color: c.text } as TextStyle, // ligne importante
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: c.text } as TextStyle,
  callout: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: c.text } as TextStyle, // boutons secondaires, valeurs
  footnote: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: c.mute } as TextStyle, // explications
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: c.mute } as TextStyle, // titres de section, unités
};
/** Chiffres (police maison) : 3 tailles. */
export const nums = {
  hero: { fontFamily: font.num, fontSize: 44, lineHeight: 50, color: c.text } as TextStyle,
  big: { fontFamily: font.num, fontSize: 24, lineHeight: 30, color: c.text } as TextStyle,
  small: { fontFamily: font.num, fontSize: 16, lineHeight: 20, color: c.text } as TextStyle,
};
/** 4 arrondis. */
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
/** Espacements par pas de 4. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
/** Surfaces communes. */
export const surface = {
  panel: { backgroundColor: 'rgba(19,17,25,0.97)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: radius.lg } as ViewStyle,
  hairline: 'rgba(255,255,255,0.06)',
  sheet: '#111016',
};

// ───────────────────────── Titres ─────────────────────────
/** En-tête des onglets : sur-titre discret (date, contexte) + titre de page, même place et même taille partout. */
export function PageHeader({ title, sub, right, subRight, style }: { title: string; sub?: string; right?: React.ReactNode; subRight?: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: space.sm, marginBottom: space.md }, style]}>
      <View style={{ flex: 1 }}>
        {!!sub && (subRight ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text numberOfLines={1} style={[type.footnote, { flexShrink: 1 }]}>{sub}</Text>{subRight}</View> : <Text numberOfLines={1} style={type.footnote}>{sub}</Text>)}
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={type.display}>{title}</Text>
      </View>
      {right}
    </View>);
}
/** Titre de section (au-dessus d'un groupe de lignes ou de cartes). */
export function SectionTitle({ title, right, style }: { title: string; right?: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg, marginBottom: space.sm, paddingHorizontal: space.xs }, style]}>
      <Text accessibilityRole="header" style={type.caption}>{title}</Text>
      {right}
    </View>);
}

// ───────────────────────── Listes ─────────────────────────
/** Groupe de lignes dans un panneau mat (réglages, listes). */
export function ListGroup({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[surface.panel, { overflow: 'hidden', borderRadius: radius.md + 2 }, style]}>
      {items.map((ch, i) => <View key={i} style={i < items.length - 1 ? { borderBottomWidth: 1, borderBottomColor: surface.hairline } : null}>{ch}</View>)}
    </View>);
}
/** Ligne : icône, libellé (+ sous-titre), valeur à droite, chevron si elle ouvre quelque chose. */
export function ListRow({ icon, label, sub, value, onPress, destructive, right, iconColor }: { icon?: IconName; label: string; sub?: string; value?: string; onPress?: () => void; destructive?: boolean; right?: React.ReactNode; iconColor?: string }) {
  const col = destructive ? c.bad : c.text;
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: 14 }}>
      {icon && <Icon name={icon} size={20} color={destructive ? c.bad : iconColor ?? c.accentSoft} />}
      <View style={{ flex: 1 }}>
        <Text style={[type.callout, { fontSize: 15, color: col }]}>{label}</Text>
        {!!sub && <Text style={type.footnote}>{sub}</Text>}
      </View>
      {!!value && <Text numberOfLines={1} style={[type.footnote, { fontSize: 14, maxWidth: 140 }]}>{value}</Text>}
      {right}
      {onPress && !right && <Icon name="chevron" size={16} color="#7E7992" />}
    </View>);
  if (!onPress) return inner;
  return <Pressable accessibilityRole="button" onPress={() => { hTap(); onPress(); }} android_ripple={{ color: 'rgba(255,255,255,0.06)' }}>{inner}</Pressable>;
}

// ───────────────────────── Boutons ─────────────────────────
type Variant = 'primary' | 'secondary' | 'destructive' | 'plain';
/** Trois boutons, toujours pareils : principal (clair), secondaire (contour), destructif (rouge), + lien discret. */
export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style }: { title: string; onPress: () => void; variant?: Variant; loading?: boolean; disabled?: boolean; icon?: IconName; style?: ViewStyle }) {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  const off = disabled || loading;
  const bg = variant === 'primary' ? c.light : variant === 'destructive' ? 'rgba(240,138,108,0.14)' : 'transparent';
  const fg = variant === 'primary' ? c.ink : variant === 'destructive' ? c.bad : variant === 'plain' ? c.mute : c.text;
  const border = variant === 'secondary' ? 'rgba(255,255,255,0.14)' : variant === 'destructive' ? 'rgba(240,138,108,0.4)' : 'transparent';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off}
      onPress={() => { hTap(); onPress(); }} onPressIn={() => (sc.value = withTiming(0.97, { duration: 90 }))} onPressOut={() => (sc.value = withTiming(1, { duration: 140 }))}>
      <Animated.View style={[{ height: variant === 'plain' ? 44 : 50, borderRadius: radius.md, backgroundColor: bg, borderWidth: 1, borderColor: border, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, opacity: disabled ? 0.45 : 1 }, st, style]}>
        {loading ? <Dots color={fg} /> : <>
          {icon && <Icon name={icon} size={18} color={fg} />}
          <Text numberOfLines={1} style={{ color: fg, fontFamily: variant === 'primary' ? font.semi : font.medium, fontSize: 15 }}>{title}</Text>
        </>}
      </Animated.View>
    </Pressable>);
}

/** Trois points qui respirent (chargement court, « Olos réfléchit »). */
export function Dots({ color = c.accentSoft, size = 6 }: { color?: string; size?: number }) {
  return <View accessibilityLabel="Chargement" style={{ flexDirection: 'row', gap: size * 0.8, alignItems: 'center' }}>{[0, 1, 2].map((i) => <Dot key={i} i={i} color={color} size={size} />)}</View>;
}
function Dot({ i, color, size }: { i: number; color: string; size: number }) {
  const v = useSharedValue(0.3);
  useEffect(() => { const t = setTimeout(() => { v.value = withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0.3, { duration: 380 })), -1); }, i * 160); return () => clearTimeout(t); }, []);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.8 + 0.25 * v.value }] }));
  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, st]} />;
}

// ───────────────────────── États ─────────────────────────
/** Bloc de chargement aux formes du vrai contenu (remplace le texte « ... » et la roue grise). */
export function Skeleton({ w = '100%', h = 12, r = 6, style }: { w?: number | `${number}%`; h?: number; r?: number; style?: ViewStyle }) {
  const v = useSharedValue(0.45);
  useEffect(() => { v.value = withRepeat(withTiming(0.9, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true); }, []);
  const st = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[{ width: w as any, height: h, borderRadius: r, backgroundColor: 'rgba(255,255,255,0.09)' }, st, style]} />;
}
/** Lignes de liste en chargement (aliments, séances…). */
export function SkeletonRows({ n = 3 }: { n?: number }) {
  return (
    <ListGroup>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.lg }}>
          <Skeleton w={40} h={40} r={12} />
          <View style={{ flex: 1, gap: 8 }}><Skeleton w="62%" /><Skeleton w="38%" h={10} /></View>
          <Skeleton w={44} h={14} />
        </View>))}
    </ListGroup>);
}

const STILL: Partial<Record<IconName, StillKind>> = { dumbbell: 'bar', camera: 'frame', scale: 'column', run: 'path', book2: 'book' };
/** État vide : l'objet qui attend d'être rempli, une phrase, une action. Jamais une page blanche ni une phrase grise seule. */
export function EmptyState({ icon = 'sparkle', still, title, body, action, onAction, secondary, onSecondary, children, style }: {
  icon?: IconName; still?: StillKind; title: string; body?: string; action?: string; onAction?: () => void; secondary?: string; onSecondary?: () => void; children?: React.ReactNode; style?: ViewStyle;
}) {
  return (
    <Animated.View entering={FadeIn.duration(260)} style={[surface.panel, { overflow: 'hidden', paddingTop: space.lg, marginBottom: space.md }, style]}>
      <Still kind={still ?? STILL[icon] ?? 'jar'} />
      <View style={{ padding: space.lg, gap: 6 }}>
        <Text style={type.title}>{title}</Text>
        {!!body && <Text style={[type.footnote, { fontSize: 14, lineHeight: 20 }]}>{body}</Text>}
        {!!action && onAction && <View style={{ marginTop: space.sm }}><Button title={action} onPress={onAction} /></View>}
        {!!secondary && onSecondary && <Button variant="plain" title={secondary} onPress={onSecondary} />}
        {children}
      </View>
    </Animated.View>);
}

/** Carte d'erreur dans une page (avec actions adaptées passées par la page). */
export function ErrorState({ error, actions, style }: { error: any; actions?: { title: string; onPress: () => void; variant?: Variant }[]; style?: ViewStyle }) {
  const p = humanError(error);
  const icon: IconName = p.kind === 'offline' ? 'cloud' : p.kind === 'quota' ? 'clock' : p.kind === 'auth' ? 'user' : p.kind === 'photo' ? 'camera' : 'bulb';
  return (
    <Animated.View entering={FadeIn.duration(220)} style={[surface.panel, { padding: space.lg, gap: space.sm, marginBottom: space.md }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(233,184,114,0.12)', borderWidth: 1, borderColor: 'rgba(233,184,114,0.35)' }}><Icon name={icon} size={20} color={c.amber} /></View>
        <Text style={[type.title, { flex: 1 }]}>{p.title}</Text>
      </View>
      <Text style={[type.footnote, { fontSize: 14, lineHeight: 20 }]}>{p.body}</Text>
      {actions?.map((a, i) => <Button key={i} title={a.title} onPress={a.onPress} variant={a.variant ?? (i === 0 ? 'primary' : 'secondary')} />)}
    </Animated.View>);
}

// ───────────────────────── Feuille du bas (remplace Alert.alert) ─────────────────────────
export type SheetButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type SheetReq = { id: number; title: string; message?: string; buttons: SheetButton[] };
let push: ((r: SheetReq) => void) | null = null, open = false;
/** Une fenêtre de choix est ouverte (Olos ne se met pas en scène par-dessus). */
export const sheetOpen = () => open;
let seq = 0;
/** Même usage qu'Alert.alert(titre, message, boutons), mais dessiné aux couleurs de Holmos. */
export function alert(title: string, message?: string, buttons?: SheetButton[]) {
  const req = { id: ++seq, title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] };
  if (push) push(req); else console.warn(title, message);
}
/** À monter une fois, au-dessus de la navigation. */
export function SheetHost() {
  const [q, setQ] = useState<SheetReq[]>([]);
  useEffect(() => { push = (r) => setQ((x) => [...x, r]); return () => { push = null; }; }, []);
  const cur = q[0]; open = !!cur;
  if (!cur) return null;
  return <Sheet key={cur.id} req={cur} onClose={() => setQ((x) => x.slice(1))} />;
}
function Sheet({ req, onClose }: { req: SheetReq; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }); }, []);
  const scrim = useAnimatedStyle(() => ({ opacity: v.value }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - v.value) * 380 }] }));
  const close = (b?: SheetButton) => {
    v.value = withTiming(0, { duration: 180, easing: Easing.in(Easing.cubic) });
    setTimeout(() => { onClose(); b?.onPress?.(); }, 190);
  };
  const cancel = req.buttons.find((b) => b.style === 'cancel');
  const main = req.buttons.filter((b) => b.style !== 'cancel');
  // Un seul bouton neutre (« OK ») : simple information, bouton secondaire.
  const info = main.length === 1 && !cancel && main[0].style !== 'destructive';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,4,8,0.62)' }, scrim]}>
        <Pressable accessibilityLabel="Fermer" style={{ flex: 1 }} onPress={() => close(cancel)} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: surface.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: 'rgba(201,184,255,0.22)', paddingHorizontal: space.xl - 4, paddingTop: space.sm + 2, paddingBottom: Math.max(ins.bottom, 12) + space.lg, gap: space.md }, panel]}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: space.xs }} />
        <Text accessibilityRole="header" style={type.title}>{req.title}</Text>
        {!!req.message && <Text style={[type.footnote, { fontSize: 14, lineHeight: 21 }]}>{req.message}</Text>}
        <View style={{ gap: space.sm, marginTop: space.xs }}>
          {main.map((b, i) => <Button key={i} title={b.text} variant={b.style === 'destructive' ? 'destructive' : info ? 'secondary' : i === 0 ? 'primary' : 'secondary'} onPress={() => close(b)} />)}
          {cancel && <Button variant="plain" title={cancel.text} onPress={() => close(cancel)} />}
        </View>
      </Animated.View>
    </View>);
}
