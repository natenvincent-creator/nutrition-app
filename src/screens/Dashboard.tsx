import { play } from '../orb/sounds';
import { AskOlos } from '../AskOlos';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { sum, today } from '../lib/nutrition';
import { useDay } from '../lib/day';
import { coachTip } from '../services/coach';
import { Bar, Card, Chip, Label, PressScale, T, c, font, s } from '../ui';
import { SerreHome, SpecimenTag, VialRack } from '../serreHome';
import { FluxRail, LiquidGauge, Reservoir } from '../flux';
import { useStore, uid } from '../store';
import { foodWaterOn, streak, waterOn } from '../lib/progress';
import { hTap } from '../haptics';
import { reviewDue } from '../lib/weeklyReview';
import { Icon } from '../icons';
import { PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';
import { FormeDuJour, PlanDuJour, WeekStrip } from '../PlanDuJour';
import { dayPlan, PlanStep } from '../lib/plan';
import { useRecovery } from '../sport/recoveryKit';
import { startLive, useLive } from '../sport/live';
import { weekStart } from '../lib/training';
import { slotForHour } from '../lib/nutrition';
import { BilanNutritionnel, MacroTabs, MicroGroups, DayCtx } from '../NutrientCards';
import { NutrientKey } from '../lib/nutrientInfo';
import { LeSavaisTu, RestantEnAliments, SauveMaJournee, SauveMaJourneeButton } from '../Gadgets';
import { discoveries } from '../lib/discoveries';
import { monthLabel, retroMonth } from '../lib/retro';
import { candidates, Cand } from '../lib/gadgets';
import { HydrationDetails, PaceLine } from '../HydrationDetails';
import { paceMl } from '../lib/hydration';

const MICRO_COLORS = [c.mint, c.cyan, c.indigo, c.amber, c.coral, c.orange, c.accentSoft];
const SLOT_COLORS = [c.accentSoft, c.amber, c.mint, c.cyan, c.indigo, c.coral];
const greeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir');
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');

/**
 * Accueil « Flux » : l'énergie du jour en tête, puis la journée posée sur le canal d'Olos (un repas par étape),
 * puis macros en éprouvettes, eau en réservoir, conseil et micronutriments. Tout est rempli par le fluide d'Olos.
 */
export default function Dashboard({ navigation }: any) {
  const { target, eaten, burned, planned, todays } = useDay();
  const { ready, water, setWater, settings, setSettings, supplements, suppLogs, setSuppLogs, meals, profile, slots, weighIns, programs, sessions, addMeal } = useStore();
  const drunk = waterOn(water), food = foodWaterOn(meals), ml = drunk + food, st = streak(meals, profile);
  const [openN, setOpenN] = React.useState<NutrientKey | null>(null);
  const [macroN, setMacroN] = React.useState<NutrientKey | null>(null);
  const ctx: DayCtx = useMemo(() => ({ todays, slots, macroTarget: target, pace: target.kcal ? eaten.kcal / target.kcal : 0 }), [todays, slots, target, eaten.kcal]);
  const now = new Date();
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.about?.name;
  const left = Math.max(0, target.kcal - eaten.kcal);
  const perSlot = { kcal: target.kcal / Math.max(1, slots.length), protein: target.protein / Math.max(1, slots.length) };
  const nextSlot = slots.find((x) => !todays.some((m) => m.meal === x.id));
  const pLeft = Math.max(0, target.protein - eaten.protein);
  const reviewEnd = ready ? reviewDue(settings, meals) : null;
  const rec = useRecovery();
  const { checkins } = useStore();
  const facts = useMemo(() => discoveries(meals, sessions, checkins), [meals.length, sessions.length, checkins.length]);
  const rm = useMemo(() => (Number(today().slice(8, 10)) <= 7 ? retroMonth(today(), { meals, sessions, weighIns, profile }) : null), [meals.length, sessions.length, weighIns.length]);
  const [rescue, setRescue] = React.useState(false);
  const gSlot = slotForHour(slots, now.getHours());
  const cands = useMemo(() => candidates(meals, gSlot), [meals.length, gSlot]);
  const addCands = (items: Cand[]) => items.forEach((x) => addMeal({ ...x.entry, date: today(), meal: gSlot }));
  const live = useLive();
  const wk = useMemo(() => {
    const st = weekStart(), td = today(), fmt = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    return Array.from({ length: 7 }, (_, i) => { const d = fmt(st + i * 864e5 + 36e5 * 12); return { letter: 'LMMJVSD'[i], noted: meals.some((m) => m.date === d), trained: sessions.some((x) => x.date === d), today: d === td, future: d > td }; });
  }, [meals, sessions]);
  const plan = useMemo(() => dayPlan({ slots, todays, target, eaten, programs, sessions, rec, profile, weekCount: wk.filter((d) => d.trained).length }), [slots, todays, target, eaten, programs, sessions, rec, profile, wk]);
  const onStep = (st: PlanStep) => {
    hTap();
    if (st.kind === 'session') { if (plan.program && !st.done) { if (!live) startLive(plan.program.name, plan.program.exercises, sessions, plan.program.id); navigation.navigate('SportLive'); } return; }
    if (st.kind === 'meal') { navigation.navigate(st.done ? 'Journal' : 'Ajouter', st.done ? undefined : { meal: st.slotId }); return; }
    navigation.navigate('Ajouter', { meal: slotForHour(slots, st.kind === 'pre' ? 16 : 20) });
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }}>
      <PageHeader sub={date.charAt(0).toUpperCase() + date.slice(1)} title={`${greeting(now.getHours())}${name ? `, ${name}` : ''}`} right={<View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {st > 0 && <View accessibilityLabel={`Série de ${st} jours`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 999, backgroundColor: 'rgba(233,184,114,0.10)', borderWidth: 1, borderColor: 'rgba(233,184,114,0.28)' }}>
          <Icon name="flame" size={14} color={c.amber} />
          <Text style={{ color: '#F3D7AE', fontFamily: font.num, fontSize: 15 }}>{st} j</Text>
        </View>}
        <AccountButton />
      </View>} />

      {reviewEnd ? (
        <PressScale onPress={() => navigation.navigate('BilanHebdo')}>
          <Card glow pad={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="sparkle" size={22} color={c.accentSoft} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Ton bilan de la semaine est prêt</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Score, tendance de poids et nouveaux objectifs proposés par Olos.</Text>
              </View>
              <Icon name="chevron" size={18} color={c.mute} />
            </View>
          </Card>
        </PressScale>) : null}

      {rm ? (
        <PressScale onPress={() => navigation.navigate('RetroMois', { month: rm })}>
          <Card glow pad={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="sparkle" size={22} color={c.accentSoft} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>Ta rétro de {monthLabel(rm)} est prête</Text>
                <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Calories, séances, records et poids du mois en quelques écrans.</Text>
              </View>
              <Icon name="chevron" size={18} color={c.mute} />
            </View>
          </Card>
        </PressScale>) : null}

      {/* La serre : l'éclat dans sa cloche, la sève d'Olos monte au niveau des calories consommées */}
      <SerreHome left={left} eaten={eaten.kcal} target={target.kcal} burned={burned} planned={planned} />

      {left >= 80 && eaten.kcal > 0 && left < target.kcal * 0.9 ? <RestantEnAliments left={{ kcal: left, protein: pLeft }} cands={cands} onAdd={addCands} /> : null}
      {now.getHours() >= 18 && pLeft >= 20 && left >= 60 ? <SauveMaJourneeButton pLeft={pLeft} onPress={() => setRescue(true)} /> : null}
      <SauveMaJournee open={rescue} onClose={() => setRescue(false)} left={{ kcal: left, protein: pLeft }} pTarget={target.protein} pEaten={eaten.protein} cands={cands} onAdd={addCands} />

      {/* Les fioles : macronutriments et eau (toucher la fiole d'eau = un verre) */}
      <VialRack items={[
        { label: 'Protéines', value: eaten.protein, target: target.protein, unit: 'g', color: '#B9A3FF' },
        { label: 'Glucides', value: eaten.carbs, target: target.carbs, unit: 'g', color: '#E9B872' },
        { label: 'Lipides', value: eaten.fat, target: target.fat, unit: 'g', color: '#8FD9B6' },
        { label: 'Eau', value: ml / 1000, target: settings.waterGoalMl / 1000, unit: 'L', color: '#BCD9F5', fmt: (v) => v.toFixed(1).replace('.', ','), onPress: () => { play('water'); setWater((p) => [...p, { id: uid(), date: today(), ml: 250 }]); } },
      ]} />
      <MacroTabs ctx={ctx} open={macroN} setOpen={setMacroN} onAdd={() => navigation.navigate('Ajouter')} />
      <BilanNutritionnel ctx={ctx} onOpen={setOpenN} />

      {/* Premiers pas : guide un nouvel utilisateur jusqu'à ce que l'app ait de quoi le suivre */}
      {!settings.firstStepsHidden && (() => {
        const steps = [
          { t: 'Noter ton premier repas', sub: 'En photo, à la voix ou en cherchant un aliment', done: meals.length > 0, go: () => navigation.navigate('Photo') },
          { t: 'Te peser', sub: 'Le point de départ de ta courbe', done: weighIns.length > 0, go: () => navigation.navigate('Progrès') },
          { t: 'Enregistrer ta séance type', sub: 'Pour la lancer ensuite en un geste', done: programs.length > 0 || sessions.length > 0, go: () => navigation.navigate('SportEditeur') },
        ];
        const n = steps.filter((x) => x.done).length;
        if (n === steps.length) return null;
        return (
          <Card accent={c.accentSoft} pad={14}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: c.text, fontFamily: font.display, fontSize: 18 }}>Premiers pas</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{n} / {steps.length}</Text>
            </View>
            {steps.map((x, i) => (
              <PressScale key={x.t} scale={0.985} morph={c.accentSoft} onPress={x.go}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderTopColor: 'rgba(255,255,255,0.09)', marginTop: i ? 0 : 6 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: x.done ? c.mint : 'rgba(255,255,255,0.2)', backgroundColor: x.done ? 'rgba(143,217,182,0.18)' : 'transparent' }}>
                    {x.done ? <Icon name="check" size={14} color={c.mint} /> : <Text style={{ color: c.mute, fontFamily: font.medium, fontSize: 12 }}>{i + 1}</Text>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: x.done ? c.mute : c.text, fontFamily: font.medium, fontSize: 14.5, textDecorationLine: x.done ? 'line-through' : 'none' }}>{x.t}</Text>
                    <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 2 }}>{x.sub}</Text>
                  </View>
                  {!x.done ? <Icon name="chevron" size={15} color={c.mute} /> : null}
                </View>
              </PressScale>))}
            <Pressable hitSlop={8} onPress={() => { hTap(); setSettings({ ...settings, firstStepsHidden: true }); }}><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 6 }}>Masquer</Text></Pressable>
          </Card>);
      })()}


      {/* Forme du jour, plan de la journée (repas, séance, avant/après) et semaine */}
      <LeSavaisTu items={facts} />
      <FormeDuJour rec={rec} onPress={() => navigation.navigate('SportRecup')} />
      <PlanDuJour plan={plan} onStep={onStep} />
      <WeekStrip days={wk} streak={st} />

      <View style={{ height: 14 }} />
      {/* Eau : réservoir + ajout rapide dans la même bulle */}
      <Card accent={c.cyan} hint={ml < settings.waterGoalMl ? `Ton réservoir d'eau est à ${(ml / 1000).toFixed(1).replace('.', ',')} L. Encore ${((settings.waterGoalMl - ml) / 1000).toFixed(1).replace('.', ',')} L avant ce soir.` : 'Hydratation au top aujourd\'hui.'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Reservoir value={ml} target={settings.waterGoalMl} size={64} />
          <View style={{ flex: 1 }}>
            <Label>Eau</Label>
            <Text style={{ color: c.text, fontFamily: font.num, fontSize: 30 }}>{(ml / 1000).toFixed(1).replace('.', ',')} L</Text>
            <T mute size={11}>sur {(settings.waterGoalMl / 1000).toFixed(1).replace('.', ',')} L</T>
            <T mute size={11}>dont {n(drunk)} ml bu · {n(food)} ml dans tes aliments</T>
          </View>
        </View>
        <PaceLine ml={ml} goal={settings.waterGoalMl} pace={paceMl(settings.waterGoalMl, now.getHours() + now.getMinutes() / 60)} hour={now.getHours()} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
          {[{ l: 'Verre', ml: 200 }, { l: 'Grand verre', ml: 300 }, { l: 'Bouteille 50 cl', ml: 500 }, { l: 'Grande bouteille 1,5 L', ml: 1500 }].map((v) => <Chip key={v.l} color={c.cyan} label={`+ ${v.l}`} onPress={() => { play('water'); setWater((p) => [...p, { id: uid(), date: today(), ml: v.ml }]); }} />)}
          {drunk > 0 && <Chip label="Annuler" onPress={() => setWater((p) => { const i = [...p].reverse().findIndex((x) => x.date === today()); return i < 0 ? p : p.filter((_, j) => j !== p.length - 1 - i); })} />}
        </View>
        <HydrationDetails logs={water.filter((w) => w.date === today())} drunk={drunk} food={food} goal={settings.waterGoalMl} weightKg={profile.weightKg} sessionAt={plan.steps.find((x) => x.kind === 'session' && !x.done)?.time} hour={now.getHours()} />
      </Card>

      <Card accent={c.cyan} pad={12}>
        {supplements.map((x) => { const taken = suppLogs.some((l) => l.supplementId === x.id && l.date === today()); return (
          <View key={x.id} style={s.row}><T>{x.name}</T><Chip color={c.mint} label={taken ? 'Pris' : 'Marquer pris'} on={taken} onPress={() => { hTap(); setSuppLogs((p) => taken ? p.filter((l) => !(l.supplementId === x.id && l.date === today())) : [...p, { id: uid(), date: today(), supplementId: x.id }]); }} /></View>); })}
      </Card>

      <Card accent={c.indigo} fkey="tip">
        <Label>Le conseil d'Olos</Label>
        <T>{coachTip(eaten, target)}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          <AskOlos onPress={() => navigation.navigate('Olos')} />
          <Chip label="Menu du restaurant" onPress={() => navigation.navigate('Menu')} />
          <Chip label="Protéines pas chères" onPress={() => navigation.navigate('ProteinPrices')} />
        </View>
      </Card>

      <MicroGroups ctx={ctx} open={openN} setOpen={setOpenN} onAdd={() => navigation.navigate('Ajouter')} />
    </ScrollView>
  );
}
