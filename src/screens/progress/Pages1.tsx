import { kindOf, lowestKg, signedRate } from '../../lib/goal';
import { EmptyState } from '../../kit';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {Image, PanResponder, Pressable, Text, View, useWindowDimensions} from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import Svg, { Circle, G, Line, Path, Text as SText } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuth from 'expo-local-authentication';
import * as FS from 'expo-file-system/legacy';
import { useStore, uid } from '../../store';
import { dailyTargets, today } from '../../lib/nutrition';
import { weightTrend } from '../../lib/progress';
import { compositions, compositionVerdict } from '../../lib/bodyfat';
import { weekAdvice } from '../../lib/voyage';
import { trackLook, fnum, frDate, goalInfo } from '../../lib/suivi';
import { Card, Chip, c, font, s } from '../../ui';
import { BigBtn, IconBtn, Pill, SectionHead, Stepper } from '../../sport/kit';
import { Area, MultiLine, Sub, k } from '../../progress/kit';
import { BodyScene, PhotosScene, Sheet, WeightScene } from '../../progress/scenes';
import { Row, Seg } from '../../hubKit';
import { hSuccess } from '../../haptics';
import { useOrbActions } from '../../orb/OrbContext';
import { alert } from '../../kit';
import { DAYS_FR } from '../../lib/weeklyReview';
import { WeighRoutineCard } from '../../progress/WeighRoutine';
import { WeightCurve } from '../../progress/WeightCurve';
import { makeWeighIn, weighHint } from '../../lib/weighRoutine';

/** Page Poids : courbe, tendance, objectifs réglables, ajustement calorique proposé, historique. */
export function PoidsPage({ route }: any) {
  const { profile, setProfile, weighIns, setWeighIns, meals, sessions, workouts, checkins, adjustments, setAdjustments, settings, setSettings } = useStore();
  const { say } = useOrbActions();
  const { width } = useWindowDimensions(); const cw = width - 64;
  const [range, setRange] = useState<7 | 30 | 90 | 0>(30);
  const [weighOpen, setWeighOpen] = useState(!!route?.params?.weigh);
  const [kg, setKg] = useState(0);
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const tr = weightTrend(weighIns), target = dailyTargets(profile);
  // le même conseil que sur la page Progrès, jamais un deuxième chiffre
  const adv = useMemo(() => weekAdvice({ profile, meals, sessions, workouts, weighIns, checkins, adjustedOn: adjustments.filter((x) => x.accepted).map((x) => x.weekStart).sort().pop() }, today()), [profile, meals, sessions, workouts, weighIns, checkins, adjustments]);
  const prop = adv.kind === 'change' ? adv.to! : null, kept = adjustments.some((x) => x.accepted === false && +new Date(today()) - +new Date(x.weekStart) < 7 * 864e5);
  const pending = prop != null && !kept;
  const lim = range ? new Date(Date.now() - range * 864e5).toISOString().slice(0, 10) : '';
  const series = tr.series.filter((p) => p.date >= lim);
  const pts = series.length >= 2 ? series : tr.series.slice(-2);
  const kind = kindOf(profile);
  const tk = trackLook(g);
  const first = weighIns.map((x) => x.date).sort()[0];
  const weigh = () => {
    const td = today();
    setWeighIns((p) => [...p.filter((x) => x.date !== td), makeWeighIn(uid(), td, kg, settings)]);
    setProfile({ ...profile, weightKg: kg }); hSuccess(); setWeighOpen(false); say(`Pesée enregistrée : ${fnum(kg)} kg.`, 'ok');
  };
  const accept = () => {
    if (prop == null) return;
    setProfile({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + (prop - target.kcal) });
    setAdjustments((p) => [...p, { id: uid(), weekStart: today(), fromKcal: target.kcal, proposedKcal: prop, accepted: true }]);
    say(`Objectif ajusté à ${prop} kcal.`, 'ok'); hSuccess();
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <WeightScene start={g.startKg} now={g.nowKg} target={g.targetKg} since={weighIns.length > 1 ? frDate(first) : undefined} />
      <Sheet>
      <BigBtn icon="scale" title={weighOpen ? 'Fermer' : 'Me peser'} onPress={() => { if (!weighOpen) setKg(Math.round(g.nowKg * 10) / 10); setWeighOpen((x) => !x); }} />
      {weighOpen ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Stepper value={kg} onChange={setKg} step={0.1} min={30} max={250} format={(v) => `${fnum(v)} kg`} />
            <BigBtn style={{ flex: 1 }} icon="check" title="Enregistrer" onPress={weigh} />
          </View>
          {weighHint(settings) ? <Text style={{ marginTop: 10, fontFamily: font.regular, fontSize: 12.5, color: weighHint(settings)!.ok ? c.ok : c.amber }}>{weighHint(settings)!.text}</Text> : null}
        </Card>) : null}

      <SectionHead title="Courbe" />
      <Card>
        <Seg value={String(range)} options={[{ v: '7', l: '7 j' }, { v: '30', l: '1 mois' }, { v: '90', l: '3 mois' }, { v: '0', l: 'Tout' }]} onChange={(v) => setRange(+v as 7 | 30 | 90 | 0)} />
        <View style={{ height: 8 }} />
        {pts.length >= 2 ? <WeightCurve pts={pts} width={cw} target={g.targetKg} /> : <Sub>Il faut au moins deux pesées pour tracer la courbe.</Sub>}
        <Sub>Trait plein : tendance lissée, elle gomme l'eau et les repas d'un jour à l'autre. Points : tes pesées.</Sub>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16 }}>Rythme</Text><Pill text={tk.label} color={tk.color} /></View>
        <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 26, marginTop: 6 }}>{g.rate != null ? `${g.rate >= 0 ? '+' : ''}${fnum(g.rate, 2)} kg / sem.` : '–'}</Text>
        <Sub>Visé : {signedRate(profile.gainKgPerWeek)} kg / semaine. {tk.text}</Sub>
      </Card>

      {pending && prop != null && (
        <Card>
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16, marginBottom: 6 }}>Ajustement proposé par Olos</Text>
          <Sub>Objectif suggéré : {prop} kcal par jour (actuel : {target.kcal}), d'après ton rythme réel.</Sub>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <BigBtn style={{ flex: 1.3 }} title={`Passer à ${prop}`} onPress={accept} />
            <BigBtn ghost style={{ flex: 1 }} title="Garder" onPress={() => setAdjustments((p) => [...p, { id: uid(), weekStart: today(), fromKcal: target.kcal, proposedKcal: prop, accepted: false }])} />
          </View>
        </Card>)}

      <WeighRoutineCard />

      <SectionHead title="Mes objectifs" />
      <Card>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stepper label="Poids visé" value={profile.targetKg} step={0.5} min={kind === 'loss' ? lowestKg(profile.heightCm) : 30} max={200} format={(v) => `${fnum(v)} kg`} onChange={(v) => setProfile({ ...profile, targetKg: v })} />
          {kind !== 'keep' && <Stepper label="Rythme (kg/sem.)" value={profile.gainKgPerWeek} step={0.05} min={kind === 'loss' ? -Math.min(1, profile.weightKg * 0.01) : 0.1} max={kind === 'loss' ? -0.1 : 1} format={signedRate} onChange={(v) => setProfile({ ...profile, gainKgPerWeek: v })} />}
        </View>
        <View style={{ height: 12 }} />
        <Stepper label="Taille" value={profile.heightCm} step={1} min={120} max={230} format={(v) => `${v} cm`} onChange={(v) => setProfile({ ...profile, heightCm: v })} />
      </Card>

      <SectionHead title="Historique" />
      <Card>
        {!weighIns.length && <EmptyState icon="scale" title="Aucune pesée" body="Pèse-toi toujours au même moment (par exemple le matin à jeun, ou chaque vendredi avant de manger) : la courbe de tendance lisse les variations." style={{ borderWidth: 0, backgroundColor: 'transparent' }} />}
        {weighIns.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12).map((w) => (
          <View key={w.id} style={[k.deltaRow, { justifyContent: 'space-between' }]}>
            <Text style={k.deltaLabel}>{frDate(w.date, { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
            <Text style={k.deltaNow}>{fnum(w.weightKg)} kg{w.std === false ? <Text style={{ color: c.amber, fontSize: 11 }}>  hors rendez-vous</Text> : null}</Text>
            <IconBtn name="trash" size={34} onPress={() => setWeighIns((p) => p.filter((x) => x.id !== w.id))} />
          </View>))}
      </Card>
      </Sheet>
    </ScrollView>);
}

type MKey = 'waistCm' | 'neckCm' | 'hipCm' | 'chestCm' | 'armCm' | 'thighCm';
const MLAB: Record<MKey, string> = { waistCm: 'Taille', neckCm: 'Cou', hipCm: 'Hanches', chestCm: 'Poitrine', armCm: 'Bras', thighCm: 'Cuisse' };
const MDEF: Record<MKey, number> = { waistCm: 80, neckCm: 37, hipCm: 95, chestCm: 98, armCm: 33, thighCm: 55 };

/** Silhouette au trait fin avec les dernières mensurations et leur évolution. */
function Silhouette({ last, first }: { last: Partial<Record<MKey, number>>; first: Partial<Record<MKey, number>> }) {
  const tag = (k2: MKey, x: number, y: number, anchor: 'start' | 'end', lx: number) => {
    const v = last[k2]; if (v == null) return null; const d = first[k2] != null ? v - first[k2]! : 0;
    return (<G key={k2}><Line x1={x} y1={y} x2={lx} y2={y} stroke={c.cyan} strokeWidth={1} opacity={0.6} /><Circle cx={x} cy={y} r={3.5} fill={c.cyan} />
      <SText x={anchor === 'end' ? lx - 4 : lx + 4} y={y - 3} fill="#fff" fontFamily={font.semi} fontSize={12.5} textAnchor={anchor}>{fnum(v)} cm</SText>
      <SText x={anchor === 'end' ? lx - 4 : lx + 4} y={y + 11} fill={Math.abs(d) < 0.05 ? c.mute : d > 0 ? c.ok : c.coral} fontFamily={font.regular} fontSize={11} textAnchor={anchor}>{MLAB[k2]} {Math.abs(d) < 0.05 ? '' : `${d > 0 ? '+' : ''}${fnum(d)}`}</SText></G>);
  };
  return (
    <Svg width={318} height={250} viewBox="0 0 318 250" style={{ alignSelf: 'center' }}>
      <G stroke={c.accentSoft} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={150} cy={26} r={16} />
        <Path d="M142 42v8c-14 3-28 6-34 14l-8 44M158 42v8c14 3 28 6 34 14l8 44" />
        <Path d="M120 66c-3 30-2 55 4 80h52c6-25 7-50 4-80" />
        <Path d="M124 146l-6 90M176 146l6 90M150 146v10" />
      </G>
      {tag('neckCm', 150, 48, 'end', 62)}{tag('chestCm', 150, 82, 'start', 244)}{tag('armCm', 103, 90, 'end', 62)}{tag('waistCm', 126, 132, 'end', 62)}{tag('thighCm', 138, 180, 'start', 244)}
    </Svg>);
}

/** Page Corps : composition (masse grasse / maigre), mensurations avec silhouette et courbes. */
export function CorpsPage({ navigation }: any) {
  const { profile, weighIns, measures, setMeasures } = useStore();
  const { width } = useWindowDimensions(); const cw = width - 64;
  const list = useMemo(() => measures.filter((m) => !m.photoUri).sort((a, b) => a.date.localeCompare(b.date)), [measures]);
  const lastV = (k2: MKey) => [...list].reverse().find((m) => m[k2] != null)?.[k2];
  const keys: MKey[] = ['waistCm', 'neckCm', ...(profile.sex === 'female' ? (['hipCm'] as MKey[]) : []), 'chestCm', 'armCm', 'thighCm'];
  const [vals, setVals] = useState<Record<MKey, number>>(() => Object.fromEntries((Object.keys(MDEF) as MKey[]).map((x) => [x, lastV(x) ?? MDEF[x]])) as Record<MKey, number>);
  const [sel, setSel] = useState<MKey>('waistCm');
  const weightAt = (d: string) => (weighIns.filter((x) => x.date <= d).sort((a, z) => z.date.localeCompare(a.date))[0] ?? weighIns[0])?.weightKg ?? profile.weightKg;
  const comp = compositions(profile, measures, weightAt), lc = comp[comp.length - 1];
  const lastObj = Object.fromEntries(keys.map((x) => [x, lastV(x)])) as Partial<Record<MKey, number>>;
  const firstObj = Object.fromEntries(keys.map((x) => [x, list.find((m) => m[x] != null)?.[x]])) as Partial<Record<MKey, number>>;
  const save = () => { setMeasures((p) => [...p, { id: uid(), date: today(), ...Object.fromEntries(keys.map((x) => [x, vals[x]])) }]); hSuccess(); };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <BodyScene fatPct={lc?.fatPct} leanKg={lc?.leanKg} fatKg={lc?.fatKg} />
      <Sheet>
      <Card pad={14}><Row first color={c.coral} title="Photos avant / après" sub="Protégées par ton empreinte ou ton visage" onPress={() => navigation.navigate('ProgPhotos')} /></Card>
      <Card>
        {lc ? (<>
          <MultiLine width={cw} series={[{ name: 'Poids', color: c.accentSoft, v: comp.map((x) => x.weightKg) }, { name: 'Maigre', color: c.cyan, v: comp.map((x) => x.leanKg) }, { name: 'Gras', color: c.coral, v: comp.map((x) => x.fatKg) }]} />
          <Text style={[k.sub, { color: c.text, marginTop: 8 }]}>{compositionVerdict(comp[0], lc)}</Text>
        </>) : <Sub>Enregistre ton tour de taille et ton cou plus bas : Holmos estime ta masse grasse (méthode de la Marine américaine, ± 3 à 4 points). Mesure toujours au même moment, détendu.</Sub>}
      </Card>

      {list.length > 0 && <Card><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Ta silhouette</Text><Silhouette last={lastObj} first={firstObj} /><Sub>Les chiffres colorés montrent l'évolution depuis ta première mesure.</Sub></Card>}

      <SectionHead title="Nouvelle mesure" />
      <Card>
        {keys.map((x, i) => <View key={x} style={{ marginTop: i ? 10 : 0 }}><Stepper label={MLAB[x]} value={vals[x]} step={0.5} min={10} max={200} format={(v) => `${fnum(v)} cm`} onChange={(v) => setVals({ ...vals, [x]: v })} /></View>)}
        <BigBtn style={{ marginTop: 14 }} icon="check" title="Enregistrer les mesures" onPress={save} />
      </Card>

      {list.length > 1 && (<>
        <SectionHead title="Évolution" />
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{keys.map((x) => <Chip key={x} label={MLAB[x]} on={sel === x} onPress={() => setSel(x)} color={c.cyan} />)}</View>
          <Area pts={list.filter((m) => m[sel] != null).map((m) => ({ label: frDate(m.date), v: m[sel]! }))} width={cw} unit=" cm" color={c.cyan} />
        </Card>
      </>)}
      </Sheet>
    </ScrollView>);
}

/** Page Photos : protégées par Face ID, galerie et comparateur avant / après à glisser. */
export function PhotosPage() {
  const { measures, setMeasures } = useStore();
  const { width } = useWindowDimensions(); const W = width - 64, H = Math.round(W * 1.2);
  const [unlocked, setUnlocked] = useState(false);
  const [pos, setPos] = useState(W / 2);
  const startX = useRef(W / 2);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => { startX.current = Math.max(0, Math.min(W, e.nativeEvent.locationX)); setPos(startX.current); },
    onPanResponderMove: (_e, gs) => setPos(Math.max(0, Math.min(W, startX.current + gs.dx))),
  }), [W]);
  // Une photo d'un ancien téléphone n'est pas sauvegardée : son fichier n'existe plus, on ne l'affiche pas.
  const [gone, setGone] = useState<string[]>([]);
  useEffect(() => { Promise.all(measures.filter((m) => m.photoUri).map((m) => FS.getInfoAsync(m.photoUri!).then((i) => (i.exists ? '' : m.id)).catch(() => ''))).then((l) => setGone(l.filter(Boolean))); }, [measures]);
  const photos = measures.filter((m) => m.photoUri && !gone.includes(m.id)).sort((a, b) => a.date.localeCompare(b.date));
  const unlock = async () => {
    const hw = await LocalAuth.hasHardwareAsync(), en = await LocalAuth.isEnrolledAsync();
    if (!hw || !en) return alert('Verrouillage', 'Active Face ID / empreinte sur ton téléphone pour protéger tes photos.');
    const r = await LocalAuth.authenticateAsync({ promptMessage: 'Déverrouiller les photos corps' }); if (r.success) setUnlocked(true);
  };
  const add = async () => {
    const r = await ImagePicker.launchCameraAsync({ quality: 0.6 }); if (r.canceled) return;
    const dest = (FS.documentDirectory ?? '') + `body-${Date.now()}.jpg`; await FS.copyAsync({ from: r.assets[0].uri, to: dest });
    setMeasures((p) => [...p, { id: uid(), date: today(), photoUri: dest }]);
  };
  const first = photos[0], last = photos[photos.length - 1];
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
      <PhotosScene locked={!unlocked} count={photos.length} first={first && frDate(first.date)} last={last && last.id !== first?.id ? frDate(last.date) : undefined} />
      <Sheet>
      {!unlocked ? (
        <Card><Sub>Tes photos sont stockées uniquement sur ton téléphone et protégées par Face ID / empreinte.</Sub><BigBtn style={{ marginTop: 12 }} icon="lock" title="Déverrouiller" onPress={unlock} /></Card>
      ) : (<>
        <Card>
          {first && last && first.id !== last.id ? (<>
            <View style={{ width: W, height: H, borderRadius: 18, overflow: 'hidden', alignSelf: 'center' }} {...pan.panHandlers}>
              <Image source={{ uri: last.photoUri }} style={{ position: 'absolute', width: W, height: H }} resizeMode="cover" />
              <View style={{ position: 'absolute', width: pos, height: H, overflow: 'hidden' }}><Image source={{ uri: first.photoUri }} style={{ width: W, height: H }} resizeMode="cover" /></View>
              <View style={{ position: 'absolute', left: pos - 1, top: 0, bottom: 0, width: 2, backgroundColor: '#fff' }} />
              <View style={{ position: 'absolute', left: pos - 18, top: H / 2 - 18, width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, borderWidth: 2, borderColor: '#fff' }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={k.mute}>Avant, {frDate(first.date)}</Text><Text style={k.mute}>Après, {frDate(last.date)}</Text></View>
          </>) : <Sub>Prends au moins deux photos (même lumière, même pose) pour comparer avec le curseur.</Sub>}
          <BigBtn style={{ marginTop: 12 }} icon="camera" title="Prendre une photo" onPress={add} />
        </Card>
        <SectionHead title="Galerie" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {photos.slice().reverse().map((p) => (
            <Pressable key={p.id} onLongPress={() => alert('Supprimer cette photo ?', frDate(p.date), [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => setMeasures((x) => x.filter((m) => m.id !== p.id)) }])}>
              <Image source={{ uri: p.photoUri }} style={{ width: (W - 20) / 3, height: ((W - 20) / 3) * 1.3, borderRadius: 12 }} /><Text style={k.mute}>{frDate(p.date)}</Text>
            </Pressable>))}
        </View>
        <Text style={[k.mute, { marginTop: 8 }]}>Appui long sur une photo pour la supprimer.</Text>
        <BigBtn ghost style={{ marginTop: 14 }} title="Reverrouiller" onPress={() => setUnlocked(false)} />
      </>)}
      </Sheet>
    </ScrollView>);
}
