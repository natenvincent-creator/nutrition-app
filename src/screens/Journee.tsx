import { PAGE_END } from '../lib/pageEnd';
import { kindOf } from '../lib/goal';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AskOlos } from '../AskOlos';
import { play } from '../orb/sounds';
import { KScroll as ScrollView } from '../keyboard';
import { today, slotForHour } from '../lib/nutrition';
import { coachTip } from '../services/coach';
import { Card, Chip, Label, T, c, font, s } from '../ui';
import { Reservoir } from '../flux';
import { uid } from '../store';
import { hTap } from '../haptics';
import { FormeDuJour, PlanDuJour, WeekStrip } from '../PlanDuJour';
import { PlanStep } from '../lib/plan';
import { startLive, useLive } from '../sport/live';
import { BilanNutritionnel, MacroTabs, MicroGroups, DayCtx } from '../NutrientCards';
import { NutrientKey } from '../lib/nutrientInfo';
import { LeSavaisTu, RestantEnAliments, SauveMaJournee, SauveMaJourneeButton } from '../Gadgets';
import { discoveries } from '../lib/discoveries';
import { Cand } from '../lib/gadgets';
import { HydrationDetails, PaceLine } from '../HydrationDetails';
import { paceMl } from '../lib/hydration';
import { useHome } from '../home/useHome';
import { PlantCard } from './Plante';

const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

/** Tout le détail du jour (plan, semaine, gadgets, macros, eau, micronutriments) : sur l'accueil complet, ou sur « Toute ma journée ». */
export type DayPart = 'jour' | 'nutrition' | 'forme' | 'conseils';
/** `part` : n'affiche qu'un groupe (accueil complet) ; sans `part`, tout le détail à la suite. */
export function DayDetails({ navigation, h, macro, part }: { navigation: any; h: ReturnType<typeof useHome>; macro?: NutrientKey; part?: DayPart }) {
  const { target, eaten, todays, slots, meals, sessions, checkins, water, setWater, settings, supplements, suppLogs, setSuppLogs, profile, addMeal, now, rec, plan, week: wk, cands, slotNow, drunk, food, ml, series: st, left, pLeft } = h;
  const [openN, setOpenN] = useState<NutrientKey | null>(null);
  const [macroN, setMacroN] = useState<NutrientKey | null>(macro ?? null);
  const [rescue, setRescue] = useState(false);
  const ctx: DayCtx = useMemo(() => ({ todays, slots, macroTarget: target, pace: target.kcal ? eaten.kcal / target.kcal : 0 }), [todays, slots, target, eaten.kcal]);
  const facts = useMemo(() => discoveries(meals, sessions, checkins), [meals.length, sessions.length, checkins.length]);
  const addCands = (items: Cand[]) => items.forEach((x) => addMeal({ ...x.entry, date: today(), meal: slotNow }));
  const live = useLive();
  const onStep = (st: PlanStep) => {
    hTap();
    if (st.kind === 'session') { if (plan.program && !st.done) { if (!live) startLive(plan.program.name, plan.program.exercises, sessions, plan.program.id); navigation.navigate('SportLive'); } return; }
    if (st.kind === 'meal') { navigation.navigate(st.done ? 'Journal' : 'Ajouter', st.done ? undefined : { meal: st.slotId }); return; }
    navigation.navigate('Ajouter', { meal: slotForHour(slots, st.kind === 'pre' ? 16 : 20) });
  };
  const macros = (<>
      <MacroTabs ctx={ctx} open={macroN} setOpen={setMacroN} onAdd={() => navigation.navigate('Ajouter')} />
      <BilanNutritionnel ctx={ctx} onOpen={setOpenN} />
  </>);
  const on = (p: DayPart) => !part || part === p;
  return (
    <View>
      {macro ? macros : null}
      {on('jour') && <>
      <PlanDuJour plan={plan} onStep={onStep} onAdapt={() => navigation.navigate('Olos')} adapted={settings.dayEdits?.date === today()} />
      <WeekStrip days={wk} streak={st} />
      <PlantCard onPress={() => navigation.navigate('Plante')} />
      {left >= 80 && eaten.kcal > 0 && left < target.kcal * 0.9 ? <RestantEnAliments left={{ kcal: left, protein: pLeft }} cands={cands} onAdd={addCands} /> : null}
      {now.getHours() >= 18 && pLeft >= 20 && left >= 60 ? <SauveMaJourneeButton pLeft={pLeft} onPress={() => setRescue(true)} /> : null}
      <SauveMaJournee open={rescue} onClose={() => setRescue(false)} left={{ kcal: left, protein: pLeft }} pTarget={target.protein} pEaten={eaten.protein} cands={cands} onAdd={addCands} />
      </>}
      {on('nutrition') && !macro ? macros : null}
      {on('conseils') && <LeSavaisTu items={facts} />}
      {on('forme') && <>
      <FormeDuJour rec={rec} onPress={() => navigation.navigate('SportRecup')} />

      <View style={{ height: 14 }} />
      {/* Eau : réservoir + ajout rapide dans la même bulle */}
      <Card accent={c.cyan} hint={ml < settings.waterGoalMl ? `Ton réservoir d'eau est à ${(ml / 1000).toFixed(1).replace('.', ',')} L. Encore ${((settings.waterGoalMl - ml) / 1000).toFixed(1).replace('.', ',')} L avant ce soir.` : 'Hydratation au top aujourd\'hui.'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Reservoir value={ml} target={settings.waterGoalMl} size={64} />
          <View style={{ flex: 1 }}>
            <Label>Eau</Label>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 30 }}>{(ml / 1000).toFixed(1).replace('.', ',')} L</Text>
            <T mute size={11}>sur {(settings.waterGoalMl / 1000).toFixed(1).replace('.', ',')} L</T>
            <T mute size={11}>dont {n(drunk)} ml bu, {n(food)} ml dans tes aliments</T>
          </View>
        </View>
        <PaceLine ml={ml} goal={settings.waterGoalMl} pace={paceMl(settings.waterGoalMl, now.getHours() + now.getMinutes() / 60)} hour={now.getHours()} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
          {[{ l: 'Verre', ml: 200 }, { l: 'Grand verre', ml: 300 }, { l: 'Bouteille 50 cl', ml: 500 }, { l: 'Grande bouteille 1,5 L', ml: 1500 }].map((v) => <Chip key={v.l} color={c.cyan} label={`+ ${v.l}`} onPress={() => { play('water'); setWater((p) => [...p, { id: uid(), date: today(), ml: v.ml }]); }} />)}
          {drunk > 0 && <Chip label="Annuler" onPress={() => setWater((p) => { const i = [...p].reverse().findIndex((x) => x.date === today()); return i < 0 ? p : p.filter((_, j) => j !== p.length - 1 - i); })} />}
        </View>
        <HydrationDetails logs={water.filter((w) => w.date === today())} drunk={drunk} food={food} goal={settings.waterGoalMl} weightKg={profile.weightKg} sessionAt={plan.steps.find((x) => x.kind === 'session' && !x.done)?.time} hour={now.getHours()} />
      </Card>

      {supplements.length > 0 && <Card accent={c.cyan} pad={12}>
        {supplements.map((x) => { const taken = suppLogs.some((l) => l.supplementId === x.id && l.date === today()); return (
          <View key={x.id} style={s.row}><T>{x.name}</T><Chip color={c.mint} label={taken ? 'Pris' : 'Marquer pris'} on={taken} onPress={() => { hTap(); setSuppLogs((p) => taken ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }]); }} /></View>); })}
      </Card>}
      </>}

      {on('conseils') && <Card accent={c.indigo} fkey="tip">
        <Label>Le conseil d'Olos</Label>
        <T>{coachTip(eaten, target, kindOf(profile))}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          <AskOlos onPress={() => navigation.navigate('Olos')} />
          <Chip label="Menu du restaurant" onPress={() => navigation.navigate('Menu')} />
          <Chip label="Protéines pas chères" onPress={() => navigation.navigate('ProteinPrices')} />
        </View>
      </Card>}

      {on('nutrition') && <MicroGroups ctx={ctx} open={openN} setOpen={setOpenN} onAdd={() => navigation.navigate('Ajouter')} />}
    </View>);
}

/** « Toute ma journée » : la page de détail de l'accueil simplifié (et des macronutriments touchés). */
export default function Journee({ navigation, route }: any) {
  const h = useHome();
  return <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }}><DayDetails navigation={navigation} h={h} macro={route.params?.macro} /></ScrollView>;
}
