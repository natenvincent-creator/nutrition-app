import { kindOf } from '../lib/goal';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView } from '../keyboard';
import { Button, ErrorState, alert, type } from '../kit';
import { ProductAnalysis, Candidate, betterThan, fetchAnalysis, gradeColor, identifyProduct, searchCandidates } from '../services/productAnalysis';
import { RISK_LABEL } from '../data/additives';
import { BandKey, bandFor, scoreSentence, tierFor } from '../lib/productScore';
import { dailyTargets, entryFor, scale, today } from '../lib/nutrition';
import { altReason, dayImpact, glance, missing, type DayLine } from '../lib/produitJour';
import { basePortion, portionText, usualGrams } from '../lib/scans';
import { PointsBar, ProductPic, ScoreCloche } from '../scan/ScoreCloche';
import { Ladder } from '../scan/Ladder';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { GramSlider } from '../GramSlider';
import { Icon } from '../icons';
import { hSuccess, hTap, hTick } from '../haptics';
import { Card, Chip, PressScale, T, c, font, s } from '../ui';

const RISK_COLOR = ['#8FD9B6', '#C6DC8E', '#E9B872', '#F08A6C'], LEVEL = ['#8FD9B6', '#E9B872', '#F08A6C'];
const FRESH = 14 * 864e5; // au-delà, la fiche gardée est relue sur Open Food Facts
const f1 = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const n0 = (v: number) => Math.round(v).toLocaleString('fr-FR');
const barColor = (k: number) => (k >= 0.75 ? '#8FD9B6' : k >= 0.5 ? '#C6DC8E' : k >= 0.25 ? '#E9B872' : '#F08A6C');
const Title = ({ children }: { children: string }) => <Text accessibilityRole="header" style={st.title}>{children}</Text>;

/** La fiche d'un produit : sa note sur 100 et ce qui la compose, puis tout le détail. Par code-barres, photo ou description. */
export default function Produit({ route, navigation }: any) {
  const { code: code0, query, base64, date } = route.params ?? {};
  const { addMeal, slots, meals, profile, scans, setScans } = useStore();
  const { say, absorb } = useOrbActions();
  const ins = useSafeAreaInsets();
  const [code, setCode] = useState<string | undefined>(code0);
  const kept = useRef(scans.find((x) => x.code === code0));
  const [a, setA] = useState<ProductAnalysis | null>(kept.current?.a ?? null);
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [err, setErr] = useState<any>(null);
  const [turn, setTurn] = useState(0); // « Réessayer »
  const [better, setBetter] = useState<ProductAnalysis[]>([]);
  const [grams, setGrams] = useState(kept.current ? usualGrams(kept.current.a.food, meals) : 100);
  // aucun repas imposé : on le demande au moment d'ajouter
  const [meal, setMeal] = useState<string | null>(null);
  const [open, setOpen] = useState(false), [added, setAdded] = useState(false), [more, setMore] = useState(false);
  const target = useMemo(() => dailyTargets(profile), [profile]);

  useEffect(() => {
    let off = false;
    const show = (r: ProductAnalysis) => {
      setA(r); setGrams(usualGrams(r.food, meals));
      if (r.code) setScans((p) => [{ code: r.code!, at: Date.now(), a: { ...r, ingredients: r.ingredients?.slice(0, 700) } }, ...p.filter((x) => x.code !== r.code)].slice(0, 60));
    };
    (async () => {
      setErr(null); setCands(null);
      const k = scans.find((x) => x.code === code);
      if (k) { setA(k.a); setScans((p) => p.map((x) => (x.code === code ? { ...x, at: Date.now() } : x))); if (Date.now() - k.at < FRESH) return; } else setA(null);
      try {
        let cd = code, q: string | undefined = query;
        if (!cd && base64) { const id = await identifyProduct(base64); cd = id.barcode; q = id.query; if (!cd && !q) throw new Error("Je n'ai pas reconnu le produit. Essaie son code-barres ou son nom."); }
        if (cd) {
          const r = await fetchAnalysis(cd, target.kcal, kindOf(profile));
          if (off) return;
          if (r) return show(r);
          if (!q) throw new Error(`Aucune fiche pour le code ${cd}. Essaie avec le nom du produit.`);
        }
        const l = q ? await searchCandidates(q) : [];
        if (off) return;
        if (!l.length) throw new Error('Aucun produit trouvé. Essaie avec la marque et le nom.');
        setCands(l);
      } catch (e: any) { if (!off && !k) setErr(e); } // une fiche déjà gardée reste lisible sans réseau
    })();
    return () => { off = true; };
  }, [code, query, base64, turn]);

  // « Mieux dans le même rayon » : cherché seulement si la note laisse de la marge
  useEffect(() => {
    let off = false; setBetter([]);
    if (a && a.score != null && a.score < 75) betterThan(a, target.kcal, kindOf(profile)).then((x) => { if (!off) setBetter(x); }).catch(() => {});
    return () => { off = true; };
  }, [a?.code, a?.score]);

  if (err) return <View style={s.screen}><ErrorState error={err} actions={[{ title: 'Réessayer', onPress: () => setTurn((x) => x + 1) }, { title: 'Retour', variant: 'plain', onPress: () => navigation.goBack() }]} /></View>;
  if (cands) return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: 60 }}>
      <Text accessibilityRole="header" style={[type.title, { marginBottom: 12 }]}>Lequel est-ce ?</Text>
      {cands.map((x, i) => (
        <PressScale key={x.code ?? i} onPress={() => { if (x.code) setCode(x.code); }}>
          <Card pad={12}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ProductPic uri={x.image} name={x.name} size={52} />
            <View style={{ flex: 1 }}><T bold>{x.name}</T>{x.brand ? <T mute size={12.5}>{x.brand}</T> : null}</View>
            <Icon name="chevron" size={16} color={c.mute} />
          </View></Card>
        </PressScale>))}
    </ScrollView>);

  const name = a?.food.name.split(' · ')[0] ?? '';
  if (!a) return <View style={s.screen}><ScoreCloche loading score={0} color={c.accentSoft} verdict="" name="" /></View>;

  const m = scale(a.food, grams), base = basePortion(a.food).grams, liquid = a.food.liquid;
  const step = (d: 1 | -1) => { hTick(); setAdded(false); setGrams((g) => Math.max(base / 2, Math.round((g + d * base / 2) / (base / 2)) * (base / 2))); };
  const add = (slot: string) => {
    setMeal(slot); addMeal(entryFor(a.food, grams, slot, date)); hSuccess(); absorb(); setAdded(true); setOpen(false);
    say(`${name} ajouté, repas : ${(slots.find((x) => x.id === slot)?.name ?? 'journal').toLowerCase()}.`, 'ok');
  };
  const dayMeals = meals.filter((x) => x.date === (date ?? today()));
  const imp = dayImpact(a.food, grams, dayMeals, target, a.per100.sugars);
  const miss = missing(imp), goalK = kindOf(profile);
  const gl = glance(a.positives, a.negatives);
  const p = a.per100, bands: [BandKey, string, number | undefined][] = [['sugars', 'Sucres', p.sugars], ['satFat', 'Graisses saturées', p.satFat], ['salt', 'Sel', p.salt]];
  const known = bands.filter((x) => x[2] != null);
  const values: [string, number | undefined, string, boolean?][] = [['Calories', p.kcal, 'kcal'], ['Protéines', p.protein, 'g'], ['Glucides', p.carbs, 'g'], ['dont sucres', p.sugars, 'g', true], ['Lipides', p.fat, 'g'], ['dont saturées', p.satFat, 'g', true], ['Fibres', p.fiber, 'g'], ['Sel', p.salt, 'g']];
  const goalLabel = a.detail.parts.find((x) => x.key === 'bulk')?.label ?? 'Ta prise de masse';
  const explain = () => alert('Comment la note est calculée', "Elle va de 0 à 100 : plus elle est haute, mieux c'est.\n\nQualité nutritionnelle, 40 points : le Nutri-Score.\nTransformation, 20 points : du produit brut à l'ultra-transformé.\nAdditifs, 20 points : on en retire selon leur risque.\n" + goalLabel + ", 20 points : des protéines, " + (goalLabel === 'Ta perte de poids' ? 'ou peu de calories' : goalLabel === 'Ton maintien' ? 'ou un aliment de qualité' : 'ou une énergie utile') + ".\n\nUn additif à éviter plafonne la note à 49. Une information absente ne compte pas. C'est un repère d'Holmos, pas un avis médical.");

  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: 130 + ins.bottom }}>
        <ScoreCloche key={a.code} score={a.score} color={a.color} verdict={a.verdict} uri={a.image} name={name} instant={!!kept.current && kept.current.code === a.code} />
        <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 17, textAlign: 'center' }}>{name}</Text>
          {(a.brand || a.quantity) ? <Text style={[type.footnote, { marginTop: 2 }]}>{[a.brand, a.quantity].filter(Boolean).join(', ')}</Text> : null}
          <Text style={{ color: '#DAD6E6', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, textAlign: 'center', marginTop: 10, maxWidth: 320 }}>{scoreSentence(a.detail)}</Text>
        </View>

        {gl.length > 0 && (
          <Card>
            <Title>En un coup d'œil</Title>
            {gl.map(({ good, p: q }, i) => (
              <View key={q.text} accessible accessibilityLabel={`${good ? 'Point fort' : 'À surveiller'} : ${q.text}, ${q.detail}`} style={[st.line, { alignItems: 'flex-start', gap: 12, paddingVertical: 10, minHeight: 0 }, !i && { borderTopWidth: 0, marginTop: 6 }]}>
                <View style={[st.badge, { backgroundColor: good ? c.mint : q.level === 'bad' ? '#F08A6C' : '#E9B872' }]}><Icon name={good ? 'check' : 'info'} size={13} color="#0C0A12" /></View>
                <View style={{ flex: 1 }}><Text style={st.row}>{q.text}</Text><Text style={[type.footnote, { marginTop: 1 }]}>{q.detail}</Text></View>
              </View>))}
          </Card>)}

        <Card accent={a.color}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Title>D'où vient la note</Title>
            <Pressable accessibilityRole="button" accessibilityLabel="Comment la note est calculée" hitSlop={12} onPress={() => { hTap(); explain(); }}><Icon name="info" size={20} color={c.accentSoft} /></Pressable></View>
          {a.detail.parts.map((x, i) => (
            <View key={x.key} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 7 }}>
                <Text style={st.row}>{x.label}</Text>
                <Text style={{ color: x.pts == null ? c.mute : c.text, fontFamily: font.semi, fontSize: 14.5 }}>{x.pts == null ? 'Inconnu' : x.pts}{x.pts != null ? <Text style={{ color: c.mute, fontFamily: font.regular }}> / {x.max}</Text> : null}</Text>
              </View>
              <PointsBar pct={x.pts == null ? 0 : x.pts / x.max} color={barColor((x.pts ?? 0) / x.max)} delay={500 + i * 160} />
              <Text style={[type.footnote, { marginTop: 5 }]}>{x.why}</Text>
            </View>))}
          {a.detail.cap ? <Text style={{ color: c.coral, fontFamily: font.medium, fontSize: 13.5, lineHeight: 19, marginTop: 14 }}>{a.detail.cap}</Text> : null}
          {a.score != null && a.detail.known < 100 ? <Text style={[type.footnote, { marginTop: 14 }]}>Note calculée sur les {a.detail.known} points connus, puis ramenée sur 100.</Text> : null}
        </Card>

        {better.length > 0 && (
          <Animated.View entering={FadeIn.duration(300)}><Card>
            <Title>Mieux dans le même rayon</Title>
            {better.map((x, i) => (
              <Pressable key={x.code} accessibilityRole="button" accessibilityLabel={`${x.food.name}, ${x.score} sur 100`} onPress={() => { hTap(); navigation.push('Produit', { code: x.code, date }); }} style={[st.line, { gap: 12, minHeight: 64 }, !i && { borderTopWidth: 0 }]}>
                <ProductPic uri={x.image} name={x.food.name} size={46} />
                <View style={{ flex: 1 }}><Text numberOfLines={2} style={st.row}>{x.food.name.split(' · ')[0]}</Text>{x.brand ? <Text style={type.footnote}>{x.brand}</Text> : null}{(() => { const w = altReason({ ...a.food, sugars: a.per100.sugars }, { ...x.food, sugars: x.per100.sugars }, goalK); return w ? <Text style={{ color: c.mint, fontFamily: font.medium, fontSize: 12.5, marginTop: 2 }}>{w}</Text> : null; })()}</View>
                <Text style={{ color: x.color, fontFamily: font.num, fontSize: 27 }}>{x.score}</Text>
              </Pressable>))}
          </Card></Animated.View>)}

        <Card accent={imp.verdict.tone === 'ok' ? undefined : imp.verdict.tone === 'bad' ? '#F08A6C' : '#E9B872'}>
          <Title>Dans ta journée</Title>
          <Text style={[type.footnote, { marginTop: 2 }]}>{portionText(a.food, grams)}</Text>
          {imp.lines.map((l) => <DayBar key={l.key} l={l} />)}
          <View style={[st.verdict, { backgroundColor: imp.verdict.tone === 'ok' ? 'rgba(143,217,182,0.1)' : imp.verdict.tone === 'bad' ? 'rgba(240,138,108,0.13)' : 'rgba(233,184,114,0.1)' }]}>
            <Text style={{ color: '#E6E2F0', fontFamily: font.medium, fontSize: 14, lineHeight: 20 }}>{imp.verdict.text}</Text>
          </View>
          {miss && <Text style={[st.body, { marginTop: 10 }]}>Il te reste <Text style={{ color: c.text, fontFamily: font.semi }}>{miss.left} g de protéines</Text> aujourd'hui : cette portion en couvre {f1(miss.covers)} g ({miss.pct} %).</Text>}
          <Text style={st.body}>{a.bulk.text}</Text>
          <View style={[st.line, { marginTop: 12, alignItems: 'flex-start', paddingTop: 12, minHeight: 0 }]}><View style={{ flex: 1 }}><Text style={st.row}>{a.maxDaily.text.replace(' · ', ', ')}</Text><Text style={[type.footnote, { marginTop: 3 }]}>{a.maxDaily.why}</Text></View></View>
        </Card>

        <Card>
          <Title>Ce qu'il contient</Title>
          {known.length > 0 && <Text style={[type.footnote, { marginTop: 2 }]}>Pour 100 {liquid ? 'ml' : 'g'}</Text>}
          {known.map(([k, l, v]) => { const b = bandFor(k, v!, liquid); return (
            <View key={k} style={{ marginTop: 14 }} accessible accessibilityLabel={`${l} : ${f1(v!)} grammes, ${b.label}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={st.row}>{l}</Text><Text style={{ color: LEVEL[b.level], fontFamily: font.semi, fontSize: 14 }}><Text style={{ color: '#B9B4C8', fontFamily: font.regular }}>{v! < 1 ? v!.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : f1(v!)} g  </Text>{b.label}</Text></View>
              <View style={{ flexDirection: 'row', gap: 3 }}>{LEVEL.map((x, i) => <View key={x} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: x, opacity: i === b.level ? 0.85 : 0.28 }} />)}</View>
              <View style={{ position: 'absolute', bottom: -3, left: `${b.at * 100}%`, marginLeft: -5.5, width: 11, height: 11, borderRadius: 6, backgroundColor: '#FFFFFF' }} />
            </View>); })}
          <View style={{ marginTop: 20 }}>
            <Text style={st.row}>{a.nutriEstimated ? 'Nutri-Score estimé' : 'Nutri-Score'}</Text>
            <Ladder letters={['A', 'B', 'C', 'D', 'E']} colors={['#2FBF71', '#8BC34A', '#F5C518', '#F28C28', '#E5484D']} at={a.nutri ? 'abcde'.indexOf(a.nutri) : -1} />
            <Text style={[st.row, { marginTop: 16 }]}>Transformation (NOVA)</Text>
            <Ladder letters={['1', '2', '3', '4']} colors={RISK_COLOR} at={a.nova ? a.nova - 1 : -1} />
            <Text style={[type.footnote, { marginTop: 6 }]}>{a.nova === 1 ? 'Aliment brut ou peu transformé' : a.nova === 2 ? "Ingrédient de cuisine" : a.nova === 3 ? 'Aliment transformé' : a.nova === 4 ? 'Ultra-transformé : recette industrielle' : 'Niveau de transformation inconnu'}</Text>
          </View>
          <Text style={[st.row, { marginTop: 16 }]}>{a.detail.parts[2].pts == null ? 'Additifs inconnus' : a.additives.length === 0 ? 'Aucun additif' : `${a.additives.length} ${a.additives.length > 1 ? 'additifs' : 'additif'}`}</Text>
          {a.additives.map((d) => (
            <View key={d.code} style={[st.line, { alignItems: 'flex-start', gap: 11, paddingVertical: 11, minHeight: 0 }, d === a.additives[0] && { marginTop: 14 }]}>
              <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: RISK_COLOR[d.risk] }} />
              <View style={{ flex: 1 }}><Text style={st.row}>{d.code}, {d.name}</Text><Text style={[type.footnote, { marginTop: 1 }]}>{RISK_LABEL[d.risk]}{d.why ? `. ${d.why}` : ''}</Text></View>
            </View>))}
        </Card>

        <Card>
          <Title>Valeurs nutritionnelles</Title>
          <View style={{ flexDirection: 'row', marginTop: 8, marginBottom: 4 }}><Text style={{ flex: 1 }} /><Text style={st.col}>{n0(grams)} {liquid ? 'ml' : 'g'}</Text><Text style={st.col}>100 {liquid ? 'ml' : 'g'}</Text></View>
          {values.filter((x) => x[1] != null).map(([l, v, u, sub]) => (
            <View key={l} style={[st.line, { minHeight: 38 }]}><Text style={[st.row, { flex: 1 }, sub && { color: '#B9B4C8', paddingLeft: 12, fontFamily: font.regular }]}>{l}</Text><Text style={[st.col, { color: c.text, fontFamily: font.semi, fontSize: 14 }]}>{f1((v! * grams) / 100)} {u}</Text><Text style={[st.col, { fontSize: 14 }]}>{f1(v!)} {u}</Text></View>))}
          {a.allergens.length > 0 && <Text style={[st.body, { color: c.amber }]}>Allergènes : {a.allergens.join(', ')}</Text>}
          {a.ingredients ? <Pressable accessibilityRole="button" onPress={() => { hTap(); setMore(!more); }} style={{ marginTop: 12 }}><Text numberOfLines={more ? undefined : 2} style={type.footnote}>Ingrédients : {a.ingredients}</Text><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5, marginTop: 6 }}>{more ? 'Réduire' : 'Tout lire'}</Text></Pressable> : null}
          <Text style={[type.footnote, { marginTop: 12 }]}>Données Open Food Facts, remplies par ses contributeurs.</Text>
        </Card>
        {a.code && scans.some((x) => x.code === a.code) ? <Button title="Retirer de tes produits" variant="plain" onPress={() => { setScans((x) => x.filter((y) => y.code !== a.code)); navigation.goBack(); }} /> : null}
      </ScrollView>

      {/* Ajouter au repas, toujours sous le pouce */}
      <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.96)']} locations={[0, 0.4]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 118 + ins.bottom }} />
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(ins.bottom, 10) + 4, gap: 10 }}>
        {open && (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(140)} style={st.panel}>
            <Text style={[st.row, { marginBottom: 4 }]}>{n0(grams)} {liquid ? 'ml' : 'g'}, {n0(m.kcal)} kcal</Text>
            <GramSlider value={grams} base={base} onChange={(g) => { setAdded(false); setGrams(g); }} />
            <Text style={[st.row, { marginTop: 10 }]}>Dans quel repas ?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{slots.map((x) => <Chip key={x.id} label={x.name} on={added && meal === x.id} onPress={() => add(x.id)} />)}</View>
          </Animated.View>)}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={st.step}>
            <Pressable accessibilityRole="button" accessibilityLabel="Moins" onPress={() => step(-1)} style={st.stepB}><Icon name="minus" size={16} color={c.text} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Portion : ${portionText(a.food, grams)}. Changer la portion ou le repas`} onPress={() => { hTap(); setOpen(!open); }} style={{ flex: 1, height: 54, justifyContent: 'center' }}><Text numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 12.5, lineHeight: 16, textAlign: 'center' }}>{portionText(a.food, grams)}</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Plus" onPress={() => step(1)} style={st.stepB}><Icon name="plus" size={16} color={c.text} /></Pressable>
          </View>
          {added
            ? <View style={[st.cta, { backgroundColor: 'rgb(24,44,36)', borderWidth: 1, borderColor: c.mint }]}><Icon name="check" size={17} color={c.mint} /><Text numberOfLines={1} style={{ color: '#BFF0D8', fontFamily: font.semi, fontSize: 15 }}>Ajouté</Text></View>
            : <Pressable accessibilityRole="button" onPress={() => { hTap(); setOpen(true); }} style={({ pressed }) => [st.cta, { backgroundColor: c.light, opacity: pressed ? 0.85 : 1 }]}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: c.ink, fontFamily: font.semi, fontSize: 15 }}>Ajouter à un repas</Text></Pressable>}
        </View>
      </View>
    </View>
  );
}

/** Une barre de « Dans ta journée » : déjà mangé, puis ce que la portion ajoute (couleur selon l'effet). */
function DayBar({ l }: { l: DayLine }) {
  const eaten = Math.min(1, l.eaten / l.target), add = Math.min(1 - eaten, l.add / l.target), over = l.eaten + l.add > l.target;
  const col = l.limit ? (over ? '#F08A6C' : l.add / l.target >= 0.25 ? '#E9B872' : c.accentSoft) : (over ? '#E9B872' : c.accentSoft);
  const pct = Math.round((l.add / l.target) * 100);
  return (
    <View style={{ marginTop: 14 }} accessible accessibilityLabel={`${l.label} : ${n0(l.add)} ${l.unit} ajoutés, ${pct} % ${l.limit ? 'du plafond' : 'de ta cible'}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
        <Text style={st.row}>{l.label}</Text>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>{f1(l.add)} {l.unit}<Text style={{ color: '#B9B4C8', fontFamily: font.regular }}>  {pct} % {l.limit ? 'du plafond' : 'de ta cible'}</Text></Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden', flexDirection: 'row' }}>
        <View style={{ width: `${eaten * 100}%`, backgroundColor: '#5B4BA8' }} />
        <View style={{ width: `${Math.max(add, l.add > 0 ? 0.015 : 0) * 100}%`, backgroundColor: col }} />
      </View>
      <Text style={[type.footnote, { marginTop: 4 }]}>{l.atLeast ? 'Au moins ' : ''}{n0(l.eaten)} {l.unit} déjà ce jour, sur {n0(l.target)}</Text>
    </View>);
}
const st = StyleSheet.create({
  badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  verdict: { borderRadius: 14, padding: 12, marginTop: 14 },
  title: { color: c.text, fontFamily: font.display, fontSize: 19 },
  row: { color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  body: { color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 12 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  col: { width: 82, textAlign: 'right', color: '#B9B4C8', fontFamily: font.regular, fontSize: 12.5 },
  panel: { borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.3)', backgroundColor: '#0F0E14', padding: 14 },
  step: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: 16, backgroundColor: '#1D1830', borderWidth: 1, borderColor: 'rgba(185,163,255,0.3)' },
  stepB: { width: 40, height: 54, alignItems: 'center', justifyContent: 'center' },
  cta: { flex: 1, height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
});
