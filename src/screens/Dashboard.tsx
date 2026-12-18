import { play } from '../orb/sounds';
import { AskOlos } from '../AskOlos';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { MICROS, sum, sumMicros, today } from '../lib/nutrition';
import { useDay } from '../lib/day';
import { coachTip } from '../services/coach';
import { Bar, Card, Chip, Label, T, c, font, s } from '../ui';
import { FluxRail, LiquidGauge, Reservoir, Stat, TestTube } from '../flux';
import { useStore, uid } from '../store';
import { streak, waterOn } from '../lib/progress';
import { hTap } from '../haptics';
import { Icon } from '../icons';

const MICRO_COLORS = [c.mint, c.cyan, c.indigo, c.amber, c.coral, c.orange, c.accentSoft];
const SLOT_COLORS = [c.p, c.g, c.l, c.mint, c.cyan, c.indigo];
const greeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir');
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

/**
 * Accueil « Flux » : l'énergie du jour en tête, puis la journée posée sur le canal d'Olos (un repas par étape),
 * puis macros en éprouvettes, eau en réservoir, conseil et micronutriments. Tout est rempli par le fluide d'Olos.
 */
export default function Dashboard({ navigation }: any) {
  const { target, eaten, burned, todays } = useDay();
  const { water, setWater, settings, supplements, suppLogs, setSuppLogs, meals, profile, slots } = useStore();
  const ml = waterOn(water), st = streak(meals, profile);
  const micros = sumMicros(todays.map((m) => m.micros));
  const now = new Date();
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.about?.name;
  const left = Math.max(0, target.kcal - eaten.kcal);
  const perSlot = { kcal: target.kcal / Math.max(1, slots.length), protein: target.protein / Math.max(1, slots.length) };
  const nextSlot = slots.find((x) => !todays.some((m) => m.meal === x.id));
  const pLeft = Math.max(0, target.protein - eaten.protein);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }}>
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

      {/* Énergie du jour : le réservoir principal */}
      <Card glow fkey="energy" hint={left > 0 ? `Encore ${n(left)} kcal à aller chercher aujourd'hui. Le sport t'en a offert ${burned}.` : 'Objectif calories atteint. Garde le cap sur les protéines.'}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Label color={c.accentSoft}>Énergie du jour</Label>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 44, letterSpacing: -1.5, lineHeight: 48 }}>{n(left)}</Text>
            <T mute size={13}>kcal restantes</T>
          </View>
          <View style={{ gap: 8, paddingTop: 2 }}>
            <Stat align="right" label="Mangé" value={n(eaten.kcal)} />
            <Stat align="right" label="Objectif" value={n(target.kcal)} color={c.accentSoft} />
          </View>
        </View>
        <View style={{ marginTop: 14 }}>
          <LiquidGauge value={eaten.kcal} target={target.kcal} color={c.accent} height={16} extra={burned} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <T mute size={12}>{Math.round((eaten.kcal / Math.max(1, target.kcal)) * 100)} % de l'objectif</T>
            {burned > 0 ? <Text style={{ color: c.orange, fontFamily: font.semi, fontSize: 12 }}>+{burned} kcal grâce au sport</Text> : <T mute size={12}>Aucune séance encore</T>}
          </View>
        </View>
      </Card>

      {/* La journée sur le canal d'Olos */}
      <View style={[s.row, { marginTop: 6, marginBottom: 2 }]}>
        <Label>Ta journée</Label>
        <T mute size={12}>{todays.length} aliment{todays.length > 1 ? 's' : ''}</T>
      </View>
      <FluxRail>
        {slots.map((slot, i) => {
          const items = todays.filter((m) => m.meal === slot.id);
          const t = sum(items);
          const col = SLOT_COLORS[i % SLOT_COLORS.length];
          const empty = !items.length;
          return (
            <Pressable key={slot.id} onPress={() => { hTap(); navigation.navigate(empty ? 'Photo' : 'Journal'); }}>
              <Card accent={col} pad={14} hint={empty && slot.id === nextSlot?.id ? `${slot.name} : vise environ ${Math.round(Math.min(pLeft, perSlot.protein * 1.2))} g de protéines pour rester dans le rythme.` : undefined}>
                <View style={s.row}>
                  <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16 }}>{slot.name}</Text>
                  {empty ? <Icon name="plus" size={18} color={c.accentSoft} /> : <Text style={{ color: col, fontFamily: font.semi, fontSize: 13 }}>{n(t.kcal)} kcal</Text>}
                </View>
                <T mute size={12.5}>{empty
                  ? (slot.id === nextSlot?.id ? `À venir · vise ~${Math.round(perSlot.kcal)} kcal, ${Math.round(Math.min(pLeft, perSlot.protein * 1.2))} g de P` : 'À venir')
                  : `${items.slice(0, 2).map((m) => m.name).join(', ')}${items.length > 2 ? ` +${items.length - 2}` : ''} · P ${Math.round(t.protein)} g`}</T>
                <View style={{ marginTop: 8 }}><LiquidGauge value={t.kcal} target={perSlot.kcal} color={col} height={6} /></View>
              </Card>
            </Pressable>);
        })}
      </FluxRail>

      {/* Macros en éprouvettes */}
      <Card hint={`Protéines : ${Math.round(eaten.protein)} sur ${target.protein} g. C'est la priorité pour la prise de masse.`}>
        <Label>Macros</Label>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          <TestTube label="P" value={eaten.protein} target={target.protein} color={c.p} />
          <TestTube label="G" value={eaten.carbs} target={target.carbs} color={c.g} />
          <TestTube label="L" value={eaten.fat} target={target.fat} color={c.l} />
        </View>
      </Card>

      {/* Eau : réservoir + ajout rapide dans la même bulle */}
      <Card accent={c.cyan} hint={ml < settings.waterGoalMl ? `Ton réservoir d'eau est à ${(ml / 1000).toFixed(1).replace('.', ',')} L. Encore ${((settings.waterGoalMl - ml) / 1000).toFixed(1).replace('.', ',')} L avant ce soir.` : 'Hydratation au top aujourd\'hui.'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Reservoir value={ml} target={settings.waterGoalMl} size={64} />
          <View style={{ flex: 1 }}>
            <Label color={c.cyan}>Eau</Label>
            <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 22, letterSpacing: -0.4 }}>{(ml / 1000).toFixed(1).replace('.', ',')} L</Text>
            <T mute size={11}>sur {(settings.waterGoalMl / 1000).toFixed(1).replace('.', ',')} L</T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
          {[{ l: 'Verre', ml: 200 }, { l: 'Grand verre', ml: 300 }, { l: 'Bouteille 50 cl', ml: 500 }, { l: 'Grande bouteille 1,5 L', ml: 1500 }].map((v) => <Chip key={v.l} color={c.cyan} label={`+ ${v.l}`} onPress={() => { play('water'); setWater((p) => [...p, { id: uid(), date: today(), ml: v.ml }]); }} />)}
          {ml > 0 && <Chip label="Annuler" onPress={() => setWater((p) => { const i = [...p].reverse().findIndex((x) => x.date === today()); return i < 0 ? p : p.filter((_, j) => j !== p.length - 1 - i); })} />}
        </View>
      </Card>

      <Card accent={c.cyan} pad={12}>
        {supplements.map((x) => { const taken = suppLogs.some((l) => l.supplementId === x.id && l.date === today()); return (
          <View key={x.id} style={s.row}><T>{x.name}</T><Chip color={c.mint} label={taken ? 'Pris' : 'Marquer pris'} on={taken} onPress={() => { hTap(); setSuppLogs((p) => taken ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }]); }} /></View>); })}
      </Card>

      <Card accent={c.indigo} fkey="tip">
        <Label color={c.indigo}>Olos te conseille</Label>
        <T>{coachTip(eaten, target)}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          <AskOlos onPress={() => navigation.navigate('Olos')} />
          <Chip label="Menu du restaurant" onPress={() => navigation.navigate('Menu')} />
        </View>
      </Card>

      <Card>
        <Label>Micronutriments</Label>
        {(Object.keys(MICROS) as (keyof typeof MICROS)[]).map((k, i) => (
          <Bar key={k} label={`${MICROS[k].label} (${MICROS[k].unit})`} value={micros[k] ?? 0} target={MICROS[k].target} color={MICRO_COLORS[i % MICRO_COLORS.length]} />))}
      </Card>
    </ScrollView>
  );
}
