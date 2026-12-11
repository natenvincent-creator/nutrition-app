import React from 'react';
import { ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { MICROS, dailyTargets, sum, sumMicros, today } from '../lib/nutrition';
import { coachTip } from '../services/coach';
import { Ring } from '../Ring';
import { Bar, Card, H, T, c, s } from '../ui';

export default function Dashboard() {
  const { profile, meals, workouts, sessions } = useStore();
  const d = today();
  const burned = workouts.filter((w) => w.date === d).reduce((a, w) => a + w.kcal, 0) + sessions.filter((x) => x.date === d).reduce((a, x) => a + x.kcal, 0);
  const target = dailyTargets(profile, burned);
  const todays = meals.filter((m) => m.date === d);
  const eaten = sum(todays);
  const micros = sumMicros(todays.map((m) => m.micros));
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 32 }}>
      <Card>
        <View style={{ alignItems: 'center' }}>
          <Ring size={200} stroke={16} color={c.accent} value={eaten.kcal} target={target.kcal}
            label={`${Math.round(target.kcal - eaten.kcal)} kcal`} sub="restantes" />
          <T mute>Objectif {target.kcal} · mangé {Math.round(eaten.kcal)} · sport +{burned}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 }}>
          <Ring size={80} stroke={8} color={c.p} value={eaten.protein} target={target.protein} label={`${Math.round(eaten.protein)}g`} sub="Prot." />
          <Ring size={80} stroke={8} color={c.g} value={eaten.carbs} target={target.carbs} label={`${Math.round(eaten.carbs)}g`} sub="Gluc." />
          <Ring size={80} stroke={8} color={c.l} value={eaten.fat} target={target.fat} label={`${Math.round(eaten.fat)}g`} sub="Lip." />
        </View>
      </Card>
      <Card><H>Coach</H><T>{coachTip(eaten, target)}</T></Card>
      <Card>
        <H>Micronutriments</H>
        {(Object.keys(MICROS) as (keyof typeof MICROS)[]).map((k) => (
          <Bar key={k} label={`${MICROS[k].label} (${MICROS[k].unit})`} value={micros[k] ?? 0} target={MICROS[k].target} color={c.accent} />))}
      </Card>
    </ScrollView>
  );
}
