import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, PressScale, c, font } from './ui';
import { Icon } from './icons';
import { DayPlan, PlanStep } from './lib/plan';
import { RecoveryReport, pctColor } from './lib/recovery';
import { ScoreRing, scoreColor } from './sport/recoveryKit';
import { alert } from './kit';
import { hTap } from './haptics';

const TONE: Record<PlanStep['kind'], string> = { meal: c.accentSoft, pre: c.amber, session: c.accentSoft, post: c.amber };

/** Forme du jour : le score de récupération, en une phrase. */
export function FormeDuJour({ rec, onPress }: { rec: RecoveryReport; onPress: () => void }) {
  const col = scoreColor(rec.score);
  return (
    <PressScale onPress={onPress}>
      <Card pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ScoreRing value={rec.hasData ? rec.score / 100 : 0} size={64} stroke={6} color={col}><Text style={{ color: c.text, fontFamily: font.num, fontSize: 20 }}>{rec.hasData ? rec.score : '–'}</Text></ScoreRing>
          <View style={{ flex: 1 }}>
            <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>Forme du jour</Text>
            <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5, marginTop: 2 }}>{rec.headline}</Text>
            <Text numberOfLines={2} style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 1 }}>{rec.sub}</Text>
          </View>
          <Icon name="chevron" size={16} color={c.mute} />
        </View>
      </Card>
    </PressScale>);
}

/** Plan du jour : la journée du matin au soir, avec le pourquoi à un appui. */
export function PlanDuJour({ plan, onStep, onAdapt, adapted }: { plan: DayPlan; onStep: (s: PlanStep) => void; onAdapt?: () => void; adapted?: boolean }) {
  const nextKey = useMemo(() => plan.steps.find((s) => !s.done)?.key, [plan]);
  return (
    <Card pad={14}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Plan du jour</Text>
        <Text style={{ color: plan.trainingDay ? c.accentSoft : c.mute, fontFamily: font.semi, fontSize: 11.5 }}>{plan.trainingDay ? `Jour d'entraînement : ${plan.program?.name}` : plan.sessionDone ? 'Séance faite' : plan.program ? 'Jour de repos' : 'Pas de programme'}</Text>
      </View>
      {plan.steps.map((s, i) => {
        const col = s.done ? c.mint : TONE[s.kind], isNext = s.key === nextKey;
        return (
          <PressScale key={s.key} scale={0.985} onPress={() => onStep(s)}>
            <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderTopColor: 'rgba(255,255,255,0.08)', marginTop: i ? 0 : 6 }}>
              <View style={{ width: 46, alignItems: 'center' }}>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}>{s.time}</Text>
                <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 6, borderWidth: 2, borderColor: s.done ? c.mint : isNext ? c.accentSoft : 'rgba(255,255,255,0.3)', backgroundColor: s.done ? c.mint : 'transparent', shadowColor: c.accentSoft, shadowOpacity: isNext ? 0.9 : 0, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: s.done ? c.mute : c.text, fontFamily: font.semi, fontSize: 15 }}>{s.title}</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 17, marginTop: 1 }}>{s.sub}</Text>
              </View>
              {s.right ? <Text style={{ color: col, fontFamily: font.semi, fontSize: 13, alignSelf: 'center' }}>{s.right}</Text> : null}
            </View>
          </PressScale>);
      })}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
      <Pressable hitSlop={8} onPress={() => { hTap(); alert('Pourquoi ce plan ?', plan.why); }} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' }}>
        <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>Pourquoi ?</Text>
      </Pressable>
        {onAdapt ? <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { hTap(); onAdapt(); }} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' }}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>{adapted ? 'Adapté avec Olos' : 'Adapter avec Olos'}</Text>
        </Pressable> : null}
      </View>
    </Card>);
}

/** Ma semaine : repas notés et séances, jour par jour. */
export function WeekStrip({ days, streak }: { days: { letter: string; noted: boolean; trained: boolean; today: boolean; future: boolean }[]; streak: number }) {
  return (
    <Card pad={14}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Ma semaine</Text>
        {streak > 0 ? <Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 13 }}>Série de {streak} jour{streak > 1 ? 's' : ''}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        {days.map((d, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 5 }} accessibilityLabel={`${d.letter} : ${d.noted ? 'repas notés' : 'rien noté'}${d.trained ? ', séance faite' : ''}`}>
            <Text style={{ color: d.today ? c.accentSoft : c.mute, fontFamily: font.regular, fontSize: 11.5 }}>{d.letter}</Text>
            <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: d.noted ? c.mint : d.today ? c.accentSoft : 'rgba(255,255,255,0.18)', backgroundColor: d.noted ? 'rgba(143,217,182,0.16)' : 'transparent', alignItems: 'center', justifyContent: 'center', opacity: d.future ? 0.4 : 1 }}>
              {d.noted ? <Icon name="check" size={14} color={c.mint} /> : null}
            </View>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: d.trained ? c.amber : 'transparent' }} />
          </View>))}
      </View>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 4 }}>Cercle : repas notés. Point ambre : séance faite.</Text>
    </Card>);
}
