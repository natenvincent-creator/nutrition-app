import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card, PressScale, c, font } from './ui';
import { Icon } from './icons';
import { FoodBadge } from './foodIcons';
import { Discovery } from './lib/discoveries';
import { Forecast } from './lib/forecast';
import { Round, Trajectory, Versus } from './lib/versus';
import { Swap } from './lib/swap';
import Svg, { Circle, Path } from 'react-native-svg';
import { hSuccess, hTap } from './haptics';
import { Thumb } from './sport/kit';
import { Cand, Equivalent, restEquivalents, rescueSnacks, candText, snackTitle, snackTotal } from './lib/gadgets';

const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

/** Une pastille d'aliment : icône, quantité, nom et valeurs. */
function Item({ x, i }: { x: Cand; i: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(i * 90).duration(320)} style={st.item}>
      <FoodBadge name={x.name} size={34} />
      <View>
        <Text style={st.itemT}>{candText(x)}</Text>
        <Text style={st.itemS}>{n(x.macros.kcal)} kcal · {n(x.macros.protein)} g de protéines</Text>
      </View>
    </Animated.View>);
}

/** « Il te reste… » : les calories restantes traduites en aliments que tu manges déjà. Un appui sur Autre idée change la combinaison. */
export function RestantEnAliments({ left, cands, onAdd }: { left: { kcal: number; protein: number }; cands: Cand[]; onAdd: (items: Cand[]) => void }) {
  const ideas = useMemo(() => restEquivalents(left, cands), [Math.round(left.kcal / 10), Math.round(left.protein / 3), cands.length]);
  const [k, setK] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const cur = ideas[k % Math.max(1, ideas.length)];
  if (!cur) return null;
  const t = snackTotal(cur);
  const key = cur.map((x) => x.key).join('|');
  return (
    <Card accent={c.accentSoft} pad={14}>
      <Text style={st.lab}>IL TE RESTE ≈</Text>
      <View key={key} style={{ gap: 7, marginTop: 8 }}>{cur.map((x, i) => <Item key={x.key} x={x} i={i} />)}</View>
      <Text style={st.sum}>{n(t.kcal)} kcal · {n(t.protein)} g de protéines sur {n(left.kcal)} kcal et {n(left.protein)} g restants</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {ideas.length > 1 && <Pressable onPress={() => { hTap(); setK(k + 1); setDone(null); }} style={st.ghost}><Icon name="swap" size={14} color={c.accentSoft} /><Text style={st.ghostT}>Autre idée</Text></Pressable>}
        <Pressable onPress={() => { if (done === key) return; hSuccess(); onAdd(cur); setDone(key); }} style={st.solid}>
          <Text style={st.solidT}>{done === key ? 'Noté' : 'Ajouter'}</Text>
        </Pressable>
      </View>
    </Card>);
}

/** Bouton du soir : visible quand il manque des protéines. Ouvre la feuille « Sauve ma journée ». */
export function SauveMaJourneeButton({ pLeft, onPress }: { pLeft: number; onPress: () => void }) {
  return (
    <PressScale onPress={onPress}>
      <Card glow pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="sparkle" size={22} color={c.accentSoft} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Sauve ma journée</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Il te manque {n(pLeft)} g de protéines. Trois en-cas pour les combler.</Text>
          </View>
          <Icon name="chevron" size={18} color={c.mute} />
        </View>
      </Card>
    </PressScale>);
}

/** Feuille « Sauve ma journée » : trois en-cas à cocher, la jauge de protéines monte en direct, un seul appui pour tout noter. */
export function SauveMaJournee({ open, onClose, left, pTarget, pEaten, cands, onAdd }: {
  open: boolean; onClose: () => void; left: { kcal: number; protein: number }; pTarget: number; pEaten: number; cands: Cand[]; onAdd: (items: Cand[]) => void;
}) {
  const snacks = useMemo(() => (open ? rescueSnacks(left, cands) : []), [open, Math.round(left.kcal / 10), Math.round(left.protein / 3), cands.length]);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const chosen = snacks.filter((_, i) => sel.has(i)).flat();
  const t = snackTotal(chosen);
  const p = pEaten + t.protein, kc = left.kcal - t.kcal;
  const toggle = (i: number) => { hTap(); setSel((s) => { const x = new Set(s); x.has(i) ? x.delete(i) : x.add(i); return x; }); };
  const close = () => { setSel(new Set()); onClose(); };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={st.scrim} onPress={close} />
      <View style={st.sheet}>
        <View style={st.grab} />
        <Text style={st.lab}>SAUVE MA JOURNÉE</Text>
        <Text style={st.sheetT}>Il te manque {n(left.protein)} g de protéines</Text>
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 18 }}>{n(p)} g</Text>
            <Text style={st.itemS}>cible {n(pTarget)} g</Text>
          </View>
          <View style={st.bar}><Animated.View style={[st.barFill, { width: `${Math.min(100, (p / Math.max(1, pTarget)) * 100)}%` }]} /></View>
          <Text style={[st.itemS, { marginTop: 6 }]}>Calories restantes : {n(Math.max(0, kc))}{kc < 0 ? ` (dépassement de ${n(-kc)})` : ''}</Text>
        </View>
        {snacks.length === 0 && <Text style={[st.itemS, { marginVertical: 16 }]}>Pas d'en-cas qui tienne dans tes calories restantes. Une boisson protéinée légère ou de l'eau suffisent pour ce soir.</Text>}
        {snacks.map((s, i) => { const tt = snackTotal(s), on = sel.has(i); return (
          <Animated.View key={i} entering={FadeInDown.delay(80 + i * 90).duration(300)}>
            <Pressable onPress={() => toggle(i)} style={[st.snack, on && { borderColor: c.accent, backgroundColor: 'rgba(155,123,255,0.12)' }]}>
              <FoodBadge name={s[0].name} size={38} />
              <View style={{ flex: 1 }}>
                <Text style={st.itemT} numberOfLines={2}>{snackTitle(s)}</Text>
                <Text style={st.itemS}>{s[0].kind === 'sale' ? 'Salé' : s[0].kind === 'sucre' ? 'Sucré' : 'Boisson'} · {n(tt.kcal)} kcal</Text>
              </View>
              <Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 15 }}>+{n(tt.protein)} g</Text>
              <View style={[st.check, on && { backgroundColor: c.accent, borderColor: c.accent }]}>{on && <Icon name="check" size={13} color="#150F22" stroke={2.6} />}</View>
            </Pressable>
          </Animated.View>); })}
        <Pressable disabled={!chosen.length} onPress={() => { hSuccess(); onAdd(chosen); close(); }} style={[st.solid, { marginTop: 12, opacity: chosen.length ? 1 : 0.4 }]}>
          <Text style={st.solidT}>{chosen.length ? `Ajouter la sélection (+${n(t.protein)} g)` : 'Choisis un en-cas'}</Text>
        </Pressable>
      </View>
    </Modal>);
}

const st = StyleSheet.create({
  lab: { color: c.accentSoft, fontFamily: font.semi, fontSize: 11.5, letterSpacing: 0.5 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 14, backgroundColor: 'rgba(155,123,255,0.10)', borderWidth: 1, borderColor: 'rgba(185,163,255,0.28)' },
  itemT: { color: c.text, fontFamily: font.semi, fontSize: 14.5 }, itemS: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  sum: { color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 8 },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' },
  ghostT: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  solid: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 999, backgroundColor: c.light },
  solidT: { color: c.ink, fontFamily: font.semi, fontSize: 14 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,3,8,0.6)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#14111d', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: 'rgba(185,163,255,0.3)', padding: 18, paddingBottom: 34 },
  grab: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 12 },
  sheetT: { color: c.text, fontFamily: font.display, fontSize: 21, marginTop: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginTop: 6 },
  barFill: { height: 6, borderRadius: 3, backgroundColor: c.accentSoft },
  snack: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  pill: { marginTop: 8, paddingVertical: 7, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1 },
  round: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.08)' },
  tag: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(143,217,182,0.15)' },
  tagT: { color: c.mint, fontFamily: font.semi, fontSize: 12 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
});

/** « Machine prise » : trois exercices équivalents, classés par ressemblance, avec la charge conseillée. */
export function MachinePrise({ name, eq, onPick, onClose, bottom }: { name: string; eq: Equivalent[]; onPick: (e: Equivalent, forever: boolean) => void; onClose: () => void; bottom: number }) {
  const [sel, setSel] = useState(0);
  const cur = eq[sel];
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable onPress={onClose} style={st.scrim} />
      <View style={[st.sheet, { paddingBottom: Math.max(bottom, 12) + 24 }]}>
        <View style={st.grab} />
        <Text style={st.lab}>MACHINE PRISE</Text>
        <Text style={st.sheetT}>Équivalents à {name.toLowerCase()}</Text>
        <Text style={st.itemS}>Même muscle, même mouvement. Classés par ressemblance.</Text>
        {eq.length === 0 && <Text style={[st.itemS, { marginVertical: 16 }]}>Aucun équivalent trouvé pour cet exercice.</Text>}
        {eq.map((e, i) => (
          <Animated.View key={e.id} entering={FadeInDown.delay(80 + i * 90).duration(300)}>
            <Pressable onPress={() => { hTap(); setSel(i); }} style={[st.snack, sel === i && { borderColor: c.accent, backgroundColor: 'rgba(155,123,255,0.12)' }]}>
              <Thumb id={e.id} size={50} animate={sel === i} />
              <View style={{ flex: 1 }}>
                <Text style={st.itemT} numberOfLines={2}>{e.name}</Text>
                <Text style={st.itemS}>{e.gear} · {e.kg > 0 ? `conseillé ${String(e.kg).replace('.', ',')} kg × ${e.reps}` : `${e.reps} répétitions`}{e.fromHistory ? ' (ton dernier poids)' : ''}</Text>
              </View>
              <Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 15 }}>{e.score} %</Text>
            </Pressable>
          </Animated.View>))}
        {cur && <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Pressable onPress={() => { hSuccess(); onPick(cur, false); }} style={st.solid}><Text style={st.solidT}>Pour cette séance</Text></Pressable>
          <Pressable onPress={() => { hSuccess(); onPick(cur, true); }} style={[st.solid, { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' }]}><Text style={[st.solidT, { color: c.accentSoft }]}>Pour toujours</Text></Pressable>
        </View>}
      </View>
    </View>);
}

/** « Le savais-tu ? » : jusqu'à 3 découvertes tirées de tes données, à balayer. Le calcul et le nombre de jours restent visibles. */
export function LeSavaisTu({ items }: { items: Discovery[] }) {
  const [w, setW] = useState(0);
  const [page, setPage] = useState(0);
  if (!items.length) return null;
  return (
    <Card accent={c.accentSoft} pad={14}>
      <Text style={st.lab}>LE SAVAIS-TU ?</Text>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: 8 }}>
        {w > 0 && <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}>
          {items.map((d) => {
            const mx = Math.max(d.a.v, d.b.v, 1);
            return (
              <View key={d.id} style={{ width: w, paddingRight: 4 }}>
                <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15, lineHeight: 21 }}>{d.text}</Text>
                {[d.a, d.b].map((r, i) => (
                  <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <Text style={[st.itemS, { width: 86 }]}>{r.label}</Text>
                    <View style={[st.bar, { flex: 1, marginTop: 0 }]}><View style={[st.barFill, { width: `${(r.v / mx) * 100}%`, backgroundColor: i ? c.mint : c.accentSoft }]} /></View>
                    <Text style={[st.itemS, { width: 62, textAlign: 'right', color: c.text }]}>{n(r.v)} {d.unit}</Text>
                  </View>))}
                <Text style={[st.itemS, { marginTop: 8 }]}>{d.detail}</Text>
              </View>);
          })}
        </ScrollView>}
      </View>
      {items.length > 1 && <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 8 }}>{items.map((d, i) => <View key={d.id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === page ? c.accentSoft : 'rgba(255,255,255,0.2)' }} />)}</View>}
    </Card>);
}

const f1 = (v: number) => v.toFixed(1).replace('.', ',');
/** « Machine à voyager » : trois cartes (1, 3 et 6 mois) avec le poids estimé et ce qu'il faut ajuster. */
export function MachineAVoyager({ fc }: { fc: Forecast }) {
  return (
    <View>
      <Text style={[st.lab, { marginHorizontal: 20, marginBottom: 2 }]}>MACHINE À VOYAGER</Text>
      <Text style={[st.itemS, { marginHorizontal: 20, marginBottom: 6 }]}>Ton poids si tu gardes ton rythme des 4 dernières semaines ({fc.rate >= 0 ? '+' : ''}{f1(fc.rate)} kg par semaine). Une estimation, pas une promesse.</Text>
      {fc.cards.map((m, i) => (
        <Animated.View key={m.months} entering={FadeInDown.delay(i * 110).duration(320)}>
          <Card pad={14}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={st.lab}>DANS {m.months} MOIS</Text>
              <Text style={{ color: m.tone === 'ok' ? c.mint : c.amber, fontFamily: font.semi, fontSize: 14 }}>{m.delta >= 0 ? '+' : '−'}{f1(Math.abs(m.delta))} kg</Text>
            </View>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 30, marginTop: 2 }}>{f1(m.kg)} kg</Text>
            <Text style={[st.itemS, { marginTop: 2 }]}>{m.text}</Text>
          </Card>
        </Animated.View>))}
    </View>);
}

const Spark = ({ pts, color, w = 240, h = 40 }: { pts: number[]; color: string; w?: number; h?: number }) => {
  const mn = Math.min(...pts), mx = Math.max(...pts), X = (i: number) => 4 + (i * (w - 8)) / (pts.length - 1), Y = (v: number) => h - 6 - ((v - mn) / (mx - mn || 1)) * (h - 14);
  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
      <Path d={pts.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ')} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={X(pts.length - 1)} cy={Y(pts[pts.length - 1])} r={4.5} fill="#fff" />
    </Svg>);
};

/** « Toi contre toi » en fin de séance : pastille et phrase, duel exercice par exercice, trajectoire de force sur 3 mois. */
export function TonContreToi({ v, tr, title }: { v: Versus | null; tr: Trajectory[]; title: string }) {
  if (!v && !tr.length) return null;
  const d = v ? new Date(v.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  const col = (x: Round['verdict']) => (x === 'win' ? c.mint : x === 'loss' ? c.amber : c.mute);
  return (
    <Card accent={c.accentSoft} pad={14} style={{ marginTop: 14 }}>
      <Text style={st.lab}>TOI CONTRE TOI · {title.toUpperCase()}</Text>
      {v && <>
        <View style={{ alignItems: 'center', marginTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <View style={{ alignItems: 'center' }}><Text style={st.itemS}>{d}</Text><Text style={{ color: c.mute, fontFamily: font.num, fontSize: 40 }}>{v.losses}</Text></View>
            <Text style={st.itemS}>contre</Text>
            <View style={{ alignItems: 'center' }}><Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 12 }}>Aujourd'hui</Text><Text style={{ color: c.mint, fontFamily: font.num, fontSize: 40 }}>{v.wins}</Text></View>
          </View>
          {v.pct != null && <View style={[st.pill, { borderColor: v.pct >= 0 ? 'rgba(143,217,182,0.5)' : 'rgba(233,184,114,0.5)', backgroundColor: v.pct >= 0 ? 'rgba(143,217,182,0.14)' : 'rgba(233,184,114,0.12)' }]}><Text style={{ color: v.pct >= 0 ? c.mint : c.amber, fontFamily: font.semi, fontSize: 14 }}>{v.pct >= 0 ? '+' : '−'}{Math.abs(v.pct)} % de volume vs {d}</Text></View>}
          <Text style={[st.itemS, { marginTop: 8, textAlign: 'center' }]}>{v.phrase}</Text>
        </View>
        <View style={{ marginTop: 6 }}>
          {v.rounds.map((r, i) => (
            <Animated.View key={r.id} entering={FadeInDown.delay(i * 120).duration(300)} style={st.round}>
              <View style={{ flex: 1 }}><Text style={st.itemT}>{r.name}</Text><Text style={st.itemS}>avant {r.before} · maintenant {r.after}</Text></View>
              <Text style={{ color: col(r.verdict), fontFamily: font.semi, fontSize: 14 }}>{r.delta}</Text>
            </Animated.View>))}
        </View>
      </>}
      {tr.length > 0 && <>
        <Text style={[st.lab, { marginTop: 14 }]}>TA FORCE SUR 3 MOIS</Text>
        {tr.map((t) => (
          <View key={t.id} style={{ paddingVertical: 6, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.08)', marginTop: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={st.itemT}>{t.name}</Text><Text style={{ color: t.delta >= 0 ? c.mint : c.amber, fontFamily: font.semi, fontSize: 14 }}>{t.delta >= 0 ? '+' : '−'}{n(Math.abs(t.delta))} kg</Text></View>
            <Spark pts={t.pts} color={t.delta >= 0 ? c.mint : c.amber} />
          </View>))}
        <Text style={[st.itemS, { marginTop: 4 }]}>Force estimée (1RM) par séance.</Text>
      </>}
    </Card>);
}

/** « Échange malin » dans la fiche d'un aliment : un équivalent mieux adapté à l'objectif, remplaçable en un appui. */
export function EchangeMalin({ swap, onReplace }: { swap: Swap; onReplace: () => void }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <Animated.View entering={FadeInDown.duration(320)}>
      <Card accent={c.accentSoft} pad={14}>
        <Text style={st.lab}>ÉCHANGE MALIN</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <FoodBadge name={swap.food.name} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={st.itemT} numberOfLines={2}>{swap.food.name}</Text>
            <Text style={st.itemS}>{swap.label} · {n(swap.kcal)} kcal · {n(swap.protein)} g de protéines</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          <View style={st.tag}><Text style={st.tagT}>+{swap.dProtein} g de protéines</Text></View>
          {swap.dSugar != null && swap.dSugar <= -3 && <View style={st.tag}><Text style={st.tagT}>−{Math.abs(swap.dSugar)} g de sucres</Text></View>}
          <View style={[st.tag, { backgroundColor: 'rgba(255,255,255,0.06)' }]}><Text style={[st.tagT, { color: c.mute }]}>mêmes calories</Text></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Pressable onPress={() => { hTap(); setHidden(true); }} style={st.ghost}><Text style={st.ghostT}>Garder</Text></Pressable>
          <Pressable onPress={() => { hSuccess(); onReplace(); setHidden(true); }} style={st.solid}><Text style={st.solidT}>Remplacer</Text></Pressable>
        </View>
      </Card>
    </Animated.View>);
}
