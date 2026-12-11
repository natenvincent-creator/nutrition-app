import { compositions, compositionVerdict } from '../lib/bodyfat';
import React, { useState } from 'react';
import { Alert, Image, ScrollView, View, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuth from 'expo-local-authentication';
import * as FS from 'expo-file-system/legacy';
import { useStore, uid } from '../store';
import { dailyTargets, today } from '../lib/nutrition';
import { kcalByDay, lastDays, macroAvg, streak, waterOn, weeklyReport, weightTrend } from '../lib/progress';
import { proposeKcal } from '../lib/nutrition';
import { BarChart, LineChart } from '../charts';
import { dailyAt, cancel } from '../services/notify';
import { hSuccess } from '../haptics';
import { useOrb } from '../orb/OrbContext';
import { Btn, Card, Chip, H, Input, T, c, s } from '../ui';

type Tab = 'poids' | 'nutrition' | 'corps' | 'suppl' | 'bilan';

/** Progrès : pesée hebdo + tendance, stats nutrition, mensurations/photos (Face ID), compléments, bilan hebdo, objectif adaptatif. */
export default function Progress() {
  const st = useStore();
  const { profile, setProfile, weighIns, setWeighIns, meals, sessions, measures, setMeasures, supplements, setSupplements, suppLogs, setSuppLogs, adjustments, setAdjustments, badges, water, settings, setSettings } = st;
  const { say } = useOrb();
  const { width } = useWindowDimensions();
  const cw = width - 32 - 32;
  const [tab, setTab] = useState<Tab>('poids');
  const [w, setW] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [m, setM] = useState({ waistCm: '', neckCm: '', hipCm: '', chestCm: '', armCm: '', thighCm: '' });
  const [sn, setSn] = useState(''), [sd, setSd] = useState(''), [sh, setSh] = useState('');
  const tr = weightTrend(weighIns);
  const days = lastDays(7);
  const target = dailyTargets(profile);
  const rep = weeklyReport(meals, sessions, weighIns, profile);
  const avg = macroAvg(meals, days);
  const prop = tr.ratePerWeek != null ? proposeKcal(target.kcal, tr.ratePerWeek, profile.gainKgPerWeek) : null;
  const pending = prop != null && Math.abs(prop - target.kcal) >= 100;

  const addWeight = () => {
    const v = +w.replace(',', '.'); if (!v) return;
    setWeighIns((p) => [...p.filter((x) => x.date !== today()), { id: uid(), date: today(), weightKg: v }]);
    setProfile({ ...profile, weightKg: v }); setW(''); hSuccess(); say(`Pesée enregistrée : ${v} kg.`, 'ok');
  };
  const accept = () => {
    if (prop == null) return;
    setProfile({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + (prop - target.kcal) });
    setAdjustments((p) => [...p, { id: uid(), weekStart: today(), fromKcal: target.kcal, proposedKcal: prop, accepted: true }]);
    say(`Objectif ajusté à ${prop} kcal.`, 'ok'); hSuccess();
  };
  const unlock = async () => {
    const hw = await LocalAuth.hasHardwareAsync(), enrolled = await LocalAuth.isEnrolledAsync();
    if (!hw || !enrolled) return Alert.alert('Verrouillage', 'Active Face ID / empreinte sur ton téléphone pour protéger tes photos.');
    const r = await LocalAuth.authenticateAsync({ promptMessage: 'Déverrouiller les photos corps' });
    if (r.success) setUnlocked(true);
  };
  const addPhoto = async () => {
    const r = await ImagePicker.launchCameraAsync({ quality: 0.6 }); if (r.canceled) return;
    const dest = (FS.documentDirectory ?? '') + `body-${Date.now()}.jpg`;
    await FS.copyAsync({ from: r.assets[0].uri, to: dest });
    setMeasures((p) => [...p, { id: uid(), date: today(), photoUri: dest }]);
  };
  const saveMeasure = () => {
    const n = (v: string) => (v ? +v.replace(',', '.') : undefined);
    setMeasures((p) => [...p, { id: uid(), date: today(), waistCm: n(m.waistCm), neckCm: n(m.neckCm), hipCm: n(m.hipCm), chestCm: n(m.chestCm), armCm: n(m.armCm), thighCm: n(m.thighCm) }]);
    setM({ waistCm: '', neckCm: '', hipCm: '', chestCm: '', armCm: '', thighCm: '' }); hSuccess();
  };
  const addSupp = async () => {
    if (!sn.trim()) return;
    const ok = /^\d{1,2}:\d{2}$/.test(sh);
    const id = ok && settings.notifications.supplements ? await dailyAt('Holmos', `${sn.trim()} : c'est l'heure.`, +sh.split(':')[0], +sh.split(':')[1]) : null;
    setSupplements((p) => [...p, { id: id ?? uid(), name: sn.trim(), dose: sd, reminderTime: ok ? sh : undefined }]);
    setSn(''); setSd(''); setSh('');
  };
  const delSupp = (id: string) => { cancel(id); setSupplements((p) => p.filter((x) => x.id !== id)); };
  const takenToday = (id: string) => suppLogs.some((l) => l.supplementId === id && l.date === today());
  const bodyList = measures.slice().reverse();
  const weightAt = (d: string) => { const b = weighIns.filter((x) => x.date <= d).sort((a, z) => z.date.localeCompare(a.date))[0] ?? weighIns[0]; return b?.weightKg ?? profile.weightKg; };
  const comp = compositions(profile, measures, weightAt);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {([['poids', 'Poids'], ['nutrition', 'Nutrition'], ['corps', 'Corps'], ['suppl', 'Compléments'], ['bilan', 'Bilan']] as [Tab, string][]).map(([k, l]) => <Chip key={k} label={l} on={tab === k} onPress={() => setTab(k)} />)}
      </View>
      {tab === 'poids' && (<>
        <Card glow>
          <H>Pesée hebdomadaire</H>
          <LineChart data={tr.series} width={cw} />
          <T mute>{tr.latest ? `Dernière pesée ${tr.latest} kg · objectif ${profile.targetKg} kg · reste ${(profile.targetKg - tr.latest).toFixed(1)} kg` : 'Ajoute ta première pesée.'}</T>
          {tr.ratePerWeek != null && <T>Tendance : {tr.ratePerWeek >= 0 ? '+' : ''}{tr.ratePerWeek.toFixed(2)} kg/semaine (visé +{profile.gainKgPerWeek})</T>}
          <Input placeholder="Poids du jour (kg)" keyboardType="decimal-pad" value={w} onChangeText={setW} />
          <Btn title="Enregistrer la pesée" onPress={addWeight} />
        </Card>
        {pending && prop != null && (
          <Card glow>
            <H>Ajustement proposé</H>
            <T>Ton poids évolue à {tr.ratePerWeek?.toFixed(2)} kg/semaine pour {profile.gainKgPerWeek} visé. Objectif suggéré : {prop} kcal/j (actuel {target.kcal}).</T>
            <Btn title={`Passer à ${prop} kcal`} onPress={accept} /><Btn ghost title="Garder l'objectif actuel" onPress={() => setAdjustments((p) => [...p, { id: uid(), weekStart: today(), fromKcal: target.kcal, proposedKcal: prop, accepted: false }])} />
          </Card>)}
        <Card><H>Séries et badges</H><T bold>Série en cours : {streak(meals, profile)} jour(s)</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{badges.map((b) => <Chip key={b.id} on label={b.label} onPress={() => {}} />)}</View>
          {!badges.length && <T mute>Tes premiers badges arrivent vite.</T>}</Card>
      </>)}
      {tab === 'nutrition' && (
        <Card><H>7 derniers jours</H>
          <BarChart values={kcalByDay(meals, days)} labels={days.map((d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'narrow' }))} target={target.kcal} width={cw} />
          <T mute>Moyenne {avg.kcal} kcal · P{avg.protein} G{avg.carbs} L{avg.fat} (jours saisis : {avg.days}/7)</T>
          <T mute>Hydratation aujourd'hui : {waterOn(water)} / {settings.waterGoalMl} ml</T>
        </Card>)}
      {tab === 'corps' && (<>
        <Card glow><H>Composition corporelle</H>
          {comp.length ? (<>
            <T bold size={22}>{String(comp[comp.length - 1].fatPct).replace('.', ',')} % de masse grasse</T>
            <T mute>Masse maigre ≈ {String(comp[comp.length - 1].leanKg).replace('.', ',')} kg · masse grasse ≈ {String(comp[comp.length - 1].fatKg).replace('.', ',')} kg</T>
            <T>{compositionVerdict(comp[0], comp[comp.length - 1])}</T>
          </>) : <T mute>Renseigne tour de taille et cou ci-dessous pour estimer ta masse grasse.</T>}
          <T mute size={11}>Estimation par la méthode de la Marine américaine : ± 3 à 4 points. Mesure toujours au même moment, détendu. Utile pour la tendance, pas pour le chiffre exact.</T>
        </Card>
        <Card><H>Mensurations</H>
          {([['waistCm', 'Tour de taille (cm, au nombril)'], ['neckCm', 'Cou (cm)'], ...(profile.sex === 'female' ? [['hipCm', 'Hanches (cm)'] as const] : []), ['chestCm', 'Poitrine (cm)'], ['armCm', 'Bras (cm)'], ['thighCm', 'Cuisse (cm)']] as const).map(([k, l]) => <Input key={k} placeholder={l} keyboardType="decimal-pad" value={m[k]} onChangeText={(v) => setM({ ...m, [k]: v })} />)}
          <Btn title="Enregistrer les mesures" onPress={saveMeasure} />
          {bodyList.filter((x) => !x.photoUri).slice(0, 4).map((x) => <T key={x.id} mute>{x.date} · taille {x.waistCm ?? '-'} · cou {x.neckCm ?? '-'} · poitrine {x.chestCm ?? '-'} · bras {x.armCm ?? '-'} · cuisse {x.thighCm ?? '-'}</T>)}
        </Card>
        <Card><H>Photos corps (privées)</H>
          {!unlocked ? <><T mute>Protégées par Face ID / empreinte. Stockées uniquement sur l'appareil.</T><Btn title="Déverrouiller" onPress={unlock} /></> : (<>
            <Btn title="Prendre une photo" onPress={addPhoto} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {bodyList.filter((x) => x.photoUri).map((x) => <View key={x.id}><Image source={{ uri: x.photoUri }} style={{ width: 100, height: 130, borderRadius: 12 }} /><T mute size={11}>{x.date}</T></View>)}
            </View>
            <Btn ghost small title="Reverrouiller" onPress={() => setUnlocked(false)} /></>)}
        </Card>
      </>)}
      {tab === 'suppl' && (<>
        <Card><H>Compléments du jour</H>
          {!supplements.length && <T mute>Ajoute whey, créatine...</T>}
          {supplements.map((x) => (
            <View key={x.id} style={s.row}><T>{x.name} {x.dose ? `· ${x.dose}` : ''} {x.reminderTime ? `· ${x.reminderTime}` : ''}</T>
              <View style={{ flexDirection: 'row' }}>
                <Chip label={takenToday(x.id) ? 'Pris' : 'Marquer pris'} on={takenToday(x.id)} onPress={() => setSuppLogs((p) => takenToday(x.id) ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }])} />
                <Chip label="x" onPress={() => delSupp(x.id)} /></View></View>))}
        </Card>
        <Card><H>Nouveau complément</H>
          <Input placeholder="Nom (ex. Créatine)" value={sn} onChangeText={setSn} /><Input placeholder="Dose (ex. 5 g)" value={sd} onChangeText={setSd} />
          <Input placeholder="Rappel quotidien HH:MM (optionnel)" value={sh} onChangeText={setSh} keyboardType="numbers-and-punctuation" />
          <Btn title="Ajouter" onPress={addSupp} /></Card>
      </>)}
      {tab === 'bilan' && (
        <Card glow><H>Bilan de la semaine</H>
          {rep.lines.map((l, i) => <T key={i}>{l}{'\n'}</T>)}
          <T mute size={12}>Récap quotidien et rappels intelligents : réglables ci-dessous.</T>
          {([['dailyRecap', 'Récap du soir (21 h 45)'], ['missedMeal', 'Repas oublié'], ['calorieBehind', 'Retard de calories'], ['supplements', 'Rappels compléments']] as const).map(([k, l]) => (
            <View key={k} style={s.row}><T>{l}</T><Chip label={settings.notifications[k] ? 'Activé' : 'Désactivé'} on={settings.notifications[k]} onPress={() => setSettings({ ...settings, notifications: { ...settings.notifications, [k]: !settings.notifications[k] } })} /></View>))}
          <View style={s.row}><T>Objectif d'eau : {settings.waterGoalMl} ml</T><View style={{ flexDirection: 'row' }}><Chip label="−250" onPress={() => setSettings({ ...settings, waterGoalMl: Math.max(1000, settings.waterGoalMl - 250) })} /><Chip label="+250" onPress={() => setSettings({ ...settings, waterGoalMl: settings.waterGoalMl + 250 })} /></View></View>
          <View style={s.row}><T>Sons d'Olos</T><Chip label={settings.sounds ? 'Activés' : 'Coupés'} on={settings.sounds} onPress={() => setSettings({ ...settings, sounds: !settings.sounds })} /></View>
          <View style={s.row}><T>Suggestions IA discrètes</T><Chip label={settings.aiSuggestions ? 'Activées' : 'Coupées'} on={settings.aiSuggestions} onPress={() => setSettings({ ...settings, aiSuggestions: !settings.aiSuggestions })} /></View>
          <T mute size={12}>Ajustements acceptés : {adjustments.filter((a) => a.accepted).length}</T>
        </Card>)}
    </ScrollView>
  );
}
