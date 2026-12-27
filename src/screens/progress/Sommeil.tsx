import { Sheet } from '../../progress/scenes';
import { Seg } from '../../hubKit';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore, uid } from '../../store';
import { today } from '../../lib/nutrition';
import { dayShift, lastDays } from '../../lib/progress';
import { PHASE_LOOK, Phase, dur, frDate, hhmm, sleepHours, sleepPhases } from '../../lib/suivi';
import { idealBedtime } from '../../lib/bedtime';
import { nightAdvice, reminderIn } from '../../lib/night';
import { likelyTrainingDay } from '../../lib/plan';
import { detectLastNight, openSleepAccess, sleepAccess, sleepDetectAvailable } from '../../services/sleepDetect';
import { inSeconds } from '../../services/notify';
import { NightSky, WeekNights } from '../../progress/NightSky';
import { SleepTimeline } from '../../progress/SleepTimeline';
import { Area, Dots, Hypno, k } from '../../progress/kit';
import { StageOlos, useStagePerch } from '../../orb/StageOlos';
import { BigBtn, Pill, SectionHead } from '../../sport/kit';
import { alert } from '../../kit';
import { hSuccess, hTick } from '../../haptics';
import { Card, c, font, s } from '../../ui';

const GOAL = 8, OLOS = 72;

/** Page Sommeil : la nuit dans le ciel, ce qu'elle change pour la journée, les 7 dernières nuits et l'heure de coucher de ce soir. */
type Trend = 'sleep' | 'mood' | 'energy';
export default function SommeilPage() {
  const { checkins, setCheckins, sessions, programs, profile, settings } = useStore();
  const { width } = useWindowDimensions(), cw = width - 32;
  const [date, setDate] = useState(today());
  const cur = checkins.find((x) => x.date === date), noted = cur ? sleepHours(cur) : null;
  const [bed, setBed] = useState(1380), [wake, setWake] = useState(420), [edit, setEdit] = useState(false);
  const [q, setQ] = useState<number | undefined>(), [mood, setMood] = useState<number | undefined>(), [en, setEn] = useState<number | undefined>();
  useEffect(() => { setBed(cur?.bed ?? 1380); setWake(cur?.wake ?? 420); setQ(cur?.sleepQ); setEdit(false); }, [date, cur?.bed, cur?.wake]); // noter son humeur ne touche pas aux heures en cours de réglage
  useEffect(() => { setMood(cur?.mood); setEn(cur?.energy); }, [date, cur?.mood, cur?.energy]);
  const put = (x: object) => { setCheckins((p) => { const was = p.find((y) => y.date === date); return [...p.filter((y) => y.date !== date), { ...was, date, id: was?.id ?? uid(), ...x }]; }); hSuccess(); };
  const saveNight = (b = bed, w = wake) => { put({ bed: b, wake: w, sleepQ: q }); setEdit(false); };

  const [access, setAccess] = useState(false), [guess, setGuess] = useState<ReturnType<typeof detectLastNight>>(null);
  useEffect(() => {
    const read = () => { const a = sleepAccess(); setAccess(a); setGuess(a ? detectLastNight() : null); };
    read(); const sub = AppState.addEventListener('change', (x) => { if (x === 'active') read(); }); return () => sub.remove();
  }, []);
  const found = guess && guess.date === date && noted == null ? guess : null;

  const isToday = date === today();
  const nights = lastDays(7).map((d) => { const x = checkins.find((y) => y.date === d); return { date: d, day: new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' }), hours: x ? sleepHours(x) : null }; });
  const known = nights.filter((n) => n.hours != null), avg = known.length ? known.reduce((a, n) => a + n.hours!, 0) / known.length : null;
  const training = useMemo(() => likelyTrainingDay({ sessions, programs, profile, edits: settings.dayEdits }), [sessions, programs, profile, settings.dayEdits]);
  const ideal = useMemo(() => idealBedtime(checkins, today()), [checkins]);
  const ph = useMemo(() => (noted == null ? null : sleepPhases(noted)), [noted]);
  const hist = checkins.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-14), sh = hist.filter((x) => sleepHours(x) != null);
  const [trend, setTrend] = useState<Trend>('sleep');
  const lines: { v: Trend; l: string }[] = [{ v: 'sleep', l: 'Sommeil' }, ...(hist.filter((x) => x.mood).length > 1 ? [{ v: 'mood' as Trend, l: 'Humeur' }] : []), ...(hist.filter((x) => x.energy).length > 1 ? [{ v: 'energy' as Trend, l: 'Énergie' }] : [])];
  const line = lines.find((x) => x.v === trend) ?? lines[0];
  const label = isToday ? 'Cette nuit' : `Nuit du ${frDate(date)}`;
  const yest = checkins.find((x) => x.date === dayShift(date, -1));

  const [asked, setAsked] = useState(false);
  const remind = async () => {
    const wait = ideal && reminderIn(ideal.bed);
    if (!ideal || wait == null) return alert('C\'est déjà l\'heure', 'Le rappel tombe 30 minutes avant le coucher : pour ce soir, il est trop tard. Pose ton téléphone et repose-toi.');
    const id = await inSeconds('Bientôt l\'heure de dormir', `Couche-toi vers ${hhmm(ideal.bed)} pour te lever reposé à ${hhmm(ideal.wake)}.`, wait);
    if (!id) return alert('Rappel impossible', 'Autorise les notifications de Holmos dans les réglages de ton téléphone.');
    hSuccess(); setAsked(true);
  };

  const olos = useStagePerch('ProgSommeil'), say = useRef(0);
  const editor = noted == null || edit;
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => olos.scroll(e.nativeEvent.contentOffset.y)}>
      <NightSky key={date} label={label} hours={noted} goal={GOAL} bed={cur?.bed} wake={cur?.wake} />

      <View onLayout={(e) => { say.current = e.nativeEvent.layout.y; olos.spot(16 + OLOS / 2, 60 + say.current + OLOS / 2); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 }}>
        <View style={{ marginLeft: -6 }}><StageOlos route="ProgSommeil" size={OLOS} /></View>
        <View style={{ flex: 1, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(201,184,255,0.28)', backgroundColor: 'rgba(21,19,27,0.94)', paddingHorizontal: 14, paddingVertical: 11 }}>
          <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 14.5, lineHeight: 20 }}>{noted == null ? (found ? `J'ai repéré une nuit de ${hhmm(found.bed)} à ${hhmm(found.wake)}. C'est bien ça ?` : 'Dis-moi quand tu as dormi : j\'adapte mes conseils du jour.') : isToday ? nightAdvice(noted, GOAL, training) : noted >= GOAL - 0.25 ? 'Une nuit complète : ton corps a eu le temps de récupérer.' : `Il te manquait ${dur(GOAL - noted)} cette nuit-là.`}</Text>
        </View>
      </View>

      {found && !edit ? (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
          <View style={{ flex: 1 }}><BigBtn icon="check" title="Oui" onPress={() => { setBed(found.bed); setWake(found.wake); saveNight(found.bed, found.wake); }} /></View>
          <View style={{ flex: 1 }}><BigBtn ghost icon="edit" title="Corriger" onPress={() => { setBed(found.bed); setWake(found.wake); setEdit(true); }} /></View>
        </View>) : null}
      {found && !edit ? <Text style={[k.mute, { textAlign: 'center', marginBottom: 14 }]}>Estimé d'après ton écran, à 20 minutes près environ.</Text> : null}

      <View style={{ height: 22 }} />
      <Sheet>
      {editor && !(found && !edit) && (
        <Card glow pad={18}>
          <SleepTimeline bed={bed} wake={wake} yesterday={yest?.bed != null && yest?.wake != null ? { bed: yest.bed, wake: yest.wake } : null} onChange={(b, w) => { setBed(b); setWake(w); }} />
          <View style={{ height: 1, backgroundColor: c.border, marginVertical: 14 }} />
          <Text style={k.mute}>Comment as-tu dormi ?</Text><View style={{ height: 6 }} /><Dots value={q} onChange={setQ} color={c.indigo} low="Mal" high="Très bien" />
          <BigBtn style={{ marginTop: 16 }} icon="check" title={noted == null ? 'Enregistrer la nuit' : 'Mettre à jour'} onPress={() => saveNight()} />
          {edit && <BigBtn ghost style={{ marginTop: 10 }} title="Annuler" onPress={() => { setBed(cur?.bed ?? 1380); setWake(cur?.wake ?? 420); setQ(cur?.sleepQ); setEdit(false); }} />}
        </Card>)}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Tes 7 nuits</Text>
          <Text style={{ color: '#A9C8F5', fontFamily: font.semi, fontSize: 13 }}>{avg == null ? 'Aucune nuit notée' : `${dur(avg)} en moyenne`}</Text>
        </View>
        <WeekNights nights={nights} goal={GOAL} sel={date} onSel={(d) => { hTick(); setDate(d); }} />
        <Text style={[k.mute, { marginTop: 12 }]}>Pointillé : ton objectif de {GOAL} h. Touche une nuit pour la voir ou la noter.</Text>
        {noted != null && !edit && <BigBtn ghost style={{ marginTop: 12 }} icon="edit" title={isToday ? 'Corriger cette nuit' : `Corriger la nuit du ${frDate(date)}`} onPress={() => setEdit(true)} />}
      </Card>

      {ideal && (
        <Card accent={c.accentSoft}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5 }}>Ce soir</Text>
          <Text style={{ color: c.text, fontFamily: font.display, fontSize: 22, marginTop: 2 }}>Couche-toi vers {hhmm(ideal.bed)}</Text>
          <Text style={{ color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 14 }}>Pour te lever vers {hhmm(ideal.wake)} après {ideal.cycles} cycles de 90 minutes, avec 15 minutes pour t'endormir{ideal.debtMin >= 30 && ideal.cycles >= 6 ? `. Tu rattrapes une partie des ${dur(ideal.debtMin / 60)} qui te manquent par nuit` : ''}.</Text>
          <BigBtn icon={asked ? 'check' : 'bell'} title={asked ? 'Rappel prévu ce soir' : 'Me le rappeler'} ghost={asked} onPress={() => { if (!asked) remind(); }} />
        </Card>)}

      {ph && (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Phases estimées</Text><Pill text={`${ph.cycles} cycles`} color={c.indigo} /></View>
          <Hypno segs={ph.segs} width={cw} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {(['light', 'deep', 'rem'] as Phase[]).map((p) => <View key={p} style={{ alignItems: 'center', flex: 1 }}><View style={{ width: 24, height: 5, borderRadius: 3, backgroundColor: PHASE_LOOK[p].color, marginBottom: 4 }} /><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14 }}>{dur(ph[p] / 60)}</Text><Text style={k.mute}>{PHASE_LOOK[p].label}</Text></View>)}
          </View>
          <Text style={[k.mute, { marginTop: 10 }]}>Calculées d'après tes heures et des cycles de 90 minutes : ce n'est pas une mesure. Le sommeil profond sert surtout à la récupération musculaire.</Text>
        </Card>)}

      <Card>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19, marginBottom: 12 }}>{isToday ? 'Forme du jour' : `Forme du ${frDate(date)}`}</Text>
        <Text style={k.mute}>Humeur</Text><View style={{ height: 6 }} /><Dots value={mood} onChange={(n) => { setMood(n); put({ mood: n }); }} color={c.coral} low="Bas" high="Au top" />
        <View style={{ height: 14 }} />
        <Text style={k.mute}>Énergie</Text><View style={{ height: 6 }} /><Dots value={en} onChange={(n) => { setEn(n); put({ energy: n }); }} color={c.amber} low="Vidé" high="Plein" />
      </Card>

      {sleepDetectAvailable && !access ? (
        <Card>
          <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Détecter ma nuit automatiquement</Text>
          <Text style={[k.mute, { marginTop: 6 }]}>Holmos lit au réveil les heures où ton écran s'est éteint et rallumé. Rien ne tourne la nuit, rien ne quitte ton téléphone. Android demande d'autoriser « Holmos » dans l'accès aux données d'utilisation.</Text>
          <BigBtn ghost style={{ marginTop: 12 }} icon="moon" title="Activer la détection" onPress={openSleepAccess} />
        </Card>) : null}

      {sh.length > 1 && (<>
        <SectionHead title="14 dernières nuits" />
        <Card>
          <Seg value={line.v} options={lines} onChange={setTrend} />
          <View style={{ height: 10 }} />
          {line.v === 'sleep' ? <Area pts={sh.map((x) => ({ label: frDate(x.date), v: sleepHours(x)! }))} width={cw} color={c.indigo} target={GOAL} unit=" h" />
            : <Area pts={hist.filter((x) => x[line.v as 'mood' | 'energy']).map((x) => ({ label: frDate(x.date), v: x[line.v as 'mood' | 'energy']! }))} width={cw} color={line.v === 'mood' ? c.coral : c.amber} dec={0} unit=" sur 5" />}
        </Card>
      </>)}
      </Sheet>
    </ScrollView>);
}
