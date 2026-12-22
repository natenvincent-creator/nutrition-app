import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Card, PressScale, c, font } from './ui';
import { Icon } from './icons';
import { hTap } from './haptics';
import { MealEntry, MealSlot, MicroKey } from './types';
import { MICROS } from './lib/nutrition';
import { MICRO_GROUPS, NUTRIENTS, NutrientKey } from './lib/nutrientInfo';
import { Breakdown, STATUS_LABEL, Status, breakdown, statusOf, targetOf } from './lib/nutrientBreakdown';

const DOTS = ['#B9A3FF', '#8FD9B6', '#E9B872', '#BCD9F5', '#F08A6C'];
const COLOR: Record<NutrientKey, string> = { protein: '#B9A3FF', carbs: '#E9B872', fat: '#8FD9B6', potassium: '#BCD9F5', magnesium: '#B9A3FF', calcium: '#BCD9F5', iron: '#F08A6C', zinc: '#8FD9B6', vitD: '#E9B872', b12: '#8FD9B6', fiber: '#8FD9B6', sodium: '#F08A6C', sugar: '#E9B872' };
const PILL: Record<Status, string> = { none: c.mute, sparse: c.mute, reached: c.mint, almost: c.mint, low: c.amber, ongoing: c.mute, ok: c.mint, near: c.amber, over: c.coral };
const fmt = (v: number) => (Math.abs(v) < 10 && v % 1 ? v.toFixed(1).replace('.', ',') : Math.round(v).toLocaleString('fr-FR'));

export type DayCtx = { todays: MealEntry[]; slots: MealSlot[]; macroTarget: { protein: number; carbs: number; fat: number }; pace: number };

/** Détail d'un nutriment : d'où il vient aujourd'hui, où en trouver, pourquoi. */
export function NutrientFiche({ k, ctx, onAdd, compact }: { k: NutrientKey; ctx: DayCtx; onAdd?: () => void; compact?: boolean }) {
  const info = NUTRIENTS[k], b = breakdown(ctx.todays, k, ctx.slots);
  const top = b.sources.slice(0, 5), rest = b.sources.slice(5).reduce((a, x) => a + x.amount, 0);
  const parts = [...top.map((x) => x.amount), ...(rest > 0 ? [rest] : [])], tot = parts.reduce((a, x) => a + x, 0);
  // macros : la barre suit les repas (petit-déjeuner, déjeuner…), les micros suivent les aliments
  const byMeal = compact ? ctx.slots.map((sl, i) => ({ name: sl.name, color: DOTS[i % 5], v: b.sources.filter((x) => x.meal === sl.name).reduce((a, x) => a + x.amount, 0) })).filter((x) => x.v > 0) : [];
  return (
    <Animated.View entering={FadeIn.duration(220)} style={{ paddingBottom: 6 }}>
      <Text style={sub}>D'où il vient aujourd'hui</Text>
      {tot > 0 ? (
        <>
          <View style={{ flexDirection: 'row', height: 9, borderRadius: 5, overflow: 'hidden', gap: 2, marginBottom: 8 }}>
            {(byMeal.length ? byMeal.map((x) => ({ v: x.v, color: x.color })) : parts.map((v, i) => ({ v, color: DOTS[i % 5] }))).map((x, i) => <View key={i} style={{ width: `${(x.v / tot) * 100}%`, backgroundColor: x.color }} />)}
          </View>
          {byMeal.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>{byMeal.map((x) => <View key={x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.color }} /><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5 }}>{x.name}</Text></View>)}</View> : null}
          {top.map((x, i) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}>
              {compact ? null : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: DOTS[i % 5] }} />}
              <Text numberOfLines={1} style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 13 }}>{x.name}<Text style={{ color: c.mute }}> · {x.meal}</Text></Text>
              <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 13 }}>{fmt(x.amount)} {info.unit}</Text>
            </View>))}
          {rest > 0 ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginLeft: 16 }}>+ {b.sources.length - 5} autres aliments : {fmt(rest)} {info.unit}</Text> : null}
        </>
      ) : <Text style={body}>{ctx.todays.length ? 'Aucun aliment noté aujourd\'hui n\'en apporte pour l\'instant.' : 'Note un repas pour voir d\'où il vient.'}</Text>}
      {b.unknown.length ? (
        <View style={{ flexDirection: 'row', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.22)', borderRadius: 12, padding: 10, marginTop: 8, backgroundColor: 'rgba(255,255,255,0.04)' }}>
          <Icon name="info" size={15} color={c.mute} />
          <Text style={{ flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 }}>
            <Text style={{ color: c.text, fontFamily: font.medium }}>{b.unknown.length} aliment{b.unknown.length > 1 ? 's' : ''} sans donnée</Text> : {b.unknown.slice(0, 3).map((x) => x.name).join(', ')}{b.unknown.length > 3 ? '…' : ''}. {info.limit ? 'Le total réel peut être plus élevé.' : 'Ton total est donc « au moins ' + fmt(b.total) + ' ' + info.unit + ' ».'}
          </Text>
        </View>) : null}

      {compact ? null : <><Text style={sub}>Où en trouver</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {info.where.map(([n, v]) => (
          <View key={n} style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.04)' }}>
            <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 12.5 }}>{n}</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}>≈ {fmt(v)} {info.unit} / 100 g</Text>
          </View>))}
      </View>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginTop: 4 }}>Valeurs approximatives, table Ciqual (Anses).</Text></>}

      <Text style={sub}>{info.limit ? 'Pourquoi le surveiller' : 'Pourquoi c\'est important'}</Text>
      <Text style={body}>{info.why}</Text>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 6, lineHeight: 15 }}>{info.ref}</Text>
      {onAdd && !info.limit && info.ideas.length ? (
        <Pressable hitSlop={8} onPress={() => { hTap(); onAdd(); }} style={{ alignSelf: 'flex-start', marginTop: 10, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' }}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>Ajouter un aliment</Text>
        </Pressable>) : null}
    </Animated.View>);
}
const sub = { color: c.mute, fontFamily: font.semi, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' as const, marginTop: 12, marginBottom: 6 };
const body = { color: '#D8D4E8', fontFamily: font.regular, fontSize: 13, lineHeight: 18 };

/** Ligne dépliante : nom, état, barre, valeur ; la flèche ouvre la fiche. */
function Row({ k, ctx, open, onToggle, first, onAdd }: { k: NutrientKey; ctx: DayCtx; open: boolean; onToggle: () => void; first: boolean; onAdd?: () => void }) {
  const info = NUTRIENTS[k], b = breakdown(ctx.todays, k, ctx.slots), target = targetOf(k, ctx.macroTarget);
  const st = statusOf(k, b, target, ctx.pace, ctx.todays.length);
  const pct = Math.min(1, target ? b.total / target : 0), part = b.unknown.length > 0 && b.coverage > 0;
  const color = COLOR[k], ph = part ? Math.min(0.12, 1 - pct) : 0;
  return (
    <View style={{ borderTopWidth: first ? 0 : 0.5, borderTopColor: 'rgba(255,255,255,0.09)' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${info.label}, en savoir plus`} accessibilityState={{ expanded: open }} onPress={() => { hTap(); onToggle(); }} style={{ paddingVertical: 11 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>{info.label}</Text>
            {STATUS_LABEL[st] ? <Text style={{ color: PILL[st], fontFamily: font.semi, fontSize: 10.5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: `${PILL[st]}26`, overflow: 'hidden' }}>{STATUS_LABEL[st]}</Text> : null}
          </View>
          <Text style={{ color: c.text, fontFamily: font.num, fontSize: 13.5, textAlign: 'right', flexShrink: 0 }}>
            {part && b.total > 0 ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}>au moins </Text> : null}{!b.total && b.unknown.length ? '—' : fmt(b.total)}<Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}> / {fmt(target)} {info.unit}</Text>
          </Text>
          <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icon name="chevron" size={15} color={open ? c.accentSoft : c.mute} /></View>
        </View>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 8, overflow: 'hidden', flexDirection: 'row' }}>
          <View style={{ width: `${pct * 100}%`, backgroundColor: color, borderRadius: 3 }} />
          {ph > 0 && b.total > 0 ? <View style={{ width: `${ph * 100}%`, backgroundColor: 'rgba(255,255,255,0.28)' }} /> : null}
        </View>
      </Pressable>
      {open ? <NutrientFiche k={k} ctx={ctx} onAdd={onAdd} /> : null}
    </View>);
}

/** Micronutriments : minéraux, vitamines et fibres, à surveiller. Une seule fiche ouverte à la fois. */
export function MicroGroups({ ctx, open, setOpen, onAdd }: { ctx: DayCtx; open: NutrientKey | null; setOpen: (k: NutrientKey | null) => void; onAdd?: () => void }) {
  return (
    <>
      {MICRO_GROUPS.map((g) => (
        <Card key={g.title}>
          <Text style={{ color: c.mute, fontFamily: font.medium, fontSize: 12.5, marginBottom: 2 }}>{g.title}</Text>
          {g.keys.map((k, i) => <Row key={k} k={k} ctx={ctx} first={i === 0} open={open === k} onToggle={() => setOpen(open === k ? null : k)} onAdd={onAdd} />)}
        </Card>))}
    </>);
}

/** Origine des macronutriments, directement dans l'accueil : une carte à onglets. */
export function MacroTabs({ ctx, open, setOpen, onAdd }: { ctx: DayCtx; open: NutrientKey | null; setOpen: (k: NutrientKey | null) => void; onAdd?: () => void }) {
  const ks: ('protein' | 'carbs' | 'fat')[] = ['protein', 'carbs', 'fat'];
  const cur = ks.find((k) => k === open) ?? 'protein', b = breakdown(ctx.todays, cur, ctx.slots);
  return (
    <Card pad={14} style={{ marginTop: -6, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 3, marginBottom: 10 }}>
        {ks.map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: cur === k }} onPress={() => { hTap(); setOpen(k); }} style={{ flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: 'center', backgroundColor: cur === k ? 'rgba(185,163,255,0.22)' : 'transparent' }}>
            <Text style={{ color: cur === k ? c.text : c.mute, fontFamily: font.medium, fontSize: 13 }}>{NUTRIENTS[k].label}</Text>
          </Pressable>))}
      </View>
      <Text style={{ color: c.mute, fontFamily: font.semi, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' }}>Origine · {fmt(b.total)} / {fmt(ctx.macroTarget[cur])} g</Text>
      <View style={{ marginTop: 6 }}><NutrientFiche key={cur} k={cur} ctx={ctx} onAdd={onAdd} compact /></View>
    </Card>);
}

/** Bilan du jour : ce qui manque, avec quelques idées. N'apparaît qu'une fois la journée bien entamée. */
export function BilanNutritionnel({ ctx, onOpen }: { ctx: DayCtx; onOpen: (k: NutrientKey) => void }) {
  if (!ctx.todays.length) return null;
  const keys = (Object.keys(MICROS) as MicroKey[]).filter((k) => !NUTRIENTS[k].limit);
  const rows = keys.map((k) => { const b = breakdown(ctx.todays, k, ctx.slots); return { k, st: statusOf(k, b, targetOf(k, ctx.macroTarget), ctx.pace, ctx.todays.length), r: b.total / targetOf(k, ctx.macroTarget) }; });
  const low = rows.filter((x) => x.st === 'low').sort((a, b) => a.r - b.r).slice(0, 3);
  const sparse = rows.filter((x) => x.st === 'sparse').length;
  if (ctx.pace < 0.5 && !low.length) return null;
  const names = low.map((x) => NUTRIENTS[x.k].label.toLowerCase());
  const ideas = [...new Set(low.flatMap((x) => NUTRIENTS[x.k].ideas.slice(0, 1)))].slice(0, 3);
  return (
    <PressScale onPress={() => low[0] && onOpen(low[0].k)}>
      <Card accent={c.accentSoft} pad={14} style={{ marginBottom: 10 }}>
        <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 11.5, letterSpacing: 0.4 }}>BILAN NUTRITIONNEL DU JOUR</Text>
        {low.length ? (
          <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 4 }}>
            <Text style={{ fontFamily: font.semi }}>{low.length} micronutriment{low.length > 1 ? 's' : ''} à compléter</Text> : {names.join(', ')}.{ideas.length ? <Text style={{ color: c.mute }}> Idées pour le prochain repas : {ideas.join(', ')}.</Text> : null}
          </Text>) : (
          <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 4 }}>Rien de particulier à compléter pour le moment.</Text>)}
        {sparse ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 4 }}>{sparse} micronutriment{sparse > 1 ? 's' : ''} peu renseigné{sparse > 1 ? 's' : ''} dans tes aliments : le bilan est partiel.</Text> : null}
      </Card>
    </PressScale>);
}
