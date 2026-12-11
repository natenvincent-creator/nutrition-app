import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { MICROS } from '../lib/nutrition';
import { sumMicros } from '../lib/nutrition';
import { useDay } from '../lib/day';
import { coachTip } from '../services/coach';
import { Ring } from '../Ring';
import { Bar, Card, Chip, Label, T, Tile, c, font, s } from '../ui';
import { useStore, uid } from '../store';
import { streak, waterOn } from '../lib/progress';
import { today } from '../lib/nutrition';
import { hTap } from '../haptics';
import { Icon } from '../icons';

const MICRO_COLORS = [c.mint, c.cyan, c.indigo, c.amber, c.coral, c.orange, c.accentSoft];
const greeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir');

export default function Dashboard() {
  const { target, eaten, burned, todays, progress } = useDay();
  const { water, setWater, settings, supplements, suppLogs, setSuppLogs, meals, profile } = useStore();
  const ml = waterOn(water), st = streak(meals, profile);
  const micros = sumMicros(todays.map((m) => m.micros));
  const inten = Math.max(0.25, Math.min(1, progress));
  const now = new Date();
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.about?.name;
  const left = (v: number, t: number) => `reste ${Math.max(0, Math.round(t - v))} g`;
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <Label>{date}</Label>
          <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 26, letterSpacing: -0.6 }}>{greeting(now.getHours())}{name ? `, ${name}` : ''}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(251,191,36,0.12)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.35)' }}>
          <Icon name="flame" size={15} color={c.amber} />
          <Text style={{ color: c.amber, fontFamily: font.semi, fontSize: 13 }}>{st} j</Text>
        </View>
      </View>

      <Card glow>
        <Label color={c.accentSoft}>Énergie du jour</Label>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <Ring size={210} stroke={16} color={c.accent} intensity={inten} value={eaten.kcal} target={target.kcal}
            label={`${Math.round(Math.max(0, target.kcal - eaten.kcal))}`} sub="kcal restantes" />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
          {[['Mangé', `${Math.round(eaten.kcal)}`, c.text], ['Objectif', `${target.kcal}`, c.accentSoft], ['Sport', `+${burned}`, c.orange]].map(([l, v, col]) => (
            <View key={l} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ color: col, fontFamily: font.bold, fontSize: 17 }}>{v}</Text>
              <T mute size={12}>{l}</T>
            </View>))}
        </View>
      </Card>

      <Card>
        <Label>Macronutriments</Label>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 6 }}>
          {[['Protéines', eaten.protein, target.protein, c.p], ['Glucides', eaten.carbs, target.carbs, c.g], ['Lipides', eaten.fat, target.fat, c.l]].map(([l, v, t, col]) => (
            <View key={l as string} style={{ alignItems: 'center' }}>
              <Ring size={88} stroke={8} color={col as string} intensity={inten} value={v as number} target={t as number} label={`${Math.round(v as number)} g`} />
              <T bold size={13}>{l}</T>
              <T mute size={11}>{left(v as number, t as number)}</T>
            </View>))}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Tile label="Eau" value={`${(ml / 1000).toFixed(1).replace('.', ',')} L`} color={c.cyan} icon={<Icon name="drop" size={14} color={c.cyan} />} />
        <Tile label="Brûlé" value={`${burned} kcal`} color={c.orange} icon={<Icon name="bolt" size={14} color={c.orange} />} />
        <Tile label="Repas" value={`${todays.length}`} color={c.mint} icon={<Icon name="check" size={14} color={c.mint} />} />
      </View>

      <Card accent={c.cyan}>
        <View style={s.row}><Label color={c.cyan}>Hydratation</Label><T mute size={12}>{ml} / {settings.waterGoalMl} ml</T></View>
        <Bar label="Eau" value={ml} target={settings.waterGoalMl} color={c.cyan} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
          {[150, 250, 500].map((v) => <Chip key={v} color={c.cyan} label={`+${v} ml`} onPress={() => setWater((p) => [...p, { id: uid(), date: today(), ml: v }])} />)}
          {ml > 0 && <Chip label="Annuler" onPress={() => setWater((p) => { const i = [...p].reverse().findIndex((x) => x.date === today()); return i < 0 ? p : p.filter((_, j) => j !== p.length - 1 - i); })} />}
        </View>
        {supplements.map((x) => { const taken = suppLogs.some((l) => l.supplementId === x.id && l.date === today()); return (
          <View key={x.id} style={s.row}><T>{x.name}</T><Chip color={c.mint} label={taken ? 'Pris' : 'Marquer pris'} on={taken} onPress={() => { hTap(); setSuppLogs((p) => taken ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }]); }} /></View>); })}
      </Card>

      <Card accent={c.indigo}>
        <Label color={c.indigo}>Olos te conseille</Label>
        <T>{coachTip(eaten, target)}</T>
      </Card>

      <Card>
        <Label>Micronutriments</Label>
        {(Object.keys(MICROS) as (keyof typeof MICROS)[]).map((k, i) => (
          <Bar key={k} label={`${MICROS[k].label} (${MICROS[k].unit})`} value={micros[k] ?? 0} target={MICROS[k].target} color={MICRO_COLORS[i % MICRO_COLORS.length]} />))}
      </Card>
    </ScrollView>
  );
}
