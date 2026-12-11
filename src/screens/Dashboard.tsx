import React from 'react';
import { ScrollView, View } from 'react-native';
import { MICROS } from '../lib/nutrition';
import { sumMicros } from '../lib/nutrition';
import { useDay } from '../lib/day';
import { coachTip } from '../services/coach';
import { Ring } from '../Ring';
import { Bar, Card, Chip, H, T, c, s } from '../ui';
import { useStore, uid } from '../store';
import { streak, waterOn } from '../lib/progress';
import { today } from '../lib/nutrition';
import { hTap } from '../haptics';
import { Icon } from '../icons';

export default function Dashboard() {
  const { target, eaten, burned, todays, progress } = useDay();
  const { water, setWater, settings, supplements, suppLogs, setSuppLogs, meals, profile } = useStore();
  const ml = waterOn(water), st = streak(meals, profile);
  const micros = sumMicros(todays.map((m) => m.micros));
  const inten = Math.max(0.25, Math.min(1, progress));
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 120 }}>
      <Card glow>
        <View style={{ alignItems: 'center' }}>
          <Ring size={210} stroke={16} color={c.accent} intensity={inten} value={eaten.kcal} target={target.kcal}
            label={`${Math.round(Math.max(0, target.kcal - eaten.kcal))}`} sub="kcal restantes" />
          <View style={{ height: 8 }} />
          <T mute>Objectif {target.kcal} · mangé {Math.round(eaten.kcal)} · sport +{burned}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 18 }}>
          <Ring size={84} stroke={8} color={c.p} intensity={inten} value={eaten.protein} target={target.protein} label={`${Math.round(eaten.protein)} g`} sub="Prot." />
          <Ring size={84} stroke={8} color={c.g} intensity={inten} value={eaten.carbs} target={target.carbs} label={`${Math.round(eaten.carbs)} g`} sub="Gluc." />
          <Ring size={84} stroke={8} color={c.l} intensity={inten} value={eaten.fat} target={target.fat} label={`${Math.round(eaten.fat)} g`} sub="Lip." />
        </View>
      </Card>
      <Card>
        <View style={s.row}><H>Hydratation</H><T mute>{ml} / {settings.waterGoalMl} ml · série {st} j</T></View>
        <Bar label="Eau" value={ml} target={settings.waterGoalMl} color={c.p} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
          <Icon name="drop" color={c.p} glow />
          {[150, 250, 500].map((v) => <Chip key={v} label={`+${v} ml`} onPress={() => setWater((p) => [...p, { id: uid(), date: today(), ml: v }])} />)}
          {ml > 0 && <Chip label="Annuler" onPress={() => setWater((p) => { const i = [...p].reverse().findIndex((x) => x.date === today()); return i < 0 ? p : p.filter((_, j) => j !== p.length - 1 - i); })} />}
        </View>
        {supplements.map((x) => { const taken = suppLogs.some((l) => l.supplementId === x.id && l.date === today()); return (
          <View key={x.id} style={s.row}><T>{x.name}</T><Chip label={taken ? 'Pris' : 'Marquer pris'} on={taken} onPress={() => { hTap(); setSuppLogs((p) => taken ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }]); }} /></View>); })}
      </Card>
      <Card><H>Conseil du jour</H><T>{coachTip(eaten, target)}</T></Card>
      <Card>
        <H>Micronutriments</H>
        {(Object.keys(MICROS) as (keyof typeof MICROS)[]).map((k) => (
          <Bar key={k} label={`${MICROS[k].label} (${MICROS[k].unit})`} value={micros[k] ?? 0} target={MICROS[k].target} color={c.accentSoft} />))}
      </Card>
    </ScrollView>
  );
}
