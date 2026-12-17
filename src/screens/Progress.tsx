import React, { useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { today } from '../lib/nutrition';
import { Card, c, font, s } from '../ui';
import { Ring } from '../Ring';
import { Icon } from '../icons';
import { BigBtn, Pill, SectionHead, Stepper } from '../sport/kit';
import { Area, BmiBar, HubTile, Kicker, Title, k } from '../progress/kit';
import { TRACK_TEXT, bmi, bmiZone, dur, fnum, frDate, goalInfo, prevEnd, scoreLook, sleepHours, weekScore, weekStats } from '../lib/suivi';
import { weightTrend } from '../lib/progress';
import { compositions } from '../lib/bodyfat';
import { strengthRecords } from '../lib/suivi';
import { hSuccess } from '../haptics';
import { useOrb } from '../orb/OrbContext';

/** Onglet Progrès : tableau de bord du profil (poids, objectif, score, IMC) + accès aux pages de suivi. */
export default function Progress({ navigation }: any) {
  const { profile, setProfile, weighIns, setWeighIns, meals, sessions, measures, checkins, supplements, suppLogs } = useStore();
  const { say } = useOrb();
  const { width } = useWindowDimensions();
  const g = useMemo(() => goalInfo(profile, weighIns), [profile, weighIns]);
  const [kg, setKg] = useState(Math.round(g.nowKg * 10) / 10);
  const wk = useMemo(() => weekStats(today(), meals, sessions, checkins), [meals, sessions, checkins]);
  const score = weekScore(wk, profile, g), look = scoreLook(score.total), tr = TRACK_TEXT[g.onTrack];
  const b = bmi(g.nowKg, profile.heightCm), bz = bmiZone(b);
  const weightAt = (d: string) => (weighIns.filter((x) => x.date <= d).sort((a, z) => z.date.localeCompare(a.date))[0] ?? weighIns[0])?.weightKg ?? profile.weightKg;
  const comp = compositions(profile, measures, weightAt), lastComp = comp[comp.length - 1];
  const night = checkins.slice().sort((a, z) => z.date.localeCompare(a.date)).find((x) => sleepHours(x) != null);
  const recs = strengthRecords(sessions);
  const nSupp = supplements.filter((x) => suppLogs.some((l) => l.supplementId === x.id && l.date === today())).length;
  const photos = measures.filter((m) => m.photoUri).length;

  const weigh = () => {
    setWeighIns((p) => [...p.filter((x) => x.date !== today()), { id: uid(), date: today(), weightKg: kg }]);
    setProfile({ ...profile, weightKg: kg }); hSuccess(); say(`Pesée enregistrée : ${fnum(kg)} kg.`, 'ok');
  };
  const go = (r: string) => () => navigation.navigate(r);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <Kicker>PROGRÈS</Kicker>
      <Title>Ton profil</Title>

      <Card glow pad={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Ring value={g.pct * 100} target={100} size={132} stroke={9} color={c.accent} label={`${fnum(g.nowKg)} kg`} sub={`vers ${fnum(g.targetKg, 0)} kg`} hint="Ton objectif de poids" />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ color: c.mute, fontFamily: font.medium, fontSize: 12, letterSpacing: 1 }}>OBJECTIF {fnum(g.targetKg, 0)} KG</Text>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 22 }}>{Math.abs(g.leftKg) < 0.1 ? 'Atteint !' : `Encore ${fnum(Math.abs(g.leftKg))} kg`}</Text>
            {g.etaDate ? <Text style={k.sub}>Arrivée estimée vers le {frDate(g.etaDate, { day: 'numeric', month: 'long' })} ({g.etaWeeks} sem.)</Text> : null}
            <Pill text={tr.label} color={tr.color} style={{ alignSelf: 'flex-start' }} />
          </View>
        </View>
        <Text style={[k.sub, { marginTop: 12 }]}>{tr.text}</Text>
        <View style={{ height: 1, backgroundColor: c.border, marginVertical: 14 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Stepper value={kg} onChange={setKg} step={0.1} min={30} max={250} format={(v) => `${fnum(v)} kg`} />
          <BigBtn style={{ flex: 1 }} icon="scale" title="Me peser" onPress={weigh} />
        </View>
      </Card>

      <Card pad={16} accent={look.color} hint="Score de la semaine">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Ring value={score.total} target={100} size={84} stroke={7} color={look.color} label={String(score.total)} sub="/100" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 17 }}>{look.label}</Text>
            <Text style={k.sub}>Ton score des 7 derniers jours : calories, protéines, séances, sommeil et poids.</Text>
          </View>
        </View>
        <BigBtn ghost style={{ marginTop: 12 }} icon="chart" title="Voir mon bilan et mes conseils" onPress={go('ProgBilan')} />
      </Card>

      <SectionHead title="Mon suivi" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <HubTile icon="scale" title="Poids" value={`${fnum(g.nowKg)} kg`} sub={g.rate != null ? `${g.rate >= 0 ? '+' : ''}${fnum(g.rate, 2)} kg / semaine` : 'Courbe et tendance'} color={c.accentSoft} onPress={go('ProgPoids')} />
        <HubTile icon="ruler" title="Corps" value={lastComp ? `${fnum(lastComp.fatPct)} % gras` : 'Mensurations'} sub={lastComp ? `Masse maigre ${fnum(lastComp.leanKg)} kg` : 'Taille, cou, bras…'} color={c.cyan} onPress={go('ProgCorps')} />
        <HubTile icon="moon" title="Sommeil" value={night ? dur(sleepHours(night)!) : 'À renseigner'} sub={night ? `Dernière nuit · ${frDate(night.date)}` : 'Nuit, humeur, énergie'} color={c.indigo} onPress={go('ProgSommeil')} />
        <HubTile icon="flame" title="Nutrition" value={wk.days ? `${wk.kcal} kcal/j` : 'Aucune saisie'} sub={wk.days ? `Moyenne 7 j · P${wk.protein} g` : 'Calories et macros'} color={c.orange} onPress={go('ProgNutrition')} />
        <HubTile icon="trophy" title="Force" value={recs[0] ? `${Math.round(recs[0].best1rm)} kg` : 'Records'} sub={recs[0] ? `${recs[0].name} (1RM est.)` : 'Tes meilleures charges'} color={c.amber} onPress={go('ProgForce')} />
        <HubTile icon="image" title="Photos" value={`${photos} photo${photos > 1 ? 's' : ''}`} sub="Avant / après, protégées" color={c.coral} onPress={go('ProgPhotos')} />
        <HubTile icon="pill" title="Compléments" value={supplements.length ? `${nSupp}/${supplements.length} pris` : 'Aucun'} sub="Rappels et suivi du jour" color={c.mint} onPress={go('ProgSuppl')} />
        <HubTile icon="settings" title="Réglages suivi" value="Eau, rappels" sub="Notifications, sons" color={c.mute} onPress={go('ProgBilan')} />
      </View>

      <Card pad={16}>
        <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Courbe de poids</Text>
        <Area pts={weightTrend(weighIns).series.slice(-30).map((p) => ({ label: frDate(p.date), v: p.t }))} width={width - 64} height={170} target={g.targetKg} unit=" kg" id="hub" />
      </Card>

      <Card pad={16}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Indice de masse corporelle</Text>
          <Pill text={bz.label} color={bz.color} />
        </View>
        <BmiBar value={b} goal={bmi(profile.targetKg, profile.heightCm)} width={width - 32 - 32} />
        <Text style={k.sub}>IMC {fnum(b)} aujourd'hui, {fnum(bmi(profile.targetKg, profile.heightCm))} à l'objectif. L'IMC ne distingue pas le muscle du gras : en prise de masse il grimpe, c'est normal. Regarde aussi ta masse grasse.</Text>
      </Card>
    </ScrollView>
  );
}
