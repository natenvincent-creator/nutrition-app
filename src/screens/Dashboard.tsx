import { TAB_END } from '../lib/pageEnd';
import { markHomeSeen } from '../startupGuard';
import { kindOf } from '../lib/goal';
import { CookIdea } from '../cuisine/CookIdea';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play } from '../orb/sounds';
import { leavePerch, setPerch } from '../orb/perch';
import { KScroll as ScrollView } from '../keyboard';
import { today } from '../lib/nutrition';
import { Card, Chip, PressScale, SheetCtx, c, font, s } from '../ui';
import { surface } from '../kit';
import { SerreHome } from '../serreHome';
import { uid } from '../store';
import { hSuccess, hTap } from '../haptics';
import { reviewDue } from '../lib/weeklyReview';
import { Icon } from '../icons';
import { Button, PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';
import { likelyTrainingDay, programFor } from '../lib/plan';
import { MUSCLE_SHORT } from '../sport/muscles';
import { startLive, useLive } from '../sport/live';
import { scoreColor } from '../sport/recoveryKit';
import { recoveryReport } from '../lib/recovery';
import { recentRecords } from '../lib/training';
import { hhmm, sleepHours } from '../lib/suivi';
import { idealBedtime } from '../lib/bedtime';
import { paceMl } from '../lib/hydration';
import { clockText, focusNow, momentAt, olosLine } from '../lib/moment';
import { addTitle } from '../lib/photo';
import { monthLabel, retroMonth } from '../lib/retro';
import { briefReady } from '../lib/morning';
import { MorningCard } from '../home/MorningCard';
import { QuestionCard } from '../home/QuestionCard';
import { useHome } from '../home/useHome';
import { DayDetails, DayPart } from './Journee';
import { Seg } from '../Seg';
import { AddedBar, FocusCard, FoldRow, Folds, HomeSky, OlosLine, Vials } from '../home/parts';

/** Lignes déjà présentes, en plus riche, dans le détail de l'accueil complet. */
const IN_DETAILS = ['eau', 'forme', 'comp'];
const greeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir');
const n = (v: number) => Math.round(v).toLocaleString('fr-FR');
const litres = (ml: number) => String(Math.round(ml / 100) / 10).replace('.', ',');
const tomorrowOf = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() + 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

/**
 * Accueil : la grande cloche, la phrase d'Olos, UNE chose à faire maintenant, les fioles, trois lignes à ouvrir.
 * Le contenu suit l'heure (matin, journée et avant séance, soir). Accueil complet (réglage par défaut) : tout le détail à la suite ;
 * accueil simplifié : il est derrière « Tout voir ».
 */
export default function Dashboard({ navigation }: any) {
  React.useEffect(() => { markHomeSeen(); }, []);
  const h = useHome();
  const { ready, target, eaten, burned, planned, todays, now, clock, rec, plan, slots, meals, setMeals, sessions, programs, checkins, water, setWater, settings, setSettings, supplements, suppLogs, setSuppLogs, profile, weighIns, slotNow, cands, ml, drunk, food, left, pLeft, series: st } = h;
  const ins = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const live = useLive(), full = settings.homeFull !== false;
  const day = today();
  const moment = momentAt(clock, plan.sessionDone);
  const night = checkins.find((x) => x.date === day && x.bed != null && x.wake != null);
  const kind = kindOf(profile);
  const focus = useMemo(() => focusNow({ clock, plan, slots, meals, day, todays, weightKg: profile.weightKg, left: { kcal: left, protein: pLeft }, cands, slotNow, kind }), [kind, clock, plan, slots, meals, day, todays, profile.weightKg, left, pLeft, cands, slotNow]);
  const line = live ? 'Ta séance est en cours. Je garde le chrono.' : !meals.length ? 'Note ton premier repas, je m\'occupe des calculs.' : olosLine({ clock, moment, plan, rec, night, left: { kcal: left, protein: pLeft }, focus, eaten: eaten.kcal, kind });
  const slotName = (id?: string) => slots.find((x) => x.id === id)?.name ?? 'Repas';
  const [open, setOpen] = useState<string | null>(null);
  const [part, setPart] = useState<DayPart>('jour');
  const [added, setAdded] = useState<{ ids: string[]; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ── Olos se perche à côté de sa phrase tant qu'elle est à l'écran
  const spot = useRef({ y: 0, h: 0, scroll: 0, on: false });
  const place = useCallback(() => {
    const p = spot.current, cy = ins.top + 4 + p.y - p.scroll + p.h / 2;
    if (p.on && p.h > 0 && cy > ins.top + 40 && cy < H - 120) setPerch({ cx: 16 + 30, cy, route: 'Accueil' }); else leavePerch('Accueil', p.h > 0 ? { cx: 16 + 30, cy } : undefined);
  }, [ins.top, H]);
  useFocusEffect(useCallback(() => { spot.current.on = true; place(); return () => { spot.current.on = false; leavePerch('Accueil'); }; }, [place]));

  const startSession = () => { if (plan.program && !live) startLive(plan.program.name, plan.program.exercises, sessions, plan.program.id); navigation.navigate('SportLive'); };
  const addFocus = () => {
    if (focus.kind === 'session') return startSession();
    if (!focus.items.length) return navigation.navigate('Ajouter', { meal: focus.slotId });
    const list = focus.items.flatMap((x) => x.entries).map((e) => ({ ...e, id: uid(), date: day, meal: focus.slotId ?? slotNow }));
    setMeals((p) => [...p, ...list]); hSuccess(); play('meal');
    setAdded({ ids: list.map((x) => x.id), text: `${list.length > 1 ? `${list.length} aliments ajoutés` : '1 aliment ajouté'}, ${n(list.reduce((a, x) => a + x.kcal, 0))} kcal` });
    clearTimeout(timer.current); timer.current = setTimeout(() => setAdded(null), 8000);
  };
  const undo = () => { clearTimeout(timer.current); const ids = new Set(added?.ids); setMeals((p) => p.filter((m) => !ids.has(m.id))); setAdded(null); };
  const count = focus.items.reduce((a, x) => a + x.entries.length, 0);
  const mainTitle = focus.kind === 'session' ? 'Lancer la séance' : focus.kind === 'done' ? null
    : !count ? 'Noter ce repas' : focus.kind === 'meal' && count > 1 ? `Ajouter les ${count} aliments` : addTitle(slotName(focus.slotId));
  const second = focus.kind === 'meal' ? (count ? 'Autre chose' : 'En photo') : focus.kind === 'pre' ? 'Sans attendre' : undefined;
  const onSecond = () => { if (focus.kind === 'pre') return startSession(); if (count) navigation.navigate('Ajouter', { meal: focus.slotId }); else navigation.navigate('Photo', { meal: focus.slotId }); };

  // ── Les trois lignes du moment
  const drink = (v: number) => { play('water'); setWater((p) => [...p, { id: uid(), date: day, ml: v }]); };
  const rows = useMemo<FoldRow[]>(() => {
    const go = (name: string, params?: object) => () => navigation.navigate(name, params);
    const hs = night ? sleepHours(night) : null;
    const forme: FoldRow = { key: 'forme', icon: 'heart', label: 'Forme du jour', value: rec.hasData ? `${rec.score} sur 100` : 'À suivre', color: scoreColor(rec.score), detail: `${rec.headline}. ${rec.sub}`.replace(/\.\s*$/, '') + '.', action: { title: 'Voir ma récupération', go: go('SportRecup') } };
    const nuit: FoldRow = { key: 'nuit', icon: 'moon', label: 'Ta nuit', value: hs != null ? clockText(hs) : 'À noter', color: c.cyan, detail: hs != null ? `Couché à ${hhmm(night!.bed!)}, levé à ${hhmm(night!.wake!)}.` : 'Note ta nuit pour que la forme du jour et tes conseils soient justes.', action: { title: hs != null ? 'Voir mon sommeil' : 'Noter ma nuit', go: go('ProgSommeil') } };
    const pace = paceMl(settings.waterGoalMl, clock), late = pace - ml;
    const eau: FoldRow = { key: 'eau', icon: 'drop', label: 'Hydratation', value: `${litres(ml)} L sur ${litres(settings.waterGoalMl)}`, color: c.cyan,
      detail: ml >= settings.waterGoalMl ? 'Objectif atteint pour aujourd\'hui.' : late > 250 ? `Un peu en retard : bois ${Math.min(500, Math.round(late / 50) * 50)} ml dans l'heure pour revenir au bon rythme.` : 'Tu es dans le bon rythme.',
      extra: <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{[['Verre', 200], ['50 cl', 500], ['1,5 L', 1500]].map(([l, v]) => <Chip key={l} color={c.cyan} label={`+ ${l}`} onPress={() => drink(v as number)} />)}</View> };
    const ses = plan.steps.find((x) => x.kind === 'session' && !x.done);
    const seance: FoldRow | null = ses ? { key: 'seance', icon: 'dumbbell', label: 'Séance prévue', value: `${ses.title}, ${clockText(ses.at)}`, detail: `${ses.sub}. ${plan.why.split('. ').slice(1, 2).join('. ')}.`.replace(/\.\.$/, '.'), action: { title: 'Lancer maintenant', go: startSession } } : null;
    const s0 = sessions.filter((x) => x.date === day).pop();
    const rc = s0 ? recentRecords(sessions, 2).filter((x) => x.date === day) : [];
    const faite: FoldRow | null = s0 ? { key: 'faite', icon: 'check', label: 'Séance faite', value: `${n(s0.kcal)} kcal`, color: c.mint, detail: `${s0.title} en ${s0.minutes} min, ${s0.exercises.length} exercice${s0.exercises.length > 1 ? 's' : ''}.${rc[0] ? ` Record : ${rc[0].name}, ${String(rc[0].kg).replace('.', ',')} kg pour ${rc[0].reps} répétitions.` : ''}` } : null;
    const demain = (): FoldRow => {
      const on = likelyTrainingDay({ sessions, programs, profile }, tomorrowOf(now));
      const rt = on ? recoveryReport({ sessions, meals, checkins, water, profile, settings }, now.getTime() + 864e5) : null;
      const pg = rt ? programFor(programs, sessions, rt, tomorrowOf(now)) : undefined;
      const tired = rec.muscles.filter((x) => x.hoursLeft > 24).sort((a, b) => b.hoursLeft - a.hoursLeft)[0];
      return { key: 'demain', icon: 'clock', label: 'Demain', value: pg ? pg.name : 'Repos', detail: pg ? `${pg.plan ? 'Séance prévue par ton programme.' : 'Séance conseillée : ses muscles seront les plus reposés de tes séances.'}${tired ? ` ${MUSCLE_SHORT[tired.m]} : encore en récupération.` : ''}` : tired ? `Jour de repos conseillé : ${MUSCLE_SHORT[tired.m].toLowerCase()} et le reste finissent de récupérer.` : 'Pas de séance prévue demain.' };
    };
    const lit = (): FoldRow => {
      const b = idealBedtime(checkins, day);
      return b ? { key: 'lit', icon: 'moon', label: 'Heure de coucher idéale', value: hhmm(b.bed), color: c.cyan, detail: `Pour ${b.cycles} cycles de sommeil complets et un réveil à ${hhmm(b.wake)}, avec 15 min pour t'endormir.`, action: { title: 'Voir mon sommeil', go: go('ProgSommeil') } } : { ...nuit, label: 'Ton sommeil' };
    };
    const point: FoldRow = { key: 'point', icon: 'sparkle', label: 'Point du matin', value: settings.morning?.date === day ? 'Appliqué' : 'Vu', detail: 'Ta nuit, ta séance, ton assiette et ton coucher, reliés.', action: { title: 'Revoir le point du matin', go: go('Matin') } };
    const base = moment === 'matin' ? [...(settings.morningSeen === day ? [point] : []), nuit, forme, seance ?? demain()] : moment === 'soir' ? [lit(), faite ?? eau, demain()] : [seance ?? faite ?? demain(), eau, forme];
    const todo = supplements.filter((x) => !suppLogs.some((l) => l.supplementId === x.id && l.date === day));
    if (todo.length) base.push({ key: 'comp', icon: 'pill', label: 'Compléments', value: `${todo.length} à prendre`, color: c.mint, detail: 'Coche-les une fois pris.', extra: <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{todo.map((x) => <Chip key={x.id} color={c.mint} label={x.dose ? `${x.name}, ${x.dose}` : x.name} onPress={() => { hTap(); setSuppLogs((p) => [...p, { id: uid(), date: day, supplementId: x.id }]); }} />)}</View> });
    return base;
  }, [moment, night, rec, plan, ml, settings, sessions, programs, checkins, meals, supplements, suppLogs, profile, now, live]);

  const reviewEnd = ready ? reviewDue(settings, meals) : null;
  const rm = useMemo(() => (Number(day.slice(8, 10)) <= 7 ? retroMonth(day, { meals, sessions, weighIns, profile }) : null), [day, meals.length, sessions.length, weighIns.length]);
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.about?.name;
  const macro = (k: string) => () => navigation.navigate('Journee', { macro: k });
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: TAB_END }} scrollEventThrottle={80} onScroll={(e: any) => { spot.current.scroll = e.nativeEvent.contentOffset.y; place(); }}>
      <PageHeader sub={date.charAt(0).toUpperCase() + date.slice(1)} title={`${greeting(now.getHours())}${name ? `, ${name}` : ''}`} subRight={st > 0 ? <View accessibilityLabel={`Série de ${st} jours`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 24, borderRadius: 999, backgroundColor: 'rgba(233,184,114,0.10)', borderWidth: 1, borderColor: 'rgba(233,184,114,0.28)' }}>
          <Icon name="flame" size={14} color={c.amber} />
          <Text style={{ color: '#F3D7AE', fontFamily: font.num, fontSize: 15 }}>{st} j</Text>
        </View> : null} right={<AccountButton />} />

      {/* La serre : l'éclat dans sa cloche, la sève d'Olos monte au niveau des calories consommées */}
      <SerreHome left={left} eaten={eaten.kcal} target={target.kcal} burned={burned} planned={planned} sky={<HomeSky moment={moment} />} />

      <OlosLine text={line} onLayout={(y, hh) => { spot.current.y = y; spot.current.h = hh; place(); }} />
      {added && <AddedBar text={added.text} onUndo={undo} />}
      {!live && moment === 'matin' && settings.morningSeen !== day && briefReady({ meals, checkins, sessions }) ? <MorningCard hours={night ? sleepHours(night) : null} onPress={() => navigation.navigate('Matin')} /> : null}
      {!live ? <QuestionCard /> : null}
      {live ? <Button title="Reprendre la séance" onPress={() => navigation.navigate('SportLive')} style={{ marginBottom: 12 }} />
        : <FocusCard focus={focus} title={mainTitle} onMain={addFocus} second={second} onSecond={onSecond} footer={focus.kind === 'meal' ? <CookIdea inline navigation={navigation} slotId={focus.slotId} /> : null} />}

      <Vials bare items={[
        { label: 'Protéines', value: eaten.protein, target: target.protein, unit: 'g', color: '#B9A3FF', onPress: macro('protein'), hint: 'Voir le détail' },
        { label: 'Glucides', value: eaten.carbs, target: target.carbs, unit: 'g', color: '#E9B872', onPress: macro('carbs'), hint: 'Voir le détail' },
        { label: 'Lipides', value: eaten.fat, target: target.fat, unit: 'g', color: '#F08A6C', onPress: macro('fat'), hint: 'Voir le détail' },
        { label: 'Eau', value: ml / 1000, target: settings.waterGoalMl / 1000, unit: 'L', color: '#BCD9F5', fmt: (v) => String(Math.round(v * 10) / 10).replace('.', ','), onPress: () => drink(250), hint: 'Ajouter un verre' },
      ]} />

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

      {full ? <View style={{ marginTop: 4 }}>
        <Seg compact items={[{ v: 'jour', l: 'Journée' }, { v: 'nutrition', l: 'Nutrition' }, { v: 'forme', l: 'Forme' }, { v: 'conseils', l: 'Conseils' }]} value={part} onChange={(v) => { hTap(); setPart(v as DayPart); }} />
        <View style={{ height: 12 }} />
        {/* une seule feuille pour tout l'onglet : les blocs s'y écrivent sans cadre propre */}
        <SheetCtx.Provider value={true}>
          <View style={[surface.panel, { paddingHorizontal: 14, paddingVertical: 4, overflow: 'hidden' }]}>
            {part === 'jour' ? <View style={{ marginHorizontal: -14 }}><Folds flat rows={rows.filter((x) => !IN_DETAILS.includes(x.key))} open={open} setOpen={setOpen} /></View> : null}
            <DayDetails navigation={navigation} h={h} part={part} />
          </View>
        </SheetCtx.Provider>
      </View> : <>
        <Folds rows={rows} open={open} setOpen={setOpen} />
        <Button title="Tout voir : plan du jour, semaine, gadgets" variant="secondary" onPress={() => navigation.navigate('Journee')} />
      </>}
      <Pressable accessibilityRole="button" onPress={() => { hTap(); setSettings({ ...settings, homeFull: !full }); }} style={{ alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, marginTop: 6 }}><Text style={{ color: '#A7A1B8', fontFamily: font.medium, fontSize: 13 }}>{full ? 'Passer à l\'accueil simplifié' : 'Passer à l\'accueil complet'}</Text></Pressable>
    </ScrollView>);
}
