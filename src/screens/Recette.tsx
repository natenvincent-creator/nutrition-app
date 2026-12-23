import React, { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView } from '../keyboard';
import { uid, useStore } from '../store';
import { Line, Swaps, adapt, amount, banned, dish, entryOf, listText, missing, picks, portion, stepText } from '../lib/cuisine';
import { PANTRY } from '../data/pantry';
import { cook, endCook, useCook } from '../cuisine/session';
import { useCuisine } from '../cuisine/useCuisine';
import { ServedDish, n0 } from '../cuisine/parts';
import { FoodBadge } from '../foodIcons';
import { useOrbActions } from '../orb/OrbContext';
import { hSuccess, hTap, hTick } from '../haptics';
import { Icon, IconName } from '../icons';
import { Button, EmptyState, alert } from '../kit';
import { Card, c, font, s } from '../ui';

const GEAR = { 'poêle': 'une poêle', casserole: 'une casserole', four: 'le four', mixeur: 'un mixeur', 'micro-ondes': 'le micro-ondes' } as const;
/** Une recette : l'essentiel d'abord, puis les ingrédients aux bonnes quantités, puis les étapes. */
export default function Recette({ navigation, route }: any) {
  const d = dish(route.params?.id), { width: W } = useWindowDimensions(), ins = useSafeAreaInsets();
  const { setMeals, profile } = useStore(), { say, absorb } = useOrbActions(), going = useCook();
  const q = useCuisine(route.params?.meal), { kitchen, toggle } = q, have = kitchen?.have ?? [], ban = banned(profile.about?.diet);
  const auto = useMemo(() => (d ? adapt(d, ban, kitchen?.no) ?? {} : {}), [d, ban, kitchen?.no]);
  const [mine, setMine] = useState<Swaps>({}), swaps = { ...auto, ...mine };
  const [goal, setGoal] = useState<number | null>(null), [parts, setParts] = useState(1), [batches, setBatches] = useState(1);
  if (!d) return <View style={[s.screen, { justifyContent: 'center' }]}><EmptyState icon="book2" title="Recette introuvable" body="Elle a peut-être changé avec la dernière mise à jour." /></View>;
  const day = q.goal(d.kind), kcal = goal ?? day.kcal, p = portion(d, kcal, swaps), fav = !!kitchen?.fav?.includes(d.id);
  const mult = d.batch ? batches : parts, miss = missing(d, have, swaps), made = d.batch ? d.batch.parts * batches : parts;
  const why = picks(q.ctx(d.kind), d.kind).find((x) => x.d.id === d.id)?.why;
  const bump = (n: number) => { const next = portion(d, Math.max(150, Math.round(p.kcal / 50) * 50 + n), swaps); if (Math.abs(next.kcal - p.kcal) < 8) { hTap(); return; } hTick(); setGoal(Math.round(p.kcal / 50) * 50 + n); };
  const start = () => {
    const go = () => { endCook(); cook.set({ dish: d.id, parts: made, portion: d.batch ? { ...p, lines: p.lines.map((l) => ({ ...l, g: l.g * batches })) } : p, swaps, step: 0, meal: q.slot, date: q.day, at: Date.now(), timers: [] }); navigation.navigate('Cuisiner'); };
    if (going && going.dish !== d.id) alert('Tu cuisines déjà', `${dish(going.dish)?.name} est en cours. La remplacer par cette recette ?`, [{ text: 'Remplacer', onPress: go }, { text: 'Reprendre l\'autre', onPress: () => navigation.navigate('Cuisiner') }, { text: 'Annuler', style: 'cancel' }]);
    else if (going) navigation.navigate('Cuisiner'); else go();
  };
  const log = () => { setMeals((x) => [...x, { ...entryOf(d.name, p, 1, q.slot, q.day), id: uid() }]); hSuccess(); absorb(); say(`${d.name} ajouté à : ${q.slotName}.`, 'ok'); navigation.navigate('Tabs', { screen: 'Journal', params: { view: 'journal', at: Date.now() } }); };
  const options = (l: Line) => {
    const i = PANTRY[l.use], own = have.includes(l.use), alts = [l.key, ...(PANTRY[l.key].alt ?? [])].filter((a) => a !== l.use && !d.ing.some(([k]) => k === a && k !== l.key));
    alert(i.name, undefined, [
      ...alts.map((a) => ({ text: `Prendre plutôt ${PANTRY[a].art}`, onPress: () => setMine((x) => ({ ...x, [l.key]: a })) })),
      ...(i.shop !== 'base' ? [{ text: own ? 'Je n\'en ai plus' : 'J\'en ai chez moi', onPress: () => toggle('have', l.use) }] : []),
      { text: 'Je n\'aime pas ça', style: 'destructive' as const, onPress: () => { toggle('no', l.use); say(`Compris : je ne te propose plus de recettes avec ${i.art}, ou je le remplace.`, 'ok'); } },
      { text: 'Fermer', style: 'cancel' }]);
  };
  const share = () => Share.share({ message: listText(d, p.lines, mult, have) }).catch(() => {});
  const unit = d.batch ? d.batch.piece : 'portion';
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 130 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center' }}><ServedDish id={d.id} size={Math.min(300, W * 0.74)} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8 }}>
          <Text accessibilityRole="header" style={{ flex: 1, color: c.text, fontFamily: font.display, fontSize: 27, lineHeight: 33 }}>{d.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} accessibilityState={{ selected: fav }} onPress={() => { hTick(); toggle('fav', d.id); }} style={[st.fav, fav && { borderColor: 'rgba(240,138,108,0.6)', backgroundColor: 'rgba(240,138,108,0.16)' }]}><Icon name="heart" size={20} color={fav ? c.coral : '#D9D3E8'} /></Pressable>
        </View>
        <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 15, lineHeight: 21, marginTop: 4 }}>{d.pitch}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14, marginBottom: 16 }}>
          <Fact icon="clock" t={`${d.min} min${d.busy < d.min ? `, dont ${d.busy} actives` : ''}`} />
          {d.rest ? <Fact icon="moon" t={`+ ${d.rest}`} /> : null}
          <Fact icon="flame" t={d.gear.length ? d.gear.map((x) => GEAR[x]).join(' et ').replace(/ et (?=.* et )/g, ', ') : 'sans cuisson'} />
          <Fact icon="lock" t={d.keep ? `${d.keep} jour${d.keep > 1 ? 's' : ''} au frigo${d.freeze ? ', se congèle' : ''}` : 'à manger tout de suite'} />
        </View>

        <Card pad={16} accent={c.accentSoft} style={{ borderColor: 'rgba(201,184,255,0.34)' }}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>{d.batch ? `Pour un ${unit}`.replace('un tranche', 'une tranche').replace('un boule', 'une boule') : goal ? 'Ta portion' : 'Ta portion, réglée sur ta journée'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <Text allowFontScaling={false} style={{ color: c.text, fontFamily: font.num, fontSize: 42, lineHeight: 48 }}>{n0(p.kcal)}<Text style={{ fontSize: 15, color: '#B9B4C8', fontFamily: font.regular }}> kcal</Text></Text>
            {!d.batch && <View style={{ flexDirection: 'row', gap: 8 }}><Round icon="minus" l="Portion plus petite" onPress={() => bump(-50)} /><Round icon="plus" l="Portion plus grande" onPress={() => bump(50)} /></View>}
          </View>
          <View style={{ flexDirection: 'row', marginTop: 10 }}>{([['Protéines', p.protein, c.p], ['Glucides', p.carbs, c.g], ['Lipides', p.fat, c.l], ['Fibres', p.micros.fiber ?? 0, c.mint]] as const).map(([l, v, col]) => <View key={l} style={{ flex: 1 }}><Text style={{ color: col, fontFamily: font.semi, fontSize: 16 }}>{Math.round(v)} g</Text><Text style={st.sub}>{l}</Text></View>)}</View>
          {why || goal ? <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', marginTop: 12, paddingTop: 10, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[st.sub, { flex: 1, fontSize: 13.5, lineHeight: 19, color: '#CFC9DE' }]}>{goal && !d.batch ? `Conseillé pour ce repas : ${n0(portion(d, day.kcal, swaps).kcal)} kcal.` : why}</Text>
            {goal && !d.batch ? <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { hTap(); setGoal(null); }}><Text style={st.act}>Revenir</Text></Pressable> : null}
          </View> : null}
        </Card>

        <Card pad={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <View><Text style={st.h}>Ingrédients</Text><Text style={st.sub}>{d.batch ? `pour ${made} ${d.batch.pieces}` : parts === 1 ? 'pour 1 portion' : `pour ${parts} portions`}</Text></View>
            <View style={{ flexDirection: 'row', gap: 8 }}><Round icon="minus" l="Une portion de moins" onPress={() => { hTick(); (d.batch ? setBatches : setParts)((x) => Math.max(1, x - 1)); }} /><Round icon="plus" l="Une portion de plus" onPress={() => { hTick(); (d.batch ? setBatches : setParts)((x) => Math.min(d.batch ? 3 : 8, x + 1)); }} /></View>
          </View>
          {p.lines.map((l) => { const i = PANTRY[l.use], a = amount(l.use, l.g * mult), own = have.includes(l.use), sw = l.use !== l.key; return (
            <Pressable key={l.key} accessibilityRole="button" accessibilityLabel={`${i.name}, ${a.main}, options`} onPress={() => { hTap(); options(l); }} style={({ pressed }) => [st.ing, pressed && { opacity: 0.7 }]}>
              <FoodBadge name={i.name} size={34} />
              <View style={{ flex: 1 }}><Text style={st.ingT}>{i.name}</Text>{sw ? <Text style={[st.sub, { color: c.accentSoft }]}>à la place de {PANTRY[l.key].art.replace(/^(le|la|les) /, (_, x) => (x === 'le' ? 'du ' : x === 'la' ? 'de la ' : 'des ')).replace('à la place de du', 'à la place du')}</Text> : own ? <Text style={[st.sub, { color: c.mint }]}>chez toi</Text> : null}</View>
              <View style={{ alignItems: 'flex-end' }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{a.main}</Text>{a.also ? <Text style={st.sub}>{a.also}</Text> : null}</View>
            </Pressable>); })}
          <Text style={[st.sub, { marginTop: 8 }]}>Quantités crues. Touche un ingrédient pour le remplacer ou l'écarter.</Text>
          <Button title={have.length ? (miss.length ? `Envoyer les ${miss.length} ingrédients qui manquent`.replace('les 1 ingrédients qui manquent', 'l\'ingrédient qui manque') : 'Tu as déjà tout') : 'Envoyer la liste des ingrédients'} disabled={have.length > 0 && !miss.length} variant="secondary" onPress={share} style={{ marginTop: 12 }} />
        </Card>

        <Card pad={16}>
          <Text style={[st.h, { marginBottom: 6 }]}>{d.steps.length} étapes</Text>
          {d.steps.map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 9 }}>
              <View style={st.num}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: c.text, fontFamily: font.semi, fontSize: 15 }}>{x.t}</Text>{x.min ? <Text style={{ color: c.amber, fontFamily: font.medium, fontSize: 13 }}>{x.min} min</Text> : null}</View>
                <Text style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 2 }}>{stepText(x.d, swaps)}</Text>
              </View>
            </View>))}
        </Card>
        <Card pad={16} accent={c.amber}><View style={{ flexDirection: 'row', gap: 12 }}><Icon name="bulb" size={20} color={c.amber} /><Text style={{ flex: 1, color: '#D9D3E8', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21 }}>{stepText(d.tip, swaps)}</Text></View></Card>
      </ScrollView>
      <View style={[st.foot, { paddingBottom: 12 + ins.bottom }]}>
        <Button title="Déjà mangé" variant="secondary" onPress={log} style={{ paddingHorizontal: 16 }} />
        <View style={{ flex: 1 }}><Button title={going?.dish === d.id ? 'Reprendre' : 'Cuisiner'} icon="play" onPress={start} /></View>
      </View>
    </View>);
}
const Fact = ({ icon, t }: { icon: IconName; t: string }) => <View style={st.fact}><Icon name={icon} size={15} color={c.accentSoft} /><Text style={{ color: '#D9D3E8', fontFamily: font.medium, fontSize: 13 }}>{t}</Text></View>;
const Round = ({ icon, l, onPress }: { icon: IconName; l: string; onPress: () => void }) => <Pressable accessibilityRole="button" accessibilityLabel={l} onPress={onPress} style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}><Icon name={icon} size={19} color={c.text} /></Pressable>;
const st = StyleSheet.create({
  fav: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(12,14,14,0.8)', paddingVertical: 7, paddingHorizontal: 11 },
  h: { color: c.text, fontFamily: font.display, fontSize: 20, lineHeight: 25 }, sub: { color: '#A7A1B8', fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 }, act: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5, paddingLeft: 12 },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  ing: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 52, paddingVertical: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' }, ingT: { color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  num: { width: 27, height: 27, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#0E0C14', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
});
