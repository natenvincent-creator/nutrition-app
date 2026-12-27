import { TAB_END } from '../lib/pageEnd';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView as RNScroll, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { uid, useStore } from '../store';
import { Filter, dish, entryOf, filterPicks, fridge, picks, untilText } from '../lib/cuisine';
import { Kind } from '../data/recipes';
import { Leftover } from '../types';
import { StageOlos, useStagePerch } from '../orb/StageOlos';
import { AccountButton } from '../AccountButton';
import { AddedBar } from '../home/parts';
import { hSuccess, hTap } from '../haptics';
import { Icon, IconName } from '../icons';
import { Seg } from '../hubKit';
import { Button, EmptyState, PageHeader, SectionTitle, alert } from '../kit';
import { Card, Chip, Input, PressScale, c, font, s } from '../ui';
import { DishCard, DishImage, ServedDish, n0 } from './parts';
import { endCook, useCook } from './session';
import { useCuisine } from './useCuisine';

const KINDS: { v: Kind; l: string }[] = [{ v: 'matin', l: 'Matin' }, { v: 'plat', l: 'Repas' }, { v: 'encas', l: 'Encas' }];
const FILTERS: { v: Filter; l: string }[] = [{ v: 'rapide', l: '15 minutes' }, { v: 'proteines', l: 'Riche en protéines' }, { v: 'frigo', l: 'Avec mon frigo' }, { v: 'avance', l: 'À l\'avance' }, { v: 'vege', l: 'Végétarien' }, { v: 'favoris', l: 'Favoris' }];

/** La Cuisine : un plat proposé pour maintenant, ce qui est déjà cuisiné, puis toutes les recettes, portions déjà réglées. */
export default function Cuisine({ navigation, tabs, frigo }: { navigation: any; tabs: React.ReactNode; /** arrivée depuis « Mon frigo » : montrer ce qui est faisable */ frigo?: number }) {
  const { width: W } = useWindowDimensions(), { setMeals } = useStore(), cooking = useCook();
  const q = useCuisine(), { kitchen, day, slot, slotName, setKitchen } = q;
  const perch = useStagePerch('Journal');
  const [kind, setKind] = useState<Kind>(q.kind), [i, setI] = useState(0), [text, setText] = useState(''), [fs, setFs] = useState<Filter[]>(frigo ? ['frigo'] : []), [all, setAll] = useState(false);
  const [added, setAdded] = useState<{ text: string; back: () => void } | null>(null);
  // retour de « Mon frigo » : la page s'ouvre sur ce qui est faisable
  const scroll = useRef<any>(null), jump = useRef(!!frigo), wide = !!text.trim() || fs.includes('frigo');
  const land = (y: number) => { if (jump.current) { jump.current = false; setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true }), 350); } };
  const seen = useRef(frigo); if (frigo && seen.current !== frigo) { seen.current = frigo; setFs(['frigo']); setText(''); setAll(false); jump.current = true; }
  const best = useMemo(() => picks(q.ctx(q.kind), q.kind).slice(0, 8), [q]);
  const list = useMemo(() => (wide ? KINDS.flatMap((k) => picks(q.ctx(k.v), k.v)).sort((a, b) => (fs.includes('frigo') ? a.miss.length - b.miss.length : 0) || b.score - a.score) : picks(q.ctx(kind), kind)), [q, kind, wide, fs]);
  const shown = useMemo(() => filterPicks(list, fs, text, kitchen), [list, fs, text, kitchen]);
  const top = best.length ? best[i % best.length] : null, g = q.goal(q.kind);
  const fr = fridge(kitchen, day), have = kitchen?.have ?? [], w = (W - 32 - 10) / 2, cd = cooking && dish(cooking.dish);
  // Olos se tient à côté de sa phrase : place de la carte dans la page + place de la phrase dans la carte
  const bubble = useRef({ card: 0, y: 0 }), place = () => { if (bubble.current.y) perch.spot(16 + 17 + 30, bubble.current.card + bubble.current.y + 30); };
  const open = (id: string) => navigation.navigate('Recette', { id, meal: slot });

  const eat = (l: Leftover) => {
    const d = dish(l.dish)!, id = uid(), before = kitchen?.left;
    setMeals((p) => [...p, { ...entryOf(d.name, { ...l }, 1, slot, day), id }]); hSuccess();
    setKitchen((k) => ({ ...k, left: (k.left ?? []).map((x) => (x.id === l.id ? { ...x, parts: x.parts - 1 } : x)).filter((x) => x.parts > 0) }));
    setAdded({ text: `${d.name}, ${n0(l.kcal)} kcal`, back: () => { setMeals((p) => p.filter((m) => m.id !== id)); setKitchen((k) => ({ ...k, left: before })); } });
  };
  const drop = (ids: string[]) => setKitchen((k) => ({ ...k, left: (k.left ?? []).filter((x) => !ids.includes(x.id)) }));
  return (
    <ScrollView overScrollMode="never" ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: TAB_END }} keyboardShouldPersistTaps="handled" scrollEventThrottle={32} onScroll={(e: any) => perch.scroll(e.nativeEvent.contentOffset.y)}>
      <PageHeader title="Cuisine" sub={g.left > 60 ? `Il te reste ${n0(g.left)} kcal aujourd'hui` : 'Ta journée est complète'} right={<AccountButton />} />
      {tabs}
      {cd && cooking ? (
        <Card pad={14} accent={c.amber} style={{ borderColor: 'rgba(233,184,114,0.45)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <DishImage id={cd.id} size={58} />
            <View style={{ flex: 1 }}><Text style={st.eyebrow}>En cours</Text><Text numberOfLines={1} style={st.rowT}>{cd.name}</Text><Text style={st.sub}>{cooking.step === 0 ? 'Mise en place' : cooking.step > cd.steps.length ? 'À table' : `Étape ${cooking.step} sur ${cd.steps.length}`}</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Abandonner cette recette" hitSlop={8} onPress={() => alert('Arrêter cette recette ?', 'Tes minuteurs s\'arrêtent aussi.', [{ text: 'Arrêter', style: 'destructive', onPress: endCook }, { text: 'Continuer', style: 'cancel' }])} style={{ padding: 8 }}><Icon name="close" size={18} color={c.mute} /></Pressable>
          </View>
          <Button title="Reprendre" onPress={() => navigation.navigate('Cuisiner')} style={{ marginTop: 12 }} />
        </Card>) : null}

      {top && (
        <View onLayout={(e) => { bubble.current.card = e.nativeEvent.layout.y; place(); }}><Card key="top" pad={16} accent={c.accentSoft} style={{ borderColor: 'rgba(201,184,255,0.34)' }}>
          <Text style={st.eyebrow}>{`Pour ton repas : ${slotName}`}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`${top.d.name}, voir la recette`} onPress={() => { hTap(); open(top.d.id); }} style={{ alignItems: 'center', marginTop: 4 }}>
            <ServedDish id={top.d.id} size={Math.min(250, W * 0.62)} />
          </Pressable>
          <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 24, lineHeight: 30, marginTop: 6 }}>{top.d.name}</Text>
          <View style={{ flexDirection: 'row', gap: 18, marginTop: 8 }}>
            <Stat v={n0(top.p.kcal)} l={top.d.batch ? `kcal / ${top.d.batch.piece}` : 'kcal'} /><Stat v={`${Math.round(top.p.protein)} g`} l="protéines" col={c.accentSoft} /><Stat v={`${top.d.min} min`} l={top.d.busy < top.d.min ? `dont ${top.d.busy} actives` : 'au total'} />
          </View>
          <View onLayout={(e) => { const y = e.nativeEvent.layout.y; bubble.current.y = y; place(); }} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, minHeight: 60 }}>
            <View style={{ width: 62, height: 60 }}><View style={{ position: 'absolute', left: -14, top: -14 }}><StageOlos route="Journal" size={88} /></View></View>
            <View style={{ flex: 1, borderRadius: 16, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(24,21,34,0.95)', paddingVertical: 9, paddingHorizontal: 13 }}><Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 19.5 }}>{top.why}</Text></View>
          </View>
          <View style={{ gap: 4, marginTop: 12 }}>
            <Button title="Voir la recette" onPress={() => open(top.d.id)} />
            {best.length > 1 ? <Button title="Une autre idée" variant="plain" onPress={() => setI((x) => x + 1)} /> : null}
          </View>
        </Card></View>)}
      {added && <AddedBar text={added.text} onUndo={() => { added.back(); setAdded(null); }} />}

      {fr.ok.length > 0 && (
        <Card pad={16} accent={c.mint}>
          <Text style={st.h}>Déjà cuisiné</Text>
          {fr.ok.map((l) => { const d = dish(l.dish)!; return (
            <View key={l.id} style={st.row}>
              <DishImage id={d.id} size={50} />
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={st.rowT}>{d.name}</Text><Text style={st.sub}>{l.parts} portion{l.parts > 1 ? 's' : ''} de {n0(l.kcal)} kcal, {untilText(l.until, day)}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Manger une portion de ${d.name}`} accessibilityHint="Appui long : retirer du frigo" onLongPress={() => alert(`Retirer « ${d.name} » ?`, 'Les portions restantes disparaissent de ton frigo.', [{ text: 'Retirer', style: 'destructive', onPress: () => drop([l.id]) }, { text: 'Annuler', style: 'cancel' }])} onPress={() => eat(l)} style={st.eat}><Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 13.5 }}>Manger</Text></Pressable>
            </View>); })}
        </Card>)}
      {fr.old.length > 0 && (
        <Card pad={14} accent={c.coral}><Text style={st.rowT}>{fr.old.map((l) => dish(l.dish)!.name).join(', ')}</Text><Text style={[st.sub, { marginTop: 3 }]}>La date conseillée est passée : mieux vaut ne pas en manger.</Text><Button title="Retirer du frigo" variant="secondary" onPress={() => drop(fr.old.map((l) => l.id))} style={{ marginTop: 10 }} /></Card>)}

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
        <Tile icon="camera" col={c.cyan} l="Mon frigo" s={have.length ? `${have.length} ingrédient${have.length > 1 ? 's' : ''}` : 'Une photo suffit'} onPress={() => navigation.navigate('Frigo')} />
        <Tile icon="book2" col={c.amber} l="Mes recettes" s="Les tiennes et tes favoris" onPress={() => navigation.navigate('Recettes')} />
      </View>

      <View key={frigo ?? 0} onLayout={(e) => land(e.nativeEvent.layout.y)}><SectionTitle title={fs.includes('frigo') ? 'Avec ce que tu as' : 'Toutes les recettes'} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Input style={{ flex: 1 }} accessibilityLabel="Chercher une recette ou un ingrédient" placeholder="Un plat, un ingrédient…" value={text} onChangeText={setText} returnKeyType="search" />
        {text ? <Pressable accessibilityRole="button" accessibilityLabel="Effacer" onPress={() => setText('')} style={{ padding: 12, position: 'absolute', right: 2 }}><Icon name="close" size={17} color={c.mute} /></Pressable> : null}
      </View>
      {!wide && <Seg value={kind} options={KINDS} onChange={(v) => { setKind(v); setAll(false); }} style={{ marginTop: 10 }} />}
      <RNScroll overScrollMode="never" horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, marginTop: 8, marginBottom: 8, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {FILTERS.map((f) => <Chip key={f.v} label={f.l} on={fs.includes(f.v)} onPress={() => { if (f.v === 'frigo' && !have.length) { navigation.navigate('Frigo'); return; } setFs((x) => (x.includes(f.v) ? x.filter((y) => y !== f.v) : [...x, f.v])); }} />)}
      </RNScroll>
      {shown.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {shown.slice(0, all ? undefined : 8).map((x) => <DishCard key={x.d.id} x={x} w={w} fav={kitchen?.fav?.includes(x.d.id)} have={have.length > 0} onPress={() => open(x.d.id)} />)}
        </View>) : <EmptyState icon="search" title="Aucune recette avec ces choix" body={fs.includes('frigo') ? 'Ajoute ce que tu as d\'autre, ou retire un filtre.' : 'Retire un filtre ou essaie un autre ingrédient.'} action="Tout remettre" onAction={() => { setFs([]); setText(''); }} />}
      {!all && shown.length > 8 ? <Button title={`Voir les ${shown.length - 8} autres`} variant="secondary" onPress={() => setAll(true)} style={{ marginTop: 12 }} /> : null}
    </ScrollView>);
}
const Stat = ({ v, l, col = c.text }: { v: string; l: string; col?: string }) => <View><Text allowFontScaling={false} style={{ color: col, fontFamily: font.num, fontSize: 23, lineHeight: 28 }}>{v}</Text><Text style={st.sub}>{l}</Text></View>;
const Tile = ({ icon, col, l, s: sub, onPress }: { icon: IconName; col: string; l: string; s: string; onPress: () => void }) => (
  <PressScale scale={0.97} onPress={onPress} outer={{ flex: 1 }} style={{ borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(21,19,27,0.94)', padding: 14 }}>
    <Icon name={icon} size={21} color={col} /><Text style={[st.rowT, { marginTop: 9 }]}>{l}</Text><Text numberOfLines={1} style={st.sub}>{sub}</Text>
  </PressScale>);
const st = StyleSheet.create({
  eyebrow: { color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 },
  h: { color: c.text, fontFamily: font.display, fontSize: 19, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 8 },
  rowT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  sub: { color: '#A7A1B8', fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  eat: { backgroundColor: c.light, borderRadius: 12, minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
});
