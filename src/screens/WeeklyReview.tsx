import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dots } from '../kit';
import { ActivityIndicator, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useStore, uid } from '../store';
import { dailyTargets } from '../lib/nutrition';
import { buildReview, lastReviewDate, localComment, todayStr } from '../lib/weeklyReview';
import { dur, fnum, frDate, weekLook } from '../lib/suivi';
import { reviewComment } from '../services/olos';
import { Bar, Card, c, font, s } from '../ui';
import { Ring } from '../Ring';
import { BigBtn, Pill } from '../sport/kit';
import { Area, DeltaRow, Sub } from '../progress/kit';
import { hSuccess, hTap } from '../haptics';
import { useOrbActions } from '../orb/OrbContext';

const Big = ({ children, color = c.text }: { children: React.ReactNode; color?: string }) => <Text style={{ color, fontFamily: font.bold, fontSize: 30 }}>{children}</Text>;
const Kick = ({ children }: { children: string }) => <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 }}>{children}</Text>;
const H = ({ children }: { children: string }) => <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 22, marginBottom: 12 }}>{children}</Text>;

/** Bilan hebdo d'Olos : cartes à faire défiler (semaine, poids, nutrition, entraînement, nouveaux objectifs, conclusion). */
export default function WeeklyReview({ navigation, route }: any) {
  const test = !!route?.params?.test;
  const st = useStore();
  const { profile, setProfile, meals, sessions, workouts, weighIns, checkins, settings, setSettings, setAdjustments } = st;
  const { say } = useOrbActions();
  const { width } = useWindowDimensions();
  const weekEnd = useMemo(() => (test ? todayStr() : lastReviewDate(settings)), [settings.reviewDay, settings.reviewHour, test]);
  const r = useMemo(() => buildReview(weekEnd, { profile, meals, sessions, workouts, weighIns, checkins }), [weekEnd, profile, meals, sessions, workouts, weighIns, checkins]);
  const [page, setPage] = useState(0);
  const [decided, setDecided] = useState<'accepted' | 'kept' | null>(null);
  const [comment, setComment] = useState<string | null>(null);
  const ref = useRef<any>(null);
  const pw = width, cw = width - 40, N = 6;
  const look = weekLook({ total: r.score, parts: r.parts }), p = r.proposal;

  useEffect(() => {
    let off = false;
    const summary = [
      `Semaine du ${frDate(r.days[0])} au ${frDate(weekEnd)}. Score ${r.score}/100. Repas saisis ${r.loggedDays}/7.`,
      `Moyenne ${r.avg.kcal} kcal/j (objectif ${r.target.kcal}), protéines ${r.avg.protein} g (objectif ${r.target.protein}).`,
      `Séances ${r.week.sessions} (semaine précédente ${r.prev.sessions}).`,
      r.weight.ratePerWeek != null ? `Tendance de poids ${r.weight.ratePerWeek.toFixed(2)} kg/sem. pour ${profile.gainKgPerWeek} visés.` : 'Pas assez de pesées pour la tendance.',
      p.state === 'change' ? `Ajustement proposé : ${p.deltaKcal > 0 ? '+' : ''}${p.deltaKcal} kcal/j (nouvel objectif ${p.next.kcal} kcal).` : `Objectifs : ${p.state === 'keep' ? 'maintenus' : 'pas assez de données pour ajuster'}.`,
    ].join('\n');
    reviewComment(summary).then((t) => { if (!off) setComment(t || localComment(r)); }).catch(() => { if (!off) setComment(localComment(r)); });
    return () => { off = true; };
  }, [weekEnd]);

  const go = (i: number) => { hTap(); ref.current?.scrollTo({ x: i * pw, animated: true }); };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / pw));
  const finish = (accept: boolean) => {
    if (test) { setDecided(accept ? 'accepted' : 'kept'); go(5); return; }
    if (accept && p.state === 'change') {
      setProfile({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + p.deltaKcal });
      setAdjustments((a) => [...a, { id: uid(), weekStart: r.days[0], fromKcal: p.current.kcal, proposedKcal: p.next.kcal, accepted: true }]);
      hSuccess(); say(`Nouvel objectif : ${p.next.kcal} kcal.`, 'ok');
    } else if (p.state === 'change') setAdjustments((a) => [...a, { id: uid(), weekStart: r.days[0], fromKcal: p.current.kcal, proposedKcal: p.next.kcal, accepted: false }]);
    setDecided(accept ? 'accepted' : 'kept');
    setSettings({ ...settings, reviewDone: weekEnd });
    go(5);
  };

  const delta = (v: number | null, unit: string, good: 'up' | 'down' = 'up') => v == null ? '–' : `${v > 0 ? '+' : ''}${fnum(v, 2)}${unit}`;
  const pts = useMemo(() => {
    const sorted = weighIns.filter((w) => w.date <= weekEnd).sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
    return sorted.map((w) => ({ label: frDate(w.date), v: w.weightKg }));
  }, [weighIns, weekEnd]);

  const Page = ({ children }: { children: React.ReactNode }) => (
    <ScrollView style={{ width: pw }} contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>);

  return (
    <View style={s.screen}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} scrollEventThrottle={16}>
        <Page>
          <Kick>{test ? 'Aperçu · rien ne sera modifié' : 'Bilan de la semaine'}</Kick>
          <H>{`${frDate(r.days[0])} – ${frDate(weekEnd)}`}</H>
          <Card glow pad={20}>
            <View style={{ alignItems: 'center' }}>
              <Ring value={r.score} target={100} size={170} stroke={12} color={look.color} label={String(r.score)} sub="/100" hint="Score de la semaine" />
              <Text style={{ color: look.color, fontFamily: font.bold, fontSize: 20, marginTop: 14 }}>{look.label}</Text>
            </View>
            <View style={{ marginTop: 14 }}>{r.parts.map((x) => <Bar key={x.label} label={x.label} value={x.got} target={x.max} color={look.color} />)}</View>
          </Card>
          <Sub>Fais défiler pour voir le détail, puis valider tes nouveaux objectifs.</Sub>
        </Page>

        <Page>
          <Kick>Poids</Kick><H>Ta tendance</H>
          <Card glow>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View><Sub>Pesée de la semaine</Sub><Big>{r.weight.endKg != null ? `${fnum(r.weight.endKg)} kg` : '–'}</Big></View>
              <View style={{ alignItems: 'flex-end' }}><Sub>Évolution (tendance)</Sub><Big color={c.accentSoft}>{delta(r.weight.trendDelta, ' kg')}</Big></View>
            </View>
            <Area pts={pts} width={cw - 32} height={170} target={profile.targetKg} unit=" kg" id="wr" />
          </Card>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16 }}>Rythme</Text>
              <Pill text={r.goal.onTrack === 'ok' ? 'En bonne voie' : r.goal.onTrack === 'unknown' ? 'Pas assez de données' : r.goal.onTrack === 'slow' ? 'Un peu lent' : r.goal.onTrack === 'fast' ? 'Un peu rapide' : 'À corriger'} color={r.goal.onTrack === 'ok' ? c.ok : c.amber} />
            </View>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 24, marginTop: 6 }}>{r.weight.ratePerWeek != null ? `${r.weight.ratePerWeek >= 0 ? '+' : ''}${fnum(r.weight.ratePerWeek, 2)} kg / sem.` : '–'}</Text>
            <Sub>Visé : +{fnum(profile.gainKgPerWeek, 2)} kg / semaine. {r.weight.weighIns === 0 ? 'Aucune pesée cette semaine : pèse-toi pour affiner mes calculs.' : ''}</Sub>
          </Card>
        </Page>

        <Page>
          <Kick>Nutrition</Kick><H>Ce que tu as mangé</H>
          <Card glow>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View><Sub>Moyenne / jour</Sub><Big>{r.avg.kcal} kcal</Big></View>
              <View style={{ alignItems: 'flex-end' }}><Sub>Objectif</Sub><Big color={c.accentSoft}>{r.target.kcal}</Big></View>
            </View>
            <View style={{ marginTop: 12 }}>
              <Bar label="Calories" value={r.avg.kcal} target={r.target.kcal} color={c.accent} />
              <Bar label={`Protéines · ${r.avg.protein} g`} value={r.avg.protein} target={r.target.protein} color={c.mint} />
              <Bar label={`Glucides · ${r.avg.carbs} g`} value={r.avg.carbs} target={r.target.carbs} color={c.amber} />
              <Bar label={`Lipides · ${r.avg.fat} g`} value={r.avg.fat} target={r.target.fat} color={c.coral} />
            </View>
          </Card>
          <Card><Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{r.loggedDays} jour{r.loggedDays > 1 ? 's' : ''} saisi{r.loggedDays > 1 ? 's' : ''} sur 7</Text>
            <Sub>{r.loggedDays >= 6 ? 'Suivi très fiable.' : 'Plus ton suivi est complet, plus les ajustements sont précis.'}</Sub></Card>
        </Page>

        <Page>
          <Kick>Entraînement</Kick><H>Ta semaine au sport</H>
          <Card glow>
            <DeltaRow icon="dumbbell" label="Séances" now={r.week.sessions} prev={r.prev.sessions} />
            <DeltaRow icon="trophy" label="Volume (kg)" now={r.week.volume || null} prev={r.prev.volume || null} />
            <DeltaRow icon="flame" label="Calories brûlées / jour" now={r.workoutKcalPerDay || null} prev={null} />
            <DeltaRow icon="moon" label="Sommeil (h)" now={r.week.sleep} prev={r.prev.sleep} dec={1} />
          </Card>
          {r.week.sleep != null && <Sub>Sommeil moyen : {dur(r.week.sleep)}.</Sub>}
        </Page>

        <Page>
          <Kick>Nouveaux objectifs</Kick><H>{p.state === 'change' ? 'Ma proposition' : p.state === 'keep' ? 'Objectifs maintenus' : 'Pas encore d\'ajustement'}</H>
          <Card glow pad={20}>
            {p.state === 'change' ? (<>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
                <View style={{ alignItems: 'center' }}><Sub>Actuel</Sub><Big color={c.mute}>{p.current.kcal}</Big></View>
                <Text style={{ color: c.accentSoft, fontFamily: font.bold, fontSize: 24 }}>→</Text>
                <View style={{ alignItems: 'center' }}><Sub>Nouveau</Sub><Big color={c.accentSoft}>{p.next.kcal}</Big></View>
              </View>
              <Text style={{ color: p.deltaKcal > 0 ? c.ok : c.amber, fontFamily: font.semi, textAlign: 'center', marginTop: 4 }}>{p.deltaKcal > 0 ? '+' : ''}{p.deltaKcal} kcal / jour</Text>
              <View style={{ marginTop: 14 }}>
                {([['Protéines', 'protein'], ['Glucides', 'carbs'], ['Lipides', 'fat']] as const).map(([l, k]) => (
                  <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
                    <Text style={{ color: c.mute, fontFamily: font.regular }}>{l}</Text>
                    <Text style={{ color: c.text, fontFamily: font.semi }}>{p.current[k]} g → {p.next[k]} g</Text>
                  </View>))}
              </View>
            </>) : <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 15, lineHeight: 22 }}>Objectif actuel : {r.target.kcal} kcal · P{r.target.protein} G{r.target.carbs} L{r.target.fat}.</Text>}
            <Sub>{p.reason}</Sub>
            {p.maintenance != null && <Sub>Dépense estimée d'après tes données : {p.maintenance} kcal/j (hors séances).</Sub>}
          </Card>
          {p.state === 'change' ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <BigBtn style={{ flex: 1.4 }} icon="check" title="Valider" onPress={() => finish(true)} />
              <BigBtn ghost style={{ flex: 1 }} title="Garder l'actuel" onPress={() => finish(false)} />
            </View>) : <BigBtn icon="check" title="Continuer" onPress={() => finish(false)} />}
        </Page>

        <Page>
          <Kick>Mot d'Olos</Kick><H>À la semaine prochaine</H>
          <Card glow pad={20}>
            {comment == null ? <Dots /> : <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 15.5, lineHeight: 23 }}>{comment}</Text>}
          </Card>
          {decided === 'accepted' && <Card><Text style={{ color: c.ok, fontFamily: font.semi }}>{test ? `Aperçu : ton objectif passerait à ${p.next.kcal} kcal/jour.` : `Nouvel objectif appliqué : ${p.next.kcal} kcal/jour.`}</Text></Card>}
          {decided === 'kept' && <Card><Text style={{ color: c.mute, fontFamily: font.regular }}>Objectifs inchangés.</Text></Card>}
          <BigBtn icon="check" title={decided ? 'Terminer' : 'Fermer'} onPress={() => navigation.goBack()} />
        </Page>
      </ScrollView>
      <View pointerEvents="box-none" style={{ position: 'absolute', bottom: 28, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        {Array.from({ length: N }).map((_, i) => <View key={i} style={{ width: page === i ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: page === i ? c.accentSoft : 'rgba(255,255,255,0.22)' }} />)}
      </View>
    </View>);
}
