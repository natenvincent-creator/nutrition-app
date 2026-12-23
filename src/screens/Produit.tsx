import React, { useEffect, useMemo, useState } from 'react';
import { Dots } from '../kit';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { fetchAnalysis, gradeColor, identifyProduct, ProductAnalysis, searchCandidates, Candidate, Point } from '../services/productAnalysis';
import { RISK_LABEL } from '../data/additives';
import { dailyTargets, entryFor, scale, slotForHour } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { GramSlider } from '../GramSlider';
import { hSuccess } from '../haptics';
import { Btn, Card, Chip, H, Label, T, c, font, s } from '../ui';

const RISK_COLOR = ['#2FBF71', '#F5C518', '#F28C28', '#E5484D'];
const LEVEL_COLOR: Record<Point['level'], string> = { good: '#2FBF71', ok: '#8BC34A', warn: '#F28C28', bad: '#E5484D' };

/** Jauge circulaire du score Holmos (0-100). */
function Gauge({ score, color }: { score: number; color: string }) {
  const r = 52, circ = 2 * Math.PI * r;
  return (
    <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={128} height={128} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={64} cy={64} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={10} fill="none" />
        <Circle cx={64} cy={64} r={r} stroke={color} strokeOpacity={0.35} strokeWidth={16} fill="none" strokeDasharray={`${(score / 100) * circ} ${circ}`} strokeLinecap="round" />
        <Circle cx={64} cy={64} r={r} stroke={color} strokeWidth={9} fill="none" strokeDasharray={`${(score / 100) * circ} ${circ}`} strokeLinecap="round" />
      </Svg>
      <Text style={{ color: '#fff', fontSize: 36, fontFamily: font.bold }}>{score}</Text>
      <Text style={{ color: c.mute, fontSize: 11, fontFamily: font.medium, marginTop: -2 }}>/ 100</Text>
    </View>);
}
/** Bandeau A-E, la lettre du produit est agrandie. */
function NutriStrip({ g, est }: { g?: string; est?: boolean }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {(['a', 'b', 'c', 'd', 'e'] as const).map((l) => {
          const on = g === l;
          return <View key={l} style={{ width: on ? 40 : 28, height: on ? 40 : 28, borderRadius: on ? 12 : 8, marginRight: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? gradeColor(l) : gradeColor(l) + '33', shadowColor: gradeColor(l), shadowOpacity: on ? 0.9 : 0, shadowRadius: 10 }}>
            <Text style={{ color: on ? '#fff' : gradeColor(l), fontFamily: font.bold, fontSize: on ? 20 : 13 }}>{l.toUpperCase()}</Text></View>;
        })}
      </View>
      {est && <Text style={{ color: c.mute, fontSize: 11, marginTop: 4 }}>Estimé par Holmos (non publié)</Text>}
    </View>);
}
const PointRow = ({ p }: { p: Point }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}>
    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: LEVEL_COLOR[p.level], marginRight: 12, shadowColor: LEVEL_COLOR[p.level], shadowOpacity: 0.9, shadowRadius: 6 }} />
    <View style={{ flex: 1 }}><T bold>{p.text}</T><T mute size={12}>{p.detail}</T></View>
  </View>);

/** Analyse complète d'un produit : par code-barres, photo, ou description (liste de candidats à choisir). */
export default function Produit({ route, navigation }: any) {
  const { code: code0, query, base64, uri, meal: meal0, date } = route.params ?? {};
  const { addMeal, slots, profile } = useStore();
  const { say, absorb } = useOrbActions();
  const [code, setCode] = useState<string | undefined>(code0);
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [a, setA] = useState<ProductAnalysis | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState(meal0 ?? slotForHour(slots));
  const kcalTarget = useMemo(() => dailyTargets(profile).kcal, [profile]);

  useEffect(() => {
    let off = false;
    (async () => {
      setLoading(true); setErr(''); setCands(null); setA(null);
      try {
        let cd = code, q: string | undefined = query;
        if (!cd && base64) { const id = await identifyProduct(base64); cd = id.barcode; q = id.query; if (!cd && !q) throw new Error("Je n'ai pas reconnu le produit. Essaie le code-barres ou décris-le."); }
        if (cd) {
          const r = await fetchAnalysis(cd, kcalTarget);
          if (off) return;
          if (r) { setA(r); setGrams(r.food.portions?.[0]?.grams ?? 100); }
          else if (q) cd = undefined;
          else setErr(`Produit ${cd} introuvable dans Open Food Facts. Essaie en photo ou en le décrivant.`);
        }
        if (!cd && q) { const l = await searchCandidates(q); if (off) return; if (!l.length) setErr('Aucun produit trouvé. Reformule avec la marque et le nom.'); else setCands(l); }
      } catch (e: any) { if (!off) setErr(e.message?.includes('Network') ? 'Réseau indisponible.' : e.message ?? 'Erreur.'); }
      if (!off) setLoading(false);
    })();
    return () => { off = true; };
  }, [code, query, base64]);

  const pick = (cd?: string) => { if (cd) { setCode(cd); } };
  const mealName = slots.find((x) => x.id === meal)?.name ?? meal;
  const add = () => {
    if (!a) return;
    addMeal(entryFor(a.food, grams, meal, date)); hSuccess(); absorb();
    say(`${a.food.name.split(' · ')[0]} ajouté au ${mealName.toLowerCase()}.`, 'ok');
    navigation.navigate('Accueil');
  };

  if (loading) return <View style={[s.screen, { alignItems: 'center', justifyContent: 'center' }]}>{uri && <Image source={{ uri }} style={{ width: 140, height: 140, borderRadius: 20, marginBottom: 20, opacity: 0.8 }} />}<Dots /><View style={{ height: 10 }} /><T mute>Olos analyse le produit...</T></View>;
  if (err) return <View style={s.screen}><Card><T color={c.warn}>{err}</T><Btn title="Réessayer" ghost onPress={() => navigation.goBack()} /></Card></View>;
  if (cands) return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 140 }}>
      <H>Quel produit ?</H>
      {cands.map((x, i) => (
        <Pressable key={i} onPress={() => pick(x.code)}>
          <Card pad={12}><View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {x.image ? <Image source={{ uri: x.image }} style={{ width: 52, height: 52, borderRadius: 10, marginRight: 12 }} resizeMode="contain" /> : <View style={{ width: 52, height: 52, marginRight: 12 }} />}
            <View style={{ flex: 1 }}><T bold>{x.name}</T>{x.brand ? <T mute size={12}>{x.brand}</T> : null}</View>
            {x.nutri && <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: gradeColor(x.nutri), alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontFamily: font.bold }}>{x.nutri.toUpperCase()}</Text></View>}
          </View></Card>
        </Pressable>))}
    </ScrollView>);
  if (!a) return null;
  const m = scale(a.food, grams);
  const max = a.maxDaily.grams;
  const olos = a.score >= 75 ? 'Bonne pioche. Tu peux y aller sans culpabilité.' : a.score >= 50 ? 'Correct. Rien de dramatique, mais ce n\'est pas le meilleur choix.' : a.score >= 25 ? 'Moyen. À garder pour de temps en temps.' : 'Je ne le mettrais pas dans ton panier habituel.';
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <Card glow accent={a.color}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Gauge score={a.score} color={a.color} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Label color={a.color}>Score Holmos</Label>
            <Text style={{ color: a.color, fontFamily: font.bold, fontSize: 24, marginBottom: 6 }}>{a.verdict}</Text>
            <T bold>{a.food.name.split(' · ')[0]}</T>
            <T mute size={12}>{[a.brand, a.quantity].filter(Boolean).join(' · ')}</T>
          </View>
          {a.image ? <Image source={{ uri: a.image }} style={{ position: 'absolute', right: -4, top: -6, width: 64, height: 64, borderRadius: 12, opacity: 0.9 }} resizeMode="contain" /> : null}
        </View>
        <View style={{ height: 12 }} />
        <T mute size={13}>« {olos} » — Olos</T>
      </Card>

      <Card>
        <Label>Nutri-Score</Label>
        {a.nutri ? <NutriStrip g={a.nutri} est={a.nutriEstimated} /> : <T mute>Non disponible pour ce produit.</T>}
        <View style={{ flexDirection: 'row', marginTop: 12, flexWrap: 'wrap' }}>
          {a.nova ? <Chip label={`NOVA ${a.nova} · ${['', 'brut', 'ingrédient culinaire', 'transformé', 'ultra-transformé'][a.nova]}`} on color={a.nova === 4 ? '#E5484D' : a.nova === 3 ? '#F28C28' : '#2FBF71'} onPress={() => {}} /> : null}
          {a.eco ? <Chip label={`Éco-Score ${a.eco.toUpperCase()}`} on color={gradeColor(a.eco)} onPress={() => {}} /> : null}
        </View>
      </Card>

      {a.negatives.length > 0 && <Card><Label color="#F28C28">Points négatifs</Label>{a.negatives.map((p, i) => <PointRow key={i} p={p} />)}</Card>}
      {a.positives.length > 0 && <Card><Label color="#2FBF71">Points positifs</Label>{a.positives.map((p, i) => <PointRow key={i} p={p} />)}</Card>}

      <Card>
        <Label>Additifs</Label>
        {a.additives.length === 0 ? <T mute>Aucun additif déclaré.</T> : a.additives.map((d) => (
          <View key={d.code} style={{ flexDirection: 'row', paddingVertical: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: RISK_COLOR[d.risk], marginRight: 12, marginTop: 5 }} />
            <View style={{ flex: 1 }}><T bold>{d.code} · {d.name}</T><T mute size={12}>{RISK_LABEL[d.risk]}{d.why ? ` — ${d.why}` : ''}</T></View>
          </View>))}
      </Card>

      <Card>
        <Label>Quantité conseillée</Label>
        <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 18, marginBottom: 4 }}>{a.maxDaily.text}</Text>
        <T mute size={12}>{a.maxDaily.why}</T>
        {max != null && max < 500 && a.food.portions?.[0] ? <T mute size={12}>Soit environ {Math.max(0.5, Math.round((max / a.food.portions[0].grams) * 2) / 2)} portion(s) de {a.food.portions[0].grams} g.</T> : null}
      </Card>

      <Card accent={a.bulk.ok ? '#2FBF71' : '#F28C28'}>
        <Label>Pour ta prise de masse</Label>
        <T>{a.bulk.text}</T>
        <T mute size={12}>{a.per100.kcal} kcal · P{a.per100.protein} G{a.per100.carbs} L{a.per100.fat} pour 100 g</T>
      </Card>

      {(a.ingredients || a.allergens.length > 0) && <Card>
        {a.allergens.length > 0 && <><Label>Allergènes</Label><T color={c.warn}>{a.allergens.join(', ')}</T><View style={{ height: 10 }} /></>}
        {a.ingredients ? <><Label>Ingrédients</Label><T mute size={12}>{a.ingredients}</T></> : null}
      </Card>}

      <Card glow>
        <Label>Ajouter à mon journal</Label>
        <T bold>{grams} g → {m.kcal} kcal · P{m.protein} G{m.carbs} L{m.fat}</T>
        <GramSlider value={grams} base={a.food.portions?.[0]?.grams ?? 100} onChange={setGrams} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>{slots.map((x) => <Chip key={x.id} label={x.name} on={meal === x.id} onPress={() => setMeal(x.id)} />)}</View>
        <Btn title={`Ajouter au journal · ${mealName}`} onPress={add} />
      </Card>
    </ScrollView>
  );
}
