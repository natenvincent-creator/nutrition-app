import { trackLook } from '../lib/suivi';
import { GOAL_NAME, kindOf } from '../lib/goal';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Dots } from '../kit';
import { useStore, uid } from '../store';
import { kcalByDay } from '../lib/progress';
import { Review, buildReview, lastReviewDate, localComment, todayStr } from '../lib/weeklyReview';
import { dur, fnum, frDate, weekLook, weekTips } from '../lib/suivi';
import { reviewComment } from '../services/olos';
import { Card, c, font } from '../ui';
import { BigBtn, Pill } from '../sport/kit';
import { Area, DeltaRow } from '../progress/kit';
import { PointsBar } from '../scan/ScoreCloche';
import { DayColumns, PartRow, Steps, WeekCloche, nf, soft, st } from '../review/parts';
import { hSuccess, hTap } from '../haptics';
import { StageOlos, useStagePerch } from '../orb/StageOlos';

const NAMES = ['Ta semaine', 'Ton poids', 'Ta nutrition', 'Ton entraînement', 'Tes objectifs', 'Le mot d\'Olos'];
const OLOS = 132, HEADER = 60;
const signed = (v: number | null, unit: string) => (v == null ? 'Inconnue' : `${v > 0 ? '+' : ''}${fnum(v, 2)}${unit}`);

/** Une page du bilan : exactement la largeur de l'écran, et elle défile seule si le téléphone est petit. */
const Page = ({ w, children }: { w: number; children: React.ReactNode }) => (
  <ScrollView overScrollMode="never" style={{ width: w }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>);

/** Bilan hebdo d'Olos : six pages à faire défiler (semaine, poids, nutrition, entraînement, objectifs, mot d'Olos). */
export default function WeeklyReview({ navigation, route }: any) {
  const test = !!route?.params?.test;
  const { profile, setProfile, meals, sessions, workouts, weighIns, checkins, settings, setSettings, setAdjustments } = useStore();
  const { width: W } = useWindowDimensions();
  const weekEnd = useMemo(() => (test ? todayStr() : lastReviewDate(settings)), [settings.reviewDay, settings.reviewHour, test]);
  const [page, setPage] = useState(0), [seen, setSeen] = useState(0);
  const [decided, setDecided] = useState<'accepted' | 'kept' | null>(null);
  const [comment, setComment] = useState<string | null>(null);
  const ref = useRef<any>(null);
  // Une fois la décision prise, le bilan se fige : valider change le profil, et la proposition ne doit pas se recalculer dessus.
  const frozen = useRef<Review | null>(null);
  const r = useMemo(() => {
    if (decided && frozen.current) return frozen.current;
    return (frozen.current = buildReview(weekEnd, { profile, meals, sessions, workouts, weighIns, checkins }));
  }, [decided, weekEnd, profile, meals, sessions, workouts, weighIns, checkins]);
  const look = weekLook({ total: r.score, parts: r.parts }), p = r.proposal;
  const cols = useMemo(() => kcalByDay(meals, r.days).map((v, i) => ({ v, label: new Date(r.days[i] + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' }) })), [meals, r.days]);
  const pts = useMemo(() => weighIns.filter((w) => w.date <= weekEnd).sort((a, b) => a.date.localeCompare(b.date)).slice(-12).map((w) => ({ label: frDate(w.date), v: w.weightKg })), [weighIns, weekEnd]);
  const lever = r.parts.slice().sort((a, b) => b.max - b.got - (a.max - a.got))[0];
  const tip = weekTips(r.week, r.prev, profile, r.goal)[0];

  useEffect(() => {
    let off = false;
    const summary = [
      `Semaine du ${frDate(r.days[0])} au ${frDate(weekEnd)}. Score ${r.score}/100. Repas saisis ${r.loggedDays}/${r.week.span}.`,
      `Moyenne ${r.avg.kcal} kcal/j (objectif ${r.target.kcal}), protéines ${r.avg.protein} g (objectif ${r.target.protein}).`,
      `Séances ${r.week.sessions} (semaine précédente ${r.prev.sessions}).`,
      r.weight.ratePerWeek != null ? `Tendance de poids ${r.weight.ratePerWeek.toFixed(2)} kg/sem. pour ${profile.gainKgPerWeek} visés (objectif : ${GOAL_NAME[kindOf(profile)].toLowerCase()}).` : 'Pas assez de pesées pour la tendance.',
      p.state === 'change' ? `Ajustement proposé : ${p.deltaKcal > 0 ? '+' : ''}${p.deltaKcal} kcal/j (nouvel objectif ${p.next.kcal} kcal).` : `Objectifs : ${p.state === 'keep' ? 'maintenus' : 'pas assez de données pour ajuster'}.`,
    ].join('\n');
    reviewComment(summary).then((t) => { if (!off) setComment(t || localComment(r)); }).catch(() => { if (!off) setComment(localComment(r)); });
    return () => { off = true; };
  }, [weekEnd]);

  const go = (i: number) => { hTap(); ref.current?.scrollTo({ x: i * W, animated: true }); };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => { const i = Math.max(0, Math.min(5, Math.round(e.nativeEvent.contentOffset.x / W))); if (i !== page) { setPage(i); setSeen((x) => Math.max(x, i)); } };
  const finish = (accept: boolean) => {
    if (test) { setDecided(accept ? 'accepted' : 'kept'); go(5); return; }
    if (accept && p.state === 'change') {
      setProfile({ ...profile, kcalAdjust: (profile.kcalAdjust ?? 0) + p.deltaKcal });
      setAdjustments((a) => [...a, { id: uid(), weekStart: r.days[0], fromKcal: p.current.kcal, proposedKcal: p.next.kcal, accepted: true }]);
      hSuccess();
    } else if (p.state === 'change') setAdjustments((a) => [...a, { id: uid(), weekStart: r.days[0], fromKcal: p.current.kcal, proposedKcal: p.next.kcal, accepted: false }]);
    setDecided(accept ? 'accepted' : 'kept');
    setSettings({ ...settings, reviewDone: weekEnd });
    go(5);
  };

  // Olos quitte son coin pour venir dire son mot sur la dernière page.
  const olos = useStagePerch('BilanHebdo'), top = useRef(0);
  useEffect(() => { olos.spot(W / 2, page === 5 ? HEADER + top.current + 8 + OLOS / 2 : 0); }, [page, W, olos.spot]);

  const pending = p.state === 'change' && !decided;
  const close = () => { if (!test && !decided && p.state !== 'change') setSettings({ ...settings, reviewDone: weekEnd }); navigation.goBack(); };
  const macros = [['Protéines', 'protein', c.p], ['Glucides', 'carbs', c.g], ['Lipides', 'fat', c.coral]] as const;
  const show = (i: number) => i <= seen + 1; // la page suivante est prête avant d'arriver

  return (
    <View style={{ flex: 1 }}>
      <Steps names={NAMES} page={page} onGo={go} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <Text numberOfLines={1} style={{ color: soft, fontFamily: font.regular, fontSize: 13 }}>{test ? 'Aperçu, rien ne sera modifié' : `Du ${frDate(r.days[0])} au ${frDate(weekEnd)}`}</Text>
        <Text accessibilityRole="header" numberOfLines={1} style={{ color: c.text, fontFamily: font.display, fontSize: 26, lineHeight: 32 }}>{NAMES[page]}</Text>
      </View>

      <ScrollView overScrollMode="never" ref={ref} style={{ flex: 1 }} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32} onLayout={(e) => { top.current = e.nativeEvent.layout.y; }}>
        <Page w={W}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <WeekCloche score={r.score} color={look.color} on />
            <View style={{ flex: 1 }}>
              <Text style={{ color: look.color, fontFamily: font.display, fontSize: 22, lineHeight: 27 }}>{look.label}</Text>
              <Text style={[st.body, { marginTop: 6 }]}>{lever.got >= lever.max * 0.9 ? 'Tous tes points sont au vert. Continue comme ça.' : `Ton plus gros levier : ${lever.label.toLowerCase()}, ${lever.max - lever.got} points à gagner.`}</Text>
            </View>
          </View>
          <Card>{r.parts.map((x, i) => <PartRow key={x.label} {...x} on i={i} />)}</Card>
        </Page>

        <Page w={W}>{show(1) && <>
          <Card accent={c.accentSoft}>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 10 }}>
              <View style={{ flex: 1 }}><Text style={st.small}>Dernière pesée</Text><Text numberOfLines={1} adjustsFontSizeToFit style={st.big}>{r.weight.endKg != null ? `${fnum(r.weight.endKg)} kg` : 'Aucune'}</Text></View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}><Text style={st.small}>Évolution</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[st.big, { color: c.accentSoft }]}>{signed(r.weight.trendDelta, ' kg')}</Text></View>
            </View>
            <Area pts={pts} width={W - 66} height={170} target={profile.targetKg} unit=" kg" />
          </Card>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><Text style={st.h}>Rythme</Text><Pill text={trackLook(r.goal).label} color={r.goal.onTrack === 'ok' ? c.ok : c.amber} /></View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[st.big, { fontSize: 28, lineHeight: 36, marginTop: 4 }]}>{signed(r.weight.ratePerWeek, ' kg par semaine')}</Text>
            <Text style={st.small}>Visé : {signed(profile.gainKgPerWeek, ' kg par semaine')}.{r.weight.weighIns === 0 ? ' Aucune pesée cette semaine : pèse-toi pour affiner mes calculs.' : ''}</Text>
          </Card>
        </>}</Page>

        <Page w={W}>{show(2) && <>
          <Card accent={c.accentSoft}>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
              <View style={{ flex: 1 }}><Text style={st.small}>Moyenne par jour noté</Text><Text numberOfLines={1} adjustsFontSizeToFit style={st.big}>{r.loggedDays ? nf(r.avg.kcal) : 0}<Text style={st.small}> kcal</Text></Text></View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}><Text style={st.small}>Objectif</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[st.big, { color: c.accentSoft }]}>{nf(r.target.kcal)}<Text style={st.small}> kcal</Text></Text></View>
            </View>
            <DayColumns days={cols} target={r.target.kcal} on={seen >= 2} />
            <Text style={[st.small, { marginTop: 10 }]}>{r.loggedDays} jour{r.loggedDays > 1 ? 's' : ''} noté{r.loggedDays > 1 ? 's' : ''} sur {r.week.span}. {r.loggedDays >= 6 ? 'Ton suivi est très fiable.' : 'Plus tu notes, plus mes ajustements sont justes.'}</Text>
          </Card>
          <Card>{macros.map(([l, k, col], i) => (
            <View key={k} style={{ marginTop: i ? 13 : 0 }}>
              <View style={st.between}><Text style={st.row}>{l}</Text><Text style={st.val}>{r.loggedDays ? r.avg[k] : 0} g<Text style={{ color: soft, fontFamily: font.regular }}> / {r.target[k]} g</Text></Text></View>
              <PointsBar pct={seen >= 2 && r.loggedDays ? Math.min(1, r.avg[k] / r.target[k]) : 0} color={col} delay={300 + i * 110} />
            </View>))}</Card>
        </>}</Page>

        <Page w={W}>{show(3) && <>
          <Card accent={c.accentSoft}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}><Text style={st.h}>{r.week.sessions} séance{r.week.sessions > 1 ? 's' : ''}</Text><Text style={st.small}>{r.prev.sessions} la semaine d'avant</Text></View>
            <View style={{ flexDirection: 'row' }}>
              {r.days.map((d, i) => { const hit = sessions.some((x) => x.date === d); return (
                <View key={d} accessible accessibilityLabel={`${cols[i].label} : ${hit ? 'séance faite' : 'repos'}`} style={{ flex: 1, alignItems: 'center', gap: 7 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: hit ? c.accentSoft : 'rgba(255,255,255,0.14)', backgroundColor: hit ? '#5B45A8' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{hit && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#EFE8FF' }} />}</View>
                  <Text style={{ color: soft, fontFamily: font.regular, fontSize: 12.5 }}>{cols[i].label.charAt(0).toUpperCase()}</Text>
                </View>); })}
            </View>
          </Card>
          <Card>
            <DeltaRow icon="trophy" label="Volume (tonnes)" now={r.week.volume ? r.week.volume / 1000 : null} prev={r.prev.volume ? r.prev.volume / 1000 : null} dec={1} />
            <DeltaRow icon="flame" label="Calories brûlées par jour" now={r.workoutKcalPerDay || null} prev={null} />
            <DeltaRow icon="moon" label="Sommeil (h)" now={r.week.sleep} prev={r.prev.sleep} dec={1} />
          </Card>
          {r.week.sleep != null && <Text style={[st.small, { textAlign: 'center' }]}>Tu as dormi {dur(r.week.sleep)} par nuit en moyenne.</Text>}
        </>}</Page>

        <Page w={W}>{show(4) && <>
          <Card accent={c.accentSoft}>
            <Text style={[st.h, { marginBottom: 10 }]}>{p.state === 'change' ? 'Ma proposition' : p.state === 'keep' ? 'On garde le même plan' : 'Pas encore d\'ajustement'}</Text>
            {p.state === 'change' ? (<>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {([['Actuel', p.current.kcal, false], ['Nouveau', p.next.kcal, true]] as const).map(([l, v, up]) => (
                  <View key={l} style={{ flex: 1, borderRadius: 15, borderWidth: 1, borderColor: up ? 'rgba(201,184,255,0.5)' : 'transparent', backgroundColor: up ? 'rgba(155,123,255,0.16)' : 'rgba(255,255,255,0.05)', paddingHorizontal: 13, paddingVertical: 11 }}>
                    <Text style={st.small}>{l}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[st.big, { color: up ? c.text : soft }]}>{nf(v)}</Text><Text style={st.small}>kcal par jour</Text>
                  </View>))}
              </View>
              <Text style={{ color: p.deltaKcal > 0 ? c.ok : c.amber, fontFamily: font.semi, fontSize: 14.5, textAlign: 'center', marginVertical: 12 }}>{p.deltaKcal > 0 ? '+' : ''}{p.deltaKcal} kcal par jour</Text>
              {macros.map(([l, k]) => <View key={k} style={[st.between, { marginBottom: 0, paddingVertical: 5 }]}><Text style={st.row}>{l}</Text><Text style={st.val}><Text style={{ color: soft, fontFamily: font.regular }}>{p.current[k]} g, puis </Text>{p.next[k]} g</Text></View>)}
              <View style={{ height: 10 }} />
            </>) : (<>
              <Text numberOfLines={1} adjustsFontSizeToFit style={st.big}>{nf(r.target.kcal)}<Text style={st.small}> kcal par jour</Text></Text>
              <View style={{ marginVertical: 8 }}>{macros.map(([l, k]) => <View key={k} style={[st.between, { marginBottom: 0, paddingVertical: 5 }]}><Text style={st.row}>{l}</Text><Text style={st.val}>{r.target[k]} g</Text></View>)}</View>
            </>)}
            <Text style={st.body}>{p.reason}</Text>
            {p.maintenance != null && <Text style={[st.small, { marginTop: 8 }]}>Dépense estimée d'après tes données : {nf(p.maintenance)} kcal par jour, hors séances.</Text>}
          </Card>
        </>}</Page>

        <Page w={W}>{show(5) && <>
          <View style={{ alignItems: 'center', height: OLOS + 16, paddingTop: 8 }}><StageOlos route="BilanHebdo" size={OLOS} /></View>
          <Card accent={c.accentSoft}>{comment == null ? <Dots /> : <Text style={[st.body, { color: c.text, fontSize: 15.5, lineHeight: 23 }]}>{comment}</Text>}</Card>
          {tip && <Card><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 12.5, marginBottom: 4 }}>{tip.good ? 'À garder la semaine prochaine' : 'Ta priorité de la semaine prochaine'}</Text><Text style={st.body}>{tip.text}</Text></Card>}
          {decided && p.state === 'change' && <Text style={[st.body, { textAlign: 'center', color: decided === 'accepted' ? c.ok : soft }]}>{decided === 'kept' ? 'Tes objectifs ne changent pas.' : test ? `Aperçu : ton objectif passerait à ${nf(p.next.kcal)} kcal par jour.` : `Nouvel objectif : ${nf(p.next.kcal)} kcal par jour.`}</Text>}
        </>}</Page>
      </ScrollView>

      {/* Toujours à la même place, sous les cartes : jamais par-dessus */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, flexDirection: 'row', gap: 10 }}>
        {page === 4 && pending ? <>
          <BigBtn ghost style={{ flex: 1 }} title="Garder l'actuel" onPress={() => finish(false)} />
          <BigBtn style={{ flex: 1 }} title="Valider" onPress={() => finish(true)} />
        </> : page === 5 ? (pending
          ? <BigBtn style={{ flex: 1 }} title="Revoir ma proposition" onPress={() => go(4)} />
          : <BigBtn style={{ flex: 1 }} icon="check" title="Terminer" onPress={close} />)
          : <BigBtn style={{ flex: 1 }} title={`Suite : ${NAMES[page + 1].charAt(0).toLowerCase()}${NAMES[page + 1].slice(1)}`} onPress={() => go(page + 1)} />}
      </View>
    </View>);
}
