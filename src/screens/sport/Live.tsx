import React, { useEffect, useState } from 'react';
import {Image, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useKeepAwake } from 'expo-keep-awake';
import { SvgImage } from '../../SvgImage';
import { GYM_SVG } from '../../sport/gymDecor';
import { useStore } from '../../store';
import { hSuccess, hTap } from '../../haptics';
import { Icon } from '../../icons';
import { c, font } from '../../ui';
import { e1rm, today, workoutKcal } from '../../lib/nutrition';
import { doneText, eachSide, isHold, loadedHold, repsText, swapReps } from '../../data/holds';
import { info, liftName } from '../../data/liftInfo';
import { gearCat } from '../../data/liftGuide';
import { IconBtn, Stepper, Thumb, adjustRest, groupColor, startRest, stopRest } from '../../sport/kit';
import { Block, Live as LiveT, LiveItem, LiveSet, SetType, countedSet, fmt, applyScheme, live, makeItem, rememberStep, setVolume, stepFor, useLive } from '../../sport/live';
import { uid } from '../../store';
import { FinisherPlan, FinisherResult } from '../../types';
import { bestScore, better, finisher, scoreText, suggestFinisher } from '../../data/finishers';
import { cooldownItems, finisherItem, secondLightSet, warmupItems } from '../../sport/blocks';
import { Guide } from '../../sport/Guide';
import { FirstTime, HowWasIt } from '../../sport/Debut';
import { firstTime } from '../../sport/felt';
import { nextHold, startHold } from '../../sport/hold';
import { sheetOf } from '../../sport/guideSteps';
import { drillDef } from '../../data/drills';
import { ADDED, BLOCK_COLOR, BLOCK_NAME, Flames } from '../../sport/blockKit';
import { finisherBus, pickBus } from '../../sport/pick';
import { focusAvailable, isPinned, pinScreen, unpinScreen } from '../../sport/focus';
import { MUSIC_APPS, MusicId, appName, musicCommand, musicPanel, openMusicAccess, openMusicApp, useNowPlaying } from '../../services/music';
import { MusicPanel } from '../../sport/MusicPanel';
import { useOrbActions } from '../../orb/OrbContext';
import { play } from '../../orb/sounds';
import { alert } from '../../kit';
import { MachinePrise } from '../../Gadgets';
import { PainSheet } from '../../pain/PainSheet';
import { RecordRain } from '../../RecordRain';
import { Equivalent, equivalents } from '../../lib/gadgets';

const KeepAwake = () => { try { useKeepAwake(); } catch {} return null; };

const TYPES: { id: SetType; short: string; name: string; color: string }[] = [
  { id: 'n', short: '', name: 'Normale', color: c.accentSoft },
  { id: 'w', short: 'É', name: 'Échauffement', color: c.amber },
  { id: 'd', short: 'D', name: 'Dégressive', color: '#7DD3FC' },
  { id: 'f', short: 'F', name: 'Échec', color: '#FB7185' },
];
const typeOf = (t?: SetType) => TYPES.find((x) => x.id === (t ?? 'n'))!;
/** Miniature : posture du mannequin pour un mouvement guidé, sinon l'animation de l'exercice. */
const thumbOf = (it: LiveItem) => (it.drill ? { pose: it.drill.pose, color: BLOCK_COLOR[it.block ?? 'warmup'] } : { id: it.exerciseId });
const blockOf = (it?: LiveItem): Block => it?.block ?? 'main';
/** Position d'insertion d'un exercice ajouté : avant le finisher et le retour au calme. */
const mainEnd = (items: LiveItem[]) => { const k = items.findIndex((x) => x.block === 'finisher' || x.block === 'cooldown'); return k < 0 ? items.length : k; };
/** Partenaires de superset (indices, dans l'ordre de la séance). */
const ssGroup = (items: LiveItem[], i: number) => { const g = items[i]?.superset; return g ? items.map((x, k) => (x.superset === g ? k : -1)).filter((k) => k >= 0) : [i]; };
/** Score d'un finisher selon son type. */
export function finScore(it: LiveItem) {
  if (!it.fin) return 0; const f = finisher(it.fin.id); const d = it.sets.filter((t) => t.done);
  return f.score === 'time' ? it.fin.score ?? 0 : f.score === 'rounds' ? d.length : d.reduce((a, t) => a + t.reps, 0);
}
/** Disques à charger de chaque côté d'une barre olympique de 20 kg. */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function platesText(kg: number) {
  if (kg <= 20) return 'Barre seule (20 kg)';
  let side = (kg - 20) / 2; const out: number[] = [];
  for (const p of PLATES) while (side >= p - 1e-6) { out.push(p); side -= p; }
  return `Par côté : ${out.map((x) => String(x).replace('.', ',')).join(' + ')}${side > 0.01 ? ' (≈)' : ''} · barre 20 kg`;
}
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return isFinite(n) ? n : null; };

/** Champ numérique intégré à la ligne de série : on tape directement la charge ou les reps. */
function NumInput({ value, onChange, color, done, decimals }: { value: number; onChange: (v: number) => void; color: string; done: boolean; decimals?: boolean }) {
  const [txt, setTxt] = useState(String(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setTxt(String(value)); }, [value, focus]);
  return (
    <TextInput
      value={txt} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus maxLength={6}
      onFocus={() => setFocus(true)} onBlur={() => { setFocus(false); const n = num(txt); if (n == null) setTxt(String(value)); }}
      onChangeText={(t) => { setTxt(t); const n = num(t); if (n != null) onChange(Math.max(0, n)); }}
      style={[st.input, focus && { borderColor: color, backgroundColor: `${color}1A` }, done && { color: c.mute }]} />);
}

/** Séance en direct : une seule page. Tous les exercices sont visibles, on saisit et on coche les séries sur place. */
export default function Live({ navigation }: any) {
  const l = useLive();
  const ins = useSafeAreaInsets();
  const { sessions, addSession, profile, setPrograms } = useStore();
  const { say } = useOrbActions();
  const [closed, setClosed] = useState<Record<number, boolean>>({});
  const [menu, setMenu] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});
  const [, tick] = useState(0);
  const [view, setView] = useState<'focus' | 'list'>('focus');
  const [focusEx, setFocusEx] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const [pain, setPain] = useState(false);
  const [music, setMusic] = useState(false);
  const [guide, setGuide] = useState<number | null>(null); // exercice ouvert dans le guide plein écran
  const [rain, setRain] = useState<number | null>(null);
  const rained = React.useRef(false);
  // Mode focus (épinglage) : on le quitte toujours en sortant de la séance.
  useEffect(() => () => { if (isPinned()) unpinScreen(); }, []);
  const togglePin = () => {
    hTap();
    if (pinned) { unpinScreen(); setPinned(false); return; }
    alert('Mode focus', 'Holmos reste à l\'écran et les autres apps sont bloquées jusqu\'à ce que tu quittes le focus. Android va te demander de confirmer. Ta musique reste pilotable ici.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Activer', onPress: () => { if (pinScreen()) setPinned(true); } },
    ]);
  };
  useEffect(() => { play('start'); }, []);
  // l'écran entier ne se redessine plus chaque seconde : seuls les chronos (<Tick>) le font ; ici, juste les minutes et kcal
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  // État du mode focus (on peut le quitter par le geste système) : même valeur = pas de nouveau rendu.
  useEffect(() => { if (!focusAvailable) return; const t = setInterval(() => setPinned(isPinned()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!l && navigation.isFocused()) navigation.goBack(); }, [!l]);
  // Tous les hooks restent au-dessus de cette ligne : un hook placé après ferait planter l'app quand la séance se ferme.
  if (!l) return null;

  const allSets = l.items.flatMap((it) => it.sets);
  const doneN = allSets.filter((t) => t.done).length;
  const volume = Math.round(l.items.reduce((v, it) => v + it.sets.filter((t) => countedSet(it, t)).reduce((a, t) => a + setVolume(t), 0), 0));
  const allDone = l.items.length > 0 && allSets.every((t) => t.done);
  const elapsed = (Date.now() - l.startedAt) / 1000;
  const minutes = Math.max(1, Math.round(elapsed / 60));
  const kcal = workoutKcal(5, profile.weightKg, minutes);
  const left = l.restEnd ? Math.max(0, (l.restEnd - Date.now()) / 1000) : 0;
  const activeIdx = (() => { const i = l.items.findIndex((it) => it.sets.some((t) => !t.done)); return i < 0 ? l.idx : i; })();
  const nextSet = (() => { const it = l.items[activeIdx]; const j = it ? it.sets.findIndex((t) => !t.done) : -1; return it && j >= 0 ? `${it.name} · série ${j + 1}` : ''; })();

  const patchItem = (i: number, f: (it: LiveItem) => LiveItem) => live.set((x) => ({ ...x, items: x.items.map((it, k) => (k === i ? f(it) : it)) }));
  const patchSet = (i: number, j: number, p: Partial<LiveSet>, spread?: boolean) => patchItem(i, (it) => ({
    ...it, sets: it.sets.map((t, k) => (k === j ? { ...t, ...p } : spread && k > j && !t.done && p.kg != null ? { ...t, kg: p.kg } : t)),
  }));

  /**
   * Valide une série. Renvoie l'exercice à afficher ensuite quand il change (superset : on enchaîne sur le partenaire
   * sans repos), null pour revenir au suivi automatique, undefined pour rester.
   */
  const validate = (i: number, j: number): number | null | undefined => {
    const it = l.items[i]; const set = it.sets[j];
    const type = set.type ?? 'n';
    const remaining = l.items.reduce((t, x, k) => t + x.sets.filter((s2, m) => !s2.done && !(k === i && m === j)).length, 0);
    // Mouvement guidé coché à la main : fait sans le guide.
    if (it.drill) { patchSet(i, j, { done: true }); hSuccess(); play('set'); return undefined; }
    // Finisher au chrono : premier appui = départ, second = arrivée.
    if (it.fin && finisher(it.fin.id).score === 'time') {
      if (!it.fin.startedAt) { hTap(); patchItem(i, (x) => ({ ...x, fin: { ...x.fin!, startedAt: Date.now() } })); return undefined; }
      patchItem(i, (x) => ({ ...x, fin: { ...x.fin!, score: Math.round((Date.now() - x.fin!.startedAt!) / 1000) }, sets: x.sets.map((t, k) => (k === j ? { ...t, done: true } : t)) }));
      hSuccess(); play('pr');
      return undefined;
    }
    const prevBest = Math.max(0, ...sessions.flatMap((x) => x.exercises.filter((e) => e.exerciseId === it.exerciseId).flatMap((e) => e.sets.map((t) => e1rm(t.weightKg, t.reps)))));
    patchSet(i, j, { done: true });
    live.set((x) => ({ ...x, idx: i }));
    hSuccess(); play('set');
    if (type !== 'w' && set.unit !== 's' && !it.fin && prevBest > 0 && e1rm(set.kg, set.reps) > prevBest) { say(`Record sur ${it.name} : ${set.kg} kg × ${set.reps}.`, 'tap'); play('pr'); if (!rained.current) { rained.current = true; setRain(Date.now()); } }
    // Superset : on passe au partenaire suivant qui a encore une série, sans repos.
    const grp = ssGroup(l.items, i);
    const undone = (k: number) => l.items[k].sets.some((t, m) => !t.done && !(k === i && m === j));
    if (grp.length > 1 && type !== 'w') {
      const after = grp.slice(grp.indexOf(i) + 1).find(undone);
      if (after != null) { stopRest(); return after; }
    }
    const rest = set.rest ?? (type === 'w' ? Math.min(it.restSec, 45) : type === 'd' ? Math.min(it.restSec, 20) : it.restSec);
    if (remaining > 0 && rest > 0) startRest(rest, it.exerciseId);
    if (grp.length > 1) { const first = grp.find(undone); return first ?? null; }
    return undefined;
  };
  const toggle = (i: number, j: number) => { if (l.items[i].sets[j].done) patchSet(i, j, { done: false }); else validate(i, j); };
  const cycleType = (i: number, j: number) => { hTap(); const t = l.items[i].sets[j].type ?? 'n'; patchSet(i, j, { type: TYPES[(TYPES.findIndex((x) => x.id === t) + 1) % TYPES.length].id }); };
  const addSet = (i: number) => { hTap(); patchItem(i, (it) => { const lst = it.sets[it.sets.length - 1]; return { ...it, sets: [...it.sets, { kg: lst?.kg ?? 0, reps: lst?.reps ?? it.reps, done: false, unit: lst?.unit, added: true }] }; }); };
  const delSet = (i: number, j: number) => alert('Supprimer cette série ?', undefined, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => patchItem(i, (it) => ({ ...it, sets: it.sets.filter((_, k) => k !== j) })) },
  ]);
  const move = (i: number, d: number) => { const k = i + d; if (k < 0 || k >= l.items.length) return; hTap(); live.set((x) => { const items = [...x.items]; [items[i], items[k]] = [items[k], items[i]]; return { ...x, items, idx: Math.min(x.idx, items.length - 1) }; }); setClosed({}); setMenu(k); };
  const removeEx = (i: number) => alert(`Retirer ${l.items[i].name} ?`, 'Ses séries ne seront pas enregistrées.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => { setMenu(null); setClosed({}); live.set((x) => ({ ...x, items: x.items.filter((_, k) => k !== i), idx: 0 })); } },
  ]);
  const newItem = (id: string, extra?: Partial<LiveItem>): LiveItem => ({ ...makeItem({ exerciseId: id, name: liftName(id), sets: 3, reps: 10, restSec: info(id).rest }, sessions), block: 'main', added: true, ...extra });
  /** Machine prise : remplace les séries restantes par un exercice équivalent (les séries déjà faites restent sur l'original). */
  const swapTo = (i: number, e: Equivalent, forever: boolean) => {
    const it = l.items[i]; if (!it) return;
    setSwapIdx(null); setClosed({});
    const left = it.sets.filter((t) => !t.done);
    const fresh = makeItem({ exerciseId: e.id, name: liftName(e.id), sets: Math.max(1, left.length), reps: swapReps(it.exerciseId, e.id, it.reps), restSec: info(e.id).rest, weightKg: e.kg || undefined }, sessions);
    const ni: LiveItem = { ...fresh, block: it.block ?? 'main', added: !forever, superset: it.superset };
    if (e.kg && !e.fromHistory) ni.sets = ni.sets.map((t) => ({ ...t, kg: e.kg }));
    live.set((x) => {
      const items = [...x.items]; const done = it.sets.filter((t) => t.done);
      if (done.length) { items[i] = { ...it, sets: done }; items.splice(i + 1, 0, ni); } else items[i] = ni;
      const swapEx = (p: any) => (p.exerciseId === it.exerciseId ? { ...p, exerciseId: e.id, name: liftName(e.id), reps: swapReps(it.exerciseId, e.id, p.reps) } : p);
      return { ...x, items, base: forever && x.base ? { ...x.base, exercises: x.base.exercises.map(swapEx) } : x.base };
    });
    if (forever && live.get()?.programId) setPrograms((p) => p.map((g) => (g.id === live.get()?.programId ? { ...g, exercises: g.exercises.map((x) => (x.exerciseId === it.exerciseId ? { ...x, exerciseId: e.id, name: liftName(e.id), reps: swapReps(it.exerciseId, e.id, x.reps) } : x)) } : g)));
    say(`${liftName(e.id)} à la place de ${it.name}${forever ? ', dans ta séance type aussi' : ''}.`, 'ok');
  };
  const addExercises = () => {
    setSheet(false);
    pickBus.onPick = (ids) => live.set((x) => { const items = [...x.items]; items.splice(mainEnd(items), 0, ...ids.map((id) => newItem(id))); return { ...x, items }; });
    navigation.navigate('SportBiblio', { pick: true });
  };
  /** Superset : l'exercice choisi s'insère juste après l'exercice en cours et s'enchaîne avec lui. */
  const addSuperset = (at: number) => {
    setSheet(false);
    pickBus.onPick = (ids) => { if (!ids[0]) return; live.set((x) => {
      const items = x.items.map((y) => ({ ...y }));
      const k = Math.min(Math.max(0, at), items.length - 1); const cur = items[k];
      if (!cur || cur.drill) { items.splice(mainEnd(items), 0, newItem(ids[0])); return { ...x, items }; }
      const g = cur.superset ?? uid(); cur.superset = g;
      const left = Math.max(1, cur.sets.filter((t) => !t.done && (t.type ?? 'n') !== 'w').length);
      const it = newItem(ids[0], { superset: g }); it.sets = it.sets.slice(0, 1).concat(Array.from({ length: left - 1 }, () => ({ ...it.sets[0] }))).map((t) => ({ ...t }));
      const end = ssGroup(items, k); items.splice(end[end.length - 1] + 1, 0, it);
      return { ...x, items };
    }); hSuccess(); say('Superset créé : enchaîne les deux exercices, repos après le second.', 'ok'); };
    navigation.navigate('SportBiblio', { pick: true });
  };
  const addFinisher = () => {
    setSheet(false);
    const plan = l.items.filter((x) => blockOf(x) === 'main').map((x) => ({ exerciseId: x.exerciseId, name: x.name, sets: x.sets.length, reps: x.reps }));
    const cur = l.items.find((x) => x.block === 'finisher' && x.fin);
    finisherBus.onPick = (f: FinisherPlan) => live.set((x) => {
      const items = x.items.filter((y) => !(y.block === 'finisher' && !y.sets.some((t) => t.done)));
      const fi = finisherItem(f, sessions, x.base?.exercises ?? []);
      fi.added = !(x.base?.finisher && x.base.finisher.id === f.id && x.base.finisher.exerciseId === f.exerciseId);
      const k = items.findIndex((y) => y.block === 'cooldown'); items.splice(k < 0 ? items.length : k, 0, fi);
      return { ...x, items };
    });
    navigation.navigate('SportFinishers', { pick: true, exercises: plan, current: cur?.fin ? { id: cur.fin.id, exerciseId: cur.exerciseId } : suggestFinisher(plan) });
  };
  const addWarmup = () => {
    setSheet(false); hSuccess();
    live.set((x) => { const main = x.items.map((y) => ({ ...y, sets: y.sets.map((t) => ({ ...t })) })); const drills = warmupItems(main.filter((y) => blockOf(y) === 'main' && !y.sets.some((t) => t.done)), 'full').map((d) => ({ ...d, added: true })); return { ...x, items: [...drills, ...main] }; });
    setFocusEx(0);
  };
  const addCooldown = () => { setSheet(false); hSuccess(); live.set((x) => ({ ...x, items: [...x.items, ...cooldownItems(x.items).map((d) => ({ ...d, added: true }))] })); };
  const skipBlock = (b: Block) => { hTap(); stopRest(); live.set((x) => ({ ...x, items: x.items.map((y) => (y.block === b && y.drill ? { ...y, sets: y.sets.map((t) => ({ ...t, done: true })) } : y)) })); setFocusEx(null); };

  /** Guide plein écran : tout le bloc pour l'échauffement et les étirements, le finisher seul sinon. */
  const guided = guide != null && l.items[guide] ? (l.items[guide].drill ? l.items.map((x, k) => (x.drill && blockOf(x) === blockOf(l.items[guide]) ? k : -1)).filter((k) => k >= 0) : [guide]) : null;
  const openGuide = (i: number) => { hTap(); stopRest(); setGuide(i); };
  const chronoFin = (i: number, start: boolean) => patchItem(i, (x) => (start
    ? { ...x, fin: { ...x.fin!, startedAt: x.fin!.startedAt ?? Date.now() } }
    : { ...x, fin: { ...x.fin!, score: Math.round((Date.now() - (x.fin!.startedAt ?? Date.now())) / 1000) }, sets: x.sets.map((t) => ({ ...t, done: true })) }));

  const save = (x: LiveT) => {
    stopRest(); unpinScreen();
    const exercises = x.items.filter((it) => !it.drill).map((it) => ({ exerciseId: it.exerciseId, name: it.name, ...(it.eased ? { eased: true } : {}), sets: it.sets.filter((t) => countedSet(it, t)).map((t) => ({ reps: t.reps, weightKg: t.kg, ...(t.unit ? { unit: t.unit } : {}) })) })).filter((e) => e.sets.length);
    const mins = Math.max(1, Math.round((Date.now() - x.startedAt) / 60000));
    const records = exercises.filter((e) => {
      const prev = Math.max(0, ...sessions.flatMap((s) => s.exercises.filter((y) => y.exerciseId === e.exerciseId).flatMap((y) => y.sets.map((t) => e1rm(t.weightKg, t.reps)))));
      return prev > 0 && Math.max(...e.sets.map((t) => e1rm(t.weightKg, t.reps))) > prev;
    }).map((e) => e.name);
    const fi = x.items.find((it) => it.block === 'finisher' && it.fin && it.sets.some((t) => t.done));
    const fin: FinisherResult | undefined = fi?.fin ? { id: fi.fin.id, exerciseId: fi.exerciseId, name: finisher(fi.fin.id).name, score: finScore(fi), kg: Math.max(0, ...fi.sets.map((t) => t.kg)) || undefined } : undefined;
    const finPrev = fin ? bestScore(sessions, fin.id, fin.exerciseId) : null;
    const kc = workoutKcal(5, profile.weightKg, mins);
    const warm = x.items.some((it) => it.block === 'warmup' && it.sets.some((t) => t.done));
    const cool = x.items.some((it) => it.block === 'cooldown' && it.sets.some((t) => t.done));
    if (exercises.length) addSession({ date: today(), start: new Date(x.startedAt).getHours() * 60 + new Date(x.startedAt).getMinutes(), title: x.title, minutes: mins, kcal: kc, exercises, finisher: fin && fin.score > 0 ? fin : undefined, warmup: warm || undefined, cooldown: cool || undefined, note: x.note || undefined });
    setTimeout(() => live.set(null), 300);
    navigation.replace('SportBilan', { title: x.title, minutes: mins, kcal: kc, exercises, records, programId: x.programId, saved: exercises.length > 0, items: x.items, fin, finPrev, warm, cool });
  };
  const finish = () => {
    const n = l.items.reduce((t, it) => t + it.sets.filter((x) => countedSet(it, x)).length, 0);
    if (allDone) return save(l);
    alert('Terminer la séance ?', n ? `${n} série${n > 1 ? 's' : ''} validée${n > 1 ? 's' : ''}. Seules les séries cochées sont enregistrées.` : 'Aucune série cochée pour l\'instant.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Abandonner', style: 'destructive', onPress: () => { stopRest(); unpinScreen(); live.set(null); } },
      ...(n ? [{ text: 'Terminer et enregistrer', onPress: () => save(l) }] : []),
    ]);
  };

  const Stat = ({ v, u, label }: { v: string | number; u?: string; label: string }) => (
    <View style={st.stat}><Text style={st.statV}>{v}<Text style={st.statU}>{u ? ' ' + u : ''}</Text></Text><Text style={st.statL}>{label}</Text></View>);

  return (
    <View style={{ flex: 1, paddingTop: ins.top + 6 }}>
      <KeepAwake />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}><SvgImage xml={GYM_SVG} slice /></View>
      <LinearGradient pointerEvents="none" colors={[`${l.items[activeIdx] ? groupColor(l.items[activeIdx].exerciseId) : c.accentSoft}22`, 'transparent']} style={[StyleSheet.absoluteFill, { height: 300 }]} />
      <View style={st.top}>
        <IconBtn name="down" onPress={() => navigation.goBack()} label="Réduire la séance" />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={st.topTitle} numberOfLines={1}>{l.title}</Text>
          <Tick>{(now) => <Text style={st.topTime}>{fmt((now - l.startedAt) / 1000)}</Text>}</Tick>
        </View>
        {focusAvailable && <IconBtn name="lock" size={38} onPress={togglePin} label={pinned ? 'Quitter le mode focus' : 'Mode focus'} tint={pinned ? c.amber : undefined} color={pinned ? c.amber : c.text} />}
        <Pressable onPress={() => { hTap(); finish(); }} style={st.finish}><Text style={st.finishT}>Terminer</Text></Pressable>
      </View>
      {view === 'list' && <View style={st.stats}>
        <Stat v={volume.toLocaleString('fr-FR')} u="kg" label="Volume" />
        <View style={st.sep} />
        <Stat v={`${doneN}/${allSets.length}`} label="Séries" />
        <View style={st.sep} />
        <Stat v={kcal} u="kcal" label="Dépense est." />
      </View>}

      {view === 'focus' ? (
        <Focus l={l} sessions={sessions} exIdx={Math.min(focusEx ?? activeIdx, Math.max(0, l.items.length - 1))} setExIdx={setFocusEx} allDone={allDone} left={left} nextSet={nextSet || nextLabel(l)}
          patchSet={patchSet} validate={validate} onList={() => { hTap(); setView('list'); }} onAdd={() => { hTap(); setSheet(true); }} onAddEx={addExercises} onFinish={finish} navigation={navigation} onSkipBlock={skipBlock}  onGuide={openGuide} onSwap={(k) => setSwapIdx(k)} onPain={() => setPain(true)} />
      ) : (<>
      <Pressable onPress={() => { hTap(); setView('focus'); setFocusEx(null); }} style={st.backFocus}><Icon name="target" size={15} color={c.accentSoft} /><Text style={st.link}>Revenir à la série en cours</Text></Pressable>
      <ScrollView overScrollMode="never" contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 250 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {l.items.map((it, i) => {
          const col = groupColor(it.exerciseId);
          const isActive = i === activeIdx && !allDone;
          const done = it.sets.every((t) => t.done);
          const open = closed[i] === undefined ? !done || isActive : !closed[i];
          const shown = it.sets.filter((t) => countedSet(it, t)).length;
          const newBlock = i === 0 || blockOf(l.items[i - 1]) !== blockOf(it);
          const ss = ssGroup(l.items, i);
          const exKcal = Math.round(workoutKcal(5, profile.weightKg, (shown * (45 + it.restSec)) / 60));
          let n = 0;
          return (
            <React.Fragment key={i}>
            {newBlock && (l.items.some((x) => blockOf(x) !== 'main')) && <BlockLabel b={blockOf(it)} />}
            <View style={[st.card, isActive && { borderColor: `${col}88` }, ss.length > 1 && { borderLeftWidth: 3, borderLeftColor: c.accentSoft }]}>
              <Pressable onPress={() => { hTap(); setClosed((x) => ({ ...x, [i]: open })); }} style={st.cardHead}>
                <Pressable disabled={!!it.drill} onPress={() => navigation.navigate('SportExercice', { id: it.exerciseId })}><Thumb {...thumbOf(it)} size={isActive ? 78 : 54} animate={isActive} /></Pressable>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.exName} numberOfLines={2}>{it.name}</Text>
                  <Tags it={it} items={l.items} i={i} />
                  <Text style={[st.exSub, done && { color: c.mint }]}>{it.drill ? (done ? 'Fait' : it.sets[0]?.unit === 's' ? fmt(it.sets[0].reps) : `${it.sets.length > 1 ? `${it.sets.length} × ` : ''}${it.reps} reps`) : done ? `Terminé · ${shown} série${shown > 1 ? 's' : ''}` : `${it.sets.length} × ${isHold(it.exerciseId) ? repsText(it.exerciseId, it.reps) : it.reps}${it.fin ? '' : ` · repos ${fmt(it.restSec)}`}`}{shown ? ` · ≈ ${exKcal} kcal` : ''}</Text>
                </View>
                {!it.drill && !it.fin ? <IconBtn name="book" size={36} onPress={() => navigation.navigate('SportExercice', { id: it.exerciseId })} label={`Fiche de l'exercice : ${it.name}`} tint={col} /> : null}
                <IconBtn name="list" size={36} onPress={() => setMenu(menu === i ? null : i)} label="Options de l'exercice" tint={menu === i ? col : undefined} />
              </Pressable>
              {menu === i && (
                <View style={st.menu}>
                  {[
                    { t: 'Fiche', f: () => navigation.navigate('SportExercice', { id: it.exerciseId }) },
                    { t: 'Note', f: () => { setNoteOpen((x) => ({ ...x, [i]: !x[i] })); } },
                    { t: 'Monter', f: () => move(i, -1) }, { t: 'Descendre', f: () => move(i, 1) },
                    { t: 'Repos −15 s', f: () => patchItem(i, (x) => ({ ...x, restSec: Math.max(15, x.restSec - 15) })) },
                    { t: 'Repos +15 s', f: () => patchItem(i, (x) => ({ ...x, restSec: x.restSec + 15 })) },
                    { t: 'Retirer', f: () => removeEx(i), danger: true },
                  ].map((a: any) => (
                    <Pressable key={a.t} onPress={() => { hTap(); a.f(); }} style={[st.menuBtn, a.danger && { borderColor: 'rgba(251,113,133,0.5)' }]}><Text style={[st.menuT, a.danger && { color: '#FB7185' }]}>{a.t}</Text></Pressable>))}
                </View>)}
              {open && (<>
                {(noteOpen[i] || it.note) ? (
                  <TextInput value={it.note ?? ''} onChangeText={(t) => patchItem(i, (x) => ({ ...x, note: t }))} placeholder="Note (réglage machine, sensation…)" placeholderTextColor={c.mute} multiline style={st.note} />
                ) : null}
                {it.drill ? (
                  <View style={{ marginTop: 8, gap: 4 }}>
                    <Text style={st.hint2}>{it.drill.cue}</Text>
                    {it.sets.map((t, j) => (
                      <Pressable key={j} onPress={() => toggle(i, j)} style={[st.tr, t.done && { backgroundColor: 'rgba(52,211,153,0.07)' }]}>
                        <Text style={[st.prev, { flex: 1, textAlign: 'left', paddingLeft: 8 }]}>{it.sets.length > 1 ? `Série ${j + 1}` : t.unit === 's' ? 'Durée' : 'Répétitions'}</Text>
                        <Text style={[st.prev, { color: c.text }]}>{t.unit === 's' ? fmt(t.reps) : `${t.reps} reps`}</Text>
                        <View style={{ flex: 0.8, alignItems: 'center' }}><View style={[st.check, t.done && { backgroundColor: c.mint, borderColor: c.mint }]}>{t.done && <Icon name="check" size={16} color="#05130D" stroke={2.6} />}</View></View>
                      </Pressable>))}
                  </View>
                ) : (<>
                <View style={st.thRow}>{['Série', 'Précédent', 'kg', it.sets.every((t) => t.unit === 's') ? 'Durée' : 'Reps', ''].map((h, k) => <Text key={k} style={[st.th, k === 0 && { flex: 0.8 }, k === 1 && { flex: 1.5 }, k === 4 && { flex: 0.8 }]}>{h}</Text>)}</View>
                {it.sets.map((t, j) => {
                  const ty = typeOf(t.type); if ((t.type ?? 'n') === 'n') n++;
                  const next = isActive && j === it.sets.findIndex((x) => !x.done);
                  return (
                    <Pressable key={j} onLongPress={() => delSet(i, j)} delayLongPress={450} style={[st.tr, next && { backgroundColor: `${col}1A`, borderColor: `${col}55` }, t.done && { backgroundColor: 'rgba(52,211,153,0.07)' }]}>
                      <Pressable onPress={() => cycleType(i, j)} hitSlop={6} style={{ flex: 0.8, alignItems: 'center' }}>
                        <View style={[st.badge, { borderColor: `${ty.color}66`, backgroundColor: `${ty.color}18` }]}><Text style={[st.badgeT, { color: ty.color }]}>{ty.short || n}</Text></View>
                        {t.added && <View style={st.addedDot} />}
                      </Pressable>
                      <Text style={[st.prev]}>{t.prevReps != null ? (t.unit === 's' ? `${t.prevReps} s` : `${t.prevKg} × ${t.prevReps}`) : '—'}</Text>
                      <View style={st.cell}>{t.unit === 's' && !loadedHold(it.exerciseId) ? <Text style={st.prev}>—</Text> : <NumInput decimals value={t.kg} done={t.done} color={col} onChange={(v) => patchSet(i, j, { kg: v }, true)} />}</View>
                      <View style={st.cell}><NumInput value={t.reps} done={t.done} color={col} onChange={(v) => patchSet(i, j, { reps: Math.round(v) })} /></View>
                      <Pressable hitSlop={8} onPress={() => toggle(i, j)} style={{ flex: 0.8, alignItems: 'center' }}>
                        <View style={[st.check, t.done && { backgroundColor: c.mint, borderColor: c.mint }]}>{t.done && <Icon name="check" size={16} color="#05130D" stroke={2.6} />}</View>
                      </Pressable>
                    </Pressable>);
                })}
                <View style={st.cardFoot}>
                  <Pressable onPress={() => addSet(i)} style={st.addSet}><Icon name="plus" size={15} color={c.accentSoft} /><Text style={st.link}>Série</Text></Pressable>
                  <Text style={st.hint}>Touche le rond pour changer le type · appui long pour supprimer</Text>
                </View>
                </>)}
              </>)}
            </View>
            </React.Fragment>);
        })}
        {l.items.length === 0 && (
          <View style={{ alignItems: 'center', paddingTop: 30 }}>
            <Thumb pose="bench" size={110} />
            <Text style={[st.exName, { textAlign: 'center', marginTop: 14 }]}>Séance libre</Text>
            <Text style={[st.exSub, { textAlign: 'center' }]}>Ajoute ton premier exercice, je gère le reste.</Text>
          </View>)}
        <Pressable onPress={() => { hTap(); setSheet(true); }} style={st.addEx}><Icon name="plus" size={18} color={c.accentSoft} /><Text style={st.link}>Ajouter pendant la séance</Text></Pressable>
        {l.items.length > 0 && <Pressable onPress={() => { hTap(); finish(); }} style={st.endBtn}><Text style={st.endT}>{allDone ? 'Terminer la séance' : 'Terminer la séance'}</Text></Pressable>}
      </ScrollView>

      </>)}
      {guide != null && guided && (
        <Guide key={guide} route="SportLive" items={guided.map((k) => l.items[k])} start={Math.max(0, guided.indexOf(guide))} sessions={sessions}
          onSet={(n, j, p) => patchSet(guided[n], j, p)} onStop={(n) => patchItem(guided[n], (x) => ({ ...x, sets: x.sets.filter((t) => t.done) }))}
          onChrono={(n, on) => chronoFin(guided[n], on)} onClose={() => { setGuide(null); setFocusEx(null); }} />)}
      {/* Zone fixe en bas : repos en cours + musique */}
      <View style={[st.dock, { paddingBottom: Math.max(ins.bottom, 10) + 8 }]}>
        <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(7,6,12,0.92)', '#07060C']} locations={[0, 0.25, 1]} style={StyleSheet.absoluteFill} />
        {l.restEnd && view === 'list' ? <Tick>{(now) => <Rest left={l.restEnd ? Math.max(0, (l.restEnd - now) / 1000) : 0} total={l.restTotal} next={nextSet || nextLabel(l)} timer={l.restKind === 'timer'} />}</Tick> : null}
        <Music onPanel={() => setMusic(true)} />
      </View>
      {music && <MusicSheet onClose={() => setMusic(false)} />}
      {rain != null && <RecordRain key={rain} onDone={() => setRain(null)} />}
      {swapIdx != null && l.items[swapIdx] && <MachinePrise name={l.items[swapIdx].name} eq={equivalents(l.items[swapIdx].exerciseId, l.items[swapIdx].reps, sessions, Math.max(0, ...l.items[swapIdx].sets.map((t) => t.kg)))} onPick={(e, f) => swapTo(swapIdx, e, f)} onClose={() => setSwapIdx(null)} bottom={ins.bottom} />}
      {pain && <PainSheet l={l} bottom={ins.bottom} onClose={() => setPain(false)} onDone={(t) => { setPain(false); setFocusEx(null); setClosed({}); say(t, 'ok'); }} />}
      {sheet && <AddSheet l={l} onClose={() => setSheet(false)} onEx={addExercises} onSuperset={() => addSuperset(focusEx ?? activeIdx)} onFinisher={addFinisher} onWarmup={addWarmup} onCooldown={addCooldown} bottom={ins.bottom} />}
    </View>);
}


const AMB = '#E9B872';
const OK = '#8FD9B6';
/** Plus petit nombre de reps qui bat le record estimé (1RM) à cette charge, ou null. */
const repsToBeat = (kg: number, best: number) => { if (!(best > 0) || !(kg > 0)) return null; for (let r = 1; r <= 30; r++) if (e1rm(kg, r) > best) return r; return null; };

/** Petits repères d'un exercice : ajouté pendant la séance, superset, finisher. */
function Tags({ it, items, i }: { it: LiveItem; items: LiveItem[]; i: number }) {
  const ss = ssGroup(items, i);
  const partner = ss.length > 1 ? items[ss.find((k) => k !== i)!] : null;
  if (!it.added && !partner && !it.fin) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
      {it.fin && <View style={[st.tag, { borderColor: `${BLOCK_COLOR.finisher}66` }]}><Icon name="flame" size={11} color={BLOCK_COLOR.finisher} /><Text style={[st.tagT, { color: BLOCK_COLOR.finisher }]}>{finisher(it.fin.id).name}</Text></View>}
      {partner && <View style={[st.tag, { borderColor: 'rgba(201,184,255,0.45)' }]}><Icon name="link" size={11} color={c.accentSoft} /><Text style={[st.tagT, { color: c.accentSoft }]} numberOfLines={1}>Superset · {partner.name}</Text></View>}
      {it.added && <View style={[st.tag, { borderColor: `${ADDED}66` }]}><Text style={[st.tagT, { color: ADDED }]}>Ajouté</Text></View>}
    </View>);
}

function BlockLabel({ b }: { b: Block }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, marginBottom: 8, paddingHorizontal: 4 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: BLOCK_COLOR[b] }} />
      <Text style={{ color: BLOCK_COLOR[b], fontFamily: font.semi, fontSize: 13 }}>{BLOCK_NAME[b]}</Text>
    </View>);
}

/** « Ajouter pendant la séance » : exercice, superset, finisher, note, et les blocs qui manquent. */
function AddSheet({ l, onClose, onEx, onSuperset, onFinisher, onWarmup, onCooldown, bottom }: { l: LiveT; onClose: () => void; onEx: () => void; onSuperset: () => void; onFinisher: () => void; onWarmup: () => void; onCooldown: () => void; bottom: number }) {
  const [note, setNote] = useState(false);
  const hasWarm = l.items.some((x) => x.block === 'warmup');
  const started = l.items.some((x) => (x.block ?? 'main') === 'main' && x.sets.some((t) => t.done));
  const hasCool = l.items.some((x) => x.block === 'cooldown');
  const hasFin = l.items.some((x) => x.block === 'finisher');
  const hasMain = l.items.some((x) => (x.block ?? 'main') === 'main');
  const tiles = [
    { icon: 'dumbbell', t: 'Exercice', sub: 'À la suite de la séance', f: onEx, col: c.accentSoft },
    ...(hasMain ? [{ icon: 'link', t: 'Superset', sub: 'Enchaîné avec l\'exercice en cours', f: onSuperset, col: c.accentSoft }] : []),
    { icon: 'flame', t: hasFin ? 'Changer le finisher' : 'Finisher', sub: 'Le dernier effort', f: onFinisher, col: BLOCK_COLOR.finisher },
    { icon: 'edit', t: 'Note', sub: 'Sensations, réglages', f: () => setNote((v) => !v), col: c.cyan },
    ...(!hasWarm && !started && hasMain ? [{ icon: 'bolt', t: 'Échauffement', sub: 'Généré pour cette séance', f: onWarmup, col: BLOCK_COLOR.warmup }] : []),
    ...(!hasCool && hasMain ? [{ icon: 'stretch', t: 'Retour au calme', sub: 'Étirements à la fin', f: onCooldown, col: BLOCK_COLOR.cooldown }] : []),
  ] as { icon: any; t: string; sub: string; f: () => void; col: string }[];
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,3,8,0.6)' }]} />
      <View style={[st.sheet, { paddingBottom: Math.max(bottom, 12) + 84 }]}>
        <View style={st.grab} />
        <Text style={st.sheetT}>Ajouter pendant la séance</Text>
        <Text style={st.sheetS}>Tout ce que tu ajoutes est marqué. À la fin, tu choisis ce que tu gardes dans ta séance type.</Text>
        <View style={st.tiles}>
          {tiles.map((x) => (
            <Pressable key={x.t} onPress={() => { hTap(); x.f(); }} style={({ pressed }) => [st.tile, { borderColor: `${x.col}40` }, pressed && { opacity: 0.7 }]}>
              <View style={[st.tileIc, { backgroundColor: `${x.col}1A` }]}><Icon name={x.icon} size={20} color={x.col} /></View>
              <Text style={st.tileT}>{x.t}</Text>
              <Text style={st.tileS} numberOfLines={2}>{x.sub}</Text>
            </Pressable>))}
        </View>
        {note && <TextInput autoFocus value={l.note ?? ''} onChangeText={(t) => live.set((x) => ({ ...x, note: t }))} placeholder="Ex. épaule un peu raide, réglage du banc en 4…" placeholderTextColor={c.mute} multiline style={[st.note, { marginTop: 12 }]} />}
      </View>
    </View>);
}

/** Mode focus : une série à la fois, gros chiffres, gros bouton ; pendant le repos, le minuteur prend toute la place. */
function Focus({ l, sessions, exIdx, setExIdx, allDone, left, nextSet, patchSet, validate, onList, onAdd, onAddEx, onFinish, navigation, onSkipBlock, onGuide, onSwap, onPain }: {
  l: LiveT; sessions: any[]; exIdx: number; setExIdx: (i: number | null) => void; allDone: boolean; left: number; nextSet: string;
  patchSet: (i: number, j: number, p: Partial<LiveSet>, spread?: boolean) => void; validate: (i: number, j: number) => number | null | undefined;
  onList: () => void; onAdd: () => void; onAddEx: () => void; onFinish: () => void; navigation: any; onSkipBlock: (b: Block) => void; onGuide: (i: number) => void; onSwap: (i: number) => void; onPain: () => void;
}) {
  const { say } = useOrbActions();
  const [selSet, setSelSet] = useState<number | null>(null);
  const [schemeOpen, setSchemeOpen] = useState(false); // puces de schéma repliées par défaut
  const [byHand, setByHand] = useState(false); // finisher noté à la main, sans le guide
  useEffect(() => { setSelSet(null); setByHand(false); }, [exIdx]);
  const it = l.items[exIdx];
  if (!it) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingBottom: 140, gap: 10 }}>
      <Thumb pose="bench" size={120} />
      <Text style={[st.fName, { marginTop: 10 }]}>Séance libre</Text>
      <Text style={st.fSub}>Ajoute ton premier exercice. Tu pourras aussi ajouter un échauffement, des supersets et un finisher.</Text>
      <Pressable onPress={() => { hTap(); onAddEx(); }} style={[st.validate, { alignSelf: 'stretch', marginTop: 16 }]}><Icon name="plus" size={20} color="#1A1205" stroke={2.4} /><Text style={st.validateT}>Ajouter un exercice</Text></Pressable>
    </View>);
  const bk = blockOf(it);
  const col = it.drill ? BLOCK_COLOR[bk] : groupColor(it.exerciseId);
  const firstTodo = it.sets.findIndex((t) => !t.done);
  const j = selSet ?? (firstTodo >= 0 ? firstTodo : it.sets.length - 1);
  const set = it.sets[j];
  const exDone = it.sets.every((t) => t.done);
  const best = Math.max(0, ...sessions.flatMap((x: any) => x.exercises.filter((e: any) => e.exerciseId === it.exerciseId).flatMap((e: any) => e.sets.map((t: any) => e1rm(t.weightKg, t.reps)))));
  const beat = set && (set.type ?? 'n') !== 'w' && !it.fin && !it.drill ? repsToBeat(set.kg, best) : null;
  const normalIdx = (k: number) => it.sets.slice(0, k + 1).filter((t) => (t.type ?? 'n') !== 'w').length;
  const resting = !!l.restEnd;
  const prevDone = (() => { for (let k = it.sets.length - 1; k >= 0; k--) if (it.sets[k].done) return { k, t: it.sets[k] }; return null; })();
  const kgStep = set ? stepFor(it, set.kg) : 1;
  const editItem = (f: (x: LiveItem) => LiveItem) => live.set((x) => ({ ...x, items: x.items.map((y, k) => (k === exIdx ? f(y) : y)) }));
  const inBlock = l.items.map((x, k) => ({ x, k })).filter((y) => blockOf(y.x) === bk);
  const posInBlock = inBlock.findIndex((y) => y.k === exIdx);
  const blockText = bk === 'main' ? `Exercice ${posInBlock + 1} sur ${inBlock.length}` : bk === 'finisher' ? 'Finisher' : `${BLOCK_NAME[bk]} · ${posInBlock + 1} sur ${inBlock.length}`;
  const swapOn = !it.drill && !it.fin && !exDone && gearCat(it.exerciseId) !== 'Poids du corps'; // « Machine prise » prend la place : la position s'écrit en court
  const fin = it.fin ? finisher(it.fin.id) : null;
  const finBest = it.fin ? bestScore(sessions, it.fin.id, it.exerciseId) : null;
  const chrono = fin?.score === 'time';
  const timer = l.restKind === 'timer', hold = resting && timer ? l.hold : null;
  const holdSet = !!set && set.unit === 's' && !it.drill && !it.fin;
  const def = it.drill ? drillDef(it.exerciseId) : null, tips = it.drill || fin ? sheetOf(it) : null;
  // Le guide est proposé tant que rien n'est fini ; un finisher peut aussi se noter à la main.
  const guideOn = !exDone && (!!it.drill || (!!fin && !byHand));
  const doGo = () => { const r = validate(exIdx, j); setSelSet(null); if (r !== undefined) setExIdx(r); };
  // 0 kg sur un exercice à charge : presque toujours un oubli, on le dit avant d'enregistrer
  const go = () => {
    if (set && !set.done && !it.drill && set.unit !== 's' && !(set.kg > 0) && gearCat(it.exerciseId) !== 'Poids du corps' && (set.type ?? 'n') !== 'w')
      alert('Charge à 0 kg ?', 'Règle la charge avec − et + avant de valider. Pour une barre à vide, compte 20 kg.', [{ text: 'Je règle la charge', style: 'cancel' }, { text: 'Valider quand même', onPress: doGo }]);
    else doGo();
  };
  const setTitle = set ? set.label ?? ((set.type ?? 'n') === 'w' ? 'Échauffement' : it.drill ? (set.done ? 'Fait' : it.sets.length > 1 ? `Série ${j + 1} sur ${it.sets.length}` : set.unit === 's' ? 'Minuteur' : 'À faire') : `Série ${normalIdx(j)} sur ${it.sets.filter((t) => (t.type ?? 'n') !== 'w').length}`) : '';

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, marginTop: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {l.items.map((x, k) => {
            const f = x.sets.length ? x.sets.filter((t) => t.done).length / x.sets.length : 0;
            const gap = k > 0 && blockOf(l.items[k - 1]) !== blockOf(x);
            return (
              <Pressable key={k} hitSlop={8} onPress={() => { hTap(); setExIdx(k); }} style={[st.seg, gap && { marginLeft: 6 }, x.added && { borderWidth: 1, borderColor: `${ADDED}80` }]}>
                <View style={[st.segFill, { backgroundColor: f >= 1 ? OK : BLOCK_COLOR[blockOf(x)], transform: [{ translateX: `${(f - 1) * 100}%` as any }] }]} />
                {k === exIdx && <View style={st.segCur} />}
              </Pressable>);
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {!swapOn && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: BLOCK_COLOR[bk] }} />}
          <Text accessibilityLabel={blockText} style={[st.fMeta, { flex: 1 }]} numberOfLines={1}>{swapOn ? `${posInBlock + 1} sur ${inBlock.length}` : blockText}</Text>
          {swapOn && <Pressable onPress={() => { hTap(); onSwap(exIdx); }} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="swap" size={16} color={c.accentSoft} /><Text style={st.fLink}>Machine prise</Text></Pressable>}
          <Pressable onPress={onAdd} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={16} color={c.accentSoft} /><Text style={st.fLink}>Ajouter</Text></Pressable>
          <Pressable onPress={onList} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="list" size={16} color={c.accentSoft} /><Text style={st.fLink}>Séance</Text></Pressable>
        </View>
      </View>

      <ScrollView overScrollMode="never" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {resting ? (<>
          {prevDone && !timer && (
            <View style={st.doneChip}>
              <Icon name="check" size={15} color={OK} stroke={2.4} />
              <Text style={st.doneChipT}>Série validée · {it.fin ? `${prevDone.t.kg.toLocaleString('fr-FR')} kg × ${prevDone.t.reps}` : doneText({ reps: prevDone.t.reps, weightKg: prevDone.t.kg, unit: prevDone.t.unit })}</Text>
              {prevDone.t.prevKg != null && prevDone.t.kg > prevDone.t.prevKg && <Text style={[st.doneChipT, { color: OK }]}>+{(prevDone.t.kg - prevDone.t.prevKg).toLocaleString('fr-FR')} kg</Text>}
            </View>)}
          {timer && <Text style={[st.fName, { marginTop: 10 }]} numberOfLines={2}>{l.items.find((x) => x.exerciseId === l.restFor)?.name ?? ''}</Text>}
          {hold && <Text style={st.fSub}>{hold.phase === 'ready' ? (eachSide(hold.exerciseId) ? (hold.side ? 'Change de côté' : 'Premier côté, mets-toi en place') : 'Mets-toi en place') : `${eachSide(hold.exerciseId) ? (hold.side ? 'Deuxième côté. ' : 'Premier côté. ') : ''}Respire, ne bloque pas ton souffle.`}</Text>}
          <Tick>{(now) => <BigRest left={l.restEnd ? Math.max(0, (l.restEnd - now) / 1000) : 0} total={l.restTotal} label={hold ? (hold.phase === 'ready' ? 'Prépare-toi' : 'Tiens bon') : timer ? 'En cours' : 'Repos'} color={timer ? BLOCK_COLOR[blockOf(l.items.find((x) => x.exerciseId === l.restFor))] : undefined} />}</Tick>
          {hold ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable accessibilityRole="button" onPress={() => { hTap(); stopRest(); }} style={st.rBtn}><Text style={st.rBtnT}>Annuler</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => { hTap(); const t = nextHold(hold.phase === 'go' ? l.restTotal - ((l.restEnd ?? 0) - Date.now()) / 1000 : undefined); if (t) say(t, 'ok'); }} style={[st.rBtn, { flex: 2, borderColor: 'rgba(201,184,255,0.5)' }]}><Text style={[st.rBtnT, { color: c.accentSoft }]}>{hold.phase === 'ready' ? 'Je suis en place' : 'J’arrête là'}</Text></Pressable>
            </View>) : <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => { hTap(); adjustRest(-15); }} style={st.rBtn}><Text style={st.rBtnT}>−15 s</Text></Pressable>
            <Pressable onPress={() => { hTap(); adjustRest(15); }} style={st.rBtn}><Text style={st.rBtnT}>+15 s</Text></Pressable>
            <Pressable onPress={() => { hTap(); stopRest(); }} style={[st.rBtn, { borderColor: 'rgba(201,184,255,0.5)' }]}><Text style={[st.rBtnT, { color: c.accentSoft }]}>{timer ? 'Terminer' : 'Passer'}</Text></Pressable>
          </View>}
          {prevDone && !timer && <HowWasIt it={it} index={exIdx} set={prevDone.k} />}
          {!!nextSet && !hold && (
            <View style={st.nextCard}>
              {(() => { const nx = l.items[l.items.findIndex((x) => x.sets.some((t) => !t.done))] ?? it; return <Thumb {...thumbOf(nx)} size={52} />; })()}
              <View style={{ flex: 1 }}><Text style={st.fMeta}>Ensuite</Text><Text style={st.nextT} numberOfLines={1}>{nextSet}</Text></View>
            </View>)}
        </>) : (<>
          <Pressable disabled={!!it.drill} onPress={() => navigation.navigate('SportExercice', { id: it.exerciseId })} style={{ alignItems: 'center', marginTop: 6 }}>
            <Thumb {...thumbOf(it)} size={firstTime(it) && !it.sets.some((t) => t.done) ? 118 : 150} animate />
            {!it.drill ? <Pressable accessibilityRole="button" accessibilityLabel="Fiche de l'exercice" hitSlop={8} onPress={() => { hTap(); navigation.navigate('SportExercice', { id: it.exerciseId }); }} style={st.ficheBtn}><Icon name="book" size={17} color={c.accentSoft} /><Text style={{ color: '#D9CCFF', fontFamily: font.semi, fontSize: 13 }}>Fiche</Text></Pressable> : null}
            {!it.drill && !exDone ? <Pressable accessibilityRole="button" accessibilityLabel="J'ai mal" hitSlop={8} onPress={() => { hTap(); onPain(); }} style={st.painBtn}><View style={st.painDot} /><Text style={{ color: '#F6C9BA', fontFamily: font.semi, fontSize: 13 }}>J'ai mal</Text></Pressable> : null}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable disabled={exIdx === 0} onPress={() => { hTap(); setExIdx(exIdx - 1); }} hitSlop={10} style={[st.arrow, exIdx === 0 && { opacity: 0.25 }]}><Icon name="back" size={18} color={c.text} /></Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={st.fName} numberOfLines={2}>{it.name}</Text>
              <Text style={st.fSub} numberOfLines={3}>{it.drill ? (def?.setup ?? it.drill.cue) : info(it.exerciseId).muscles}</Text>
              <View style={{ alignItems: 'center' }}><Tags it={it} items={l.items} i={exIdx} /></View>
            </View>
            <Pressable disabled={exIdx >= l.items.length - 1} onPress={() => { hTap(); setExIdx(exIdx + 1); }} hitSlop={10} style={[st.arrow, exIdx >= l.items.length - 1 && { opacity: 0.25 }]}><Icon name="chevron" size={18} color={c.text} /></Pressable>
          </View>
          {!it.drill && !it.fin && <FirstTime key={it.exerciseId} it={it} col={col} />}
          {fin && (
            <View style={st.finCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Flames n={fin.flames} /><Text style={st.finT}>{fin.short}</Text></View>
              {fin.how.map((h, k) => <View key={k} style={{ flexDirection: 'row', gap: 8 }}><Text style={[st.finT, { flex: 0, color: BLOCK_COLOR.finisher }]}>{k + 1}</Text><Text style={st.finT}>{h}</Text></View>)}
              <Text style={st.finRec}>{finBest != null ? `Record à battre : ${scoreText(fin.score, finBest)}` : 'Premier essai : ce score sera ta référence.'}</Text>
            </View>)}
          {it.drill && tips && (
            <View style={[st.finCard, { borderColor: `${col}59`, backgroundColor: `${col}12` }]}>
              {([['Le geste', it.drill.cue], ['Tu dois le sentir', tips.feel], ['À éviter', tips.avoid], ['Pourquoi', tips.why]] as const).map(([t, v]) => (v ? <Text key={t} style={[st.finT, { flex: 0 }]}><Text style={{ color: col, fontFamily: font.semi }}>{t} : </Text>{v}</Text> : null))}
            </View>)}
          {!guideOn && !it.drill && <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
            {it.sets.map((t, k) => {
              const w = (t.type ?? 'n') === 'w';
              const curr = k === j && !exDone;
              return (
                <Pressable key={k} onPress={() => { hTap(); setSelSet(k); }} accessibilityLabel={`Série ${k + 1}`}
                  style={[st.pill, t.added && { borderColor: ADDED, borderStyle: 'dashed' }, t.done && { backgroundColor: OK, borderColor: OK }, curr && { borderColor: AMB, borderWidth: 2 }, k === j && exDone && { borderColor: c.text }]}>
                  {t.done && !w ? <Icon name="check" size={17} color="#05130D" stroke={2.6} /> : <Text style={[st.pillT, t.done && { color: '#05130D' }, curr && { color: c.text }]}>{w ? 'É' : it.drill ? k + 1 : normalIdx(k)}</Text>}
                </Pressable>);
            })}
            {!it.drill && !chrono && <Pressable onPress={() => { hTap(); patchSetAdd(it, exIdx); }} accessibilityLabel="Ajouter une série" style={[st.pill, { borderStyle: 'dashed' }]}><Icon name="plus" size={16} color={c.mute} /></Pressable>}
          </View>}

          {set && !guideOn && !it.drill && (
            <View style={[st.fCard, { borderColor: set.done ? 'rgba(143,217,182,0.35)' : 'rgba(255,255,255,0.08)' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={st.fCardT}>{setTitle}{set.done && !it.drill ? ' · faite' : ''}{set.added ? <Text style={{ color: ADDED }}> · ajoutée</Text> : null}</Text>
                {beat != null && !set.done && <View style={st.recChip}><Icon name="flame" size={13} color={AMB} /><Text style={st.recT}>Record si {set.kg.toLocaleString('fr-FR')} × {beat}</Text></View>}
              </View>
              {chrono ? (
                <View style={{ alignItems: 'center', gap: 4 }}>
                  <Text style={st.fMeta}>{set.kg ? `${set.kg.toLocaleString('fr-FR')} kg · ` : ''}100 reps</Text>
                  <Tick>{(now) => <Text style={st.restBig}>{it.fin?.score ? fmt(it.fin.score) : it.fin?.startedAt ? fmt((now - it.fin.startedAt) / 1000) : '0:00'}</Text>}</Tick>
                  <Text style={st.fMeta}>{it.fin?.startedAt && !set.done ? 'Le chrono tourne, même pendant les pauses' : 'Touche « Démarrer » quand tu prends la charge'}</Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 10 }}>
                  {(set.unit !== 's' || !!it.fin || loadedHold(it.exerciseId)) && <><BigStepper label="Charge" unit="kg" value={set.kg} decimals step={kgStep} onChange={(v) => patchSet(exIdx, j, { kg: v }, true)} />
                  <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} /></>}
                  <BigStepper label={set.unit === 's' ? 'Tenue (secondes)' : 'Répétitions'} value={set.reps} step={set.unit === 's' ? 5 : 1} onChange={(v) => patchSet(exIdx, j, { reps: Math.round(v) })} />
                </View>)}
              {!chrono && !it.drill && !it.fin && !set.done && set.unit !== 's' && (set.type ?? 'n') !== 'w' && (
                !schemeOpen ? (
                  <Pressable onPress={() => { hTap(); setSchemeOpen(true); }} hitSlop={8} accessibilityLabel="Changer le schéma des charges" style={{ alignSelf: 'center', marginTop: 4 }}>
                    <Text style={st.fMeta}>Charges : {({ n: 'normales', up: 'croissantes', down: 'dégressives' } as const)[it.scheme ?? 'n']} · <Text style={st.fLink}>Changer</Text></Text>
                  </Pressable>
                ) : <View style={{ gap: 8, marginTop: 4 }}>
                  <View style={st.chipRow}>
                    {([['n', 'Normal'], ['up', 'Croissant'], ['down', 'Dégressif']] as const).map(([id, lb]) => {
                      const on = (it.scheme ?? 'n') === id;
                      return <Pressable key={id} accessibilityLabel={`Séries ${lb}`} onPress={() => { hTap(); editItem((x) => applyScheme(x, id, j)); if (id === 'n') setSchemeOpen(false); }} style={[st.chip, on && { borderColor: col, backgroundColor: `${col}26` }]}><Text style={[st.chipT, on && { color: c.text }]}>{lb}</Text></Pressable>;
                    })}
                  </View>
                  <View style={st.chipRow}>
                    <Text style={st.fMeta}>Pas</Text>
                    {[1, 2, 2.5, 5].map((v) => {
                      const on = kgStep === v;
                      return <Pressable key={v} accessibilityLabel={`Pas de ${v} kg`} onPress={() => { hTap(); rememberStep(it.exerciseId, v); editItem((x) => { const y = { ...x, step: v }; return x.scheme && x.scheme !== 'n' ? applyScheme(y, x.scheme, j) : y; }); }} style={[st.chip, on && { borderColor: col, backgroundColor: `${col}26` }]}><Text style={[st.chipT, on && { color: c.text }]}>{String(v).replace('.', ',')}</Text></Pressable>;
                    })}
                    <Text style={st.fMeta}>kg</Text>
                    <Pressable onPress={() => { hTap(); setSchemeOpen(false); }} hitSlop={8} accessibilityLabel="Replier"><Icon name="close" size={16} color={c.mute} /></Pressable>
                  </View>
                </View>)}
              {!it.drill && !chrono && gearCat(it.exerciseId) === 'Barre' && set.kg > 0 && <Text style={st.plates}>{platesText(set.kg)}</Text>}
              {!it.drill && !chrono && <Text style={st.fLast}>{set.prevKg != null ? (set.unit === 's' ? `Dernière fois : ${doneText({ reps: set.prevReps ?? 0, weightKg: set.prevKg, unit: 's' })}` : `Dernière fois : ${set.prevKg.toLocaleString('fr-FR')} kg × ${set.prevReps}`) : 'Première fois sur cet exercice'} · {(set.rest ?? it.restSec) ? `repos ${fmt(set.rest ?? it.restSec)}` : 'on enchaîne'}</Text>}
              {!it.drill && !chrono && !set.done && (set.type ?? 'n') === 'n' && set.prevKg != null && set.kg > set.prevKg && (
                <Pressable hitSlop={8} onPress={() => { hTap(); alert('Pourquoi cette charge ?', `La dernière fois tu as réussi toutes tes répétitions (${set.prevKg!.toLocaleString('fr-FR')} kg × ${set.prevReps}). Quand toutes les séries sont réussies, on ajoute ${(set.kg - set.prevKg!).toLocaleString('fr-FR')} kg : c'est la double progression, la façon la plus simple de continuer à progresser. Si c'est trop lourd aujourd'hui (nuit courte, fatigue), baisse la charge : ce n'est pas un échec. Conseil, pas un avis médical.`); }} style={{ alignSelf: 'center', marginTop: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(185,163,255,0.5)' }}>
                  <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 13 }}>Charge conseillée : +{(set.kg - set.prevKg).toLocaleString('fr-FR')} kg · Pourquoi ?</Text>
                </Pressable>)}
            </View>)}

          {allDone ? (
            <Pressable onPress={() => { hTap(); onFinish(); }} style={[st.validate, { backgroundColor: OK }]}><Icon name="check" size={22} color="#05130D" stroke={2.6} /><Text style={[st.validateT, { color: '#05130D' }]}>Terminer la séance</Text></Pressable>
          ) : guideOn ? (
            <Pressable onPress={() => onGuide(exIdx)} style={[st.validate, { backgroundColor: col === AMB || it.drill ? col : BLOCK_COLOR.finisher }]}>
              <Icon name="play" size={22} color="#1A1205" stroke={2.6} />
              <Text style={st.validateT}>{it.drill ? (def?.breath ? 'Respirer avec Olos' : posInBlock > 0 ? 'Continuer avec le guide' : 'Démarrer, je te guide') : 'Démarrer le finisher guidé'}</Text>
            </Pressable>
          ) : set && !set.done && holdSet ? (<>
            <Pressable accessibilityRole="button" onPress={() => { hTap(); setSelSet(null); startHold(it.exerciseId, j); }} style={st.validate}>
              <Icon name="timer" size={22} color="#1A1205" stroke={2.4} />
              <Text style={st.validateT}>{eachSide(it.exerciseId) ? `Tenir ${set.reps} s de chaque côté` : `Tenir ${set.reps} s`}</Text>
            </Pressable>
            <Pressable onPress={go} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={st.fLink}>Déjà fait, valider sans chrono</Text></Pressable>
          </>) : set && !set.done ? (
            <Pressable onPress={go} style={st.validate}>
              <Icon name={chrono && !it.fin?.startedAt ? 'timer' : 'check'} size={22} color="#1A1205" stroke={2.6} />
              <Text style={st.validateT}>{chrono ? (it.fin?.startedAt ? 'Terminé · 100 reps' : 'Démarrer le chrono') : 'Valider la série'}</Text>
            </Pressable>
          ) : exDone ? (
            <Pressable onPress={() => { hTap(); setExIdx(null); }} style={[st.validate, { backgroundColor: 'rgba(255,255,255,0.08)' }]}><Text style={[st.validateT, { color: c.text }]}>Exercice suivant</Text><Icon name="next" size={20} color={c.text} /></Pressable>
          ) : (
            <Pressable onPress={() => { hTap(); patchSet(exIdx, j, { done: false }); }} style={[st.validate, { backgroundColor: 'rgba(255,255,255,0.08)' }]}><Text style={[st.validateT, { color: c.text }]}>Annuler la validation</Text></Pressable>
          )}
          {guideOn && <Pressable onPress={() => { hTap(); if (it.drill) go(); else setByHand(true); }} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={st.fLink}>{it.drill ? 'Déjà fait' : 'Noter mes séries à la main'}</Text></Pressable>}
          {set?.type === 'w' && !it.sets.some((t, k) => k !== j && t.type === 'w') && it.sets.some((t) => (t.type ?? 'n') !== 'w' && t.kg >= 20 && !t.done) && (
            <Pressable onPress={() => { hTap(); live.set((x) => ({ ...x, items: x.items.map((y, k) => (k !== exIdx ? y : { ...y, sets: [...y.sets.slice(0, j + 1), secondLightSet(y.sets.find((t) => (t.type ?? 'n') !== 'w')!.kg), ...y.sets.slice(j + 1)] })) })); }} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={st.fLink}>Ajouter une deuxième série légère, plus lourde</Text></Pressable>)}
          {it.drill && !exDone && (bk === 'warmup' || bk === 'cooldown') && (
            <Pressable onPress={() => onSkipBlock(bk)} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={st.fLink}>{bk === 'warmup' ? 'Passer l\'échauffement' : 'Passer les étirements'}</Text></Pressable>)}
        </>)}
      </ScrollView>
    </View>);
}
// Ajout d'une série depuis le mode focus (copie la dernière).
const patchSetAdd = (it: LiveItem, i: number) => live.set((x) => ({ ...x, items: x.items.map((y, k) => k !== i ? y : { ...y, sets: [...y.sets, { kg: y.sets[y.sets.length - 1]?.kg ?? 0, reps: y.sets[y.sets.length - 1]?.reps ?? y.reps, done: false, unit: y.sets[y.sets.length - 1]?.unit, added: true }] }) }));

/** Stepper géant : − / valeur (touchable pour taper) / +. */
function BigStepper({ label, unit, value, step, decimals, onChange }: { label: string; unit?: string; value: number; step: number; decimals?: boolean; onChange: (v: number) => void }) {
  const bump = (d: number) => { hTap(); onChange(Math.max(0, Math.round((value + d) * 100) / 100)); };
  return (
    <View style={{ flex: decimals ? 1.4 : 1, alignItems: 'center', gap: 8 }}>
      <Text style={st.fMeta}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' }}>
        <Pressable onPress={() => bump(-step)} onLongPress={() => bump(-step * 4)} accessibilityLabel={`Moins ${label}`} style={st.stepBtn}><Icon name="minus" size={20} color={c.text} /></Pressable>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><BigNum value={value} decimals={decimals} onChange={onChange} />{!!unit && <Icon name="edit" size={13} color={c.mute} />}</View>
          {!!unit && <Text style={st.fUnit}>{unit}</Text>}
        </View>
        <Pressable onPress={() => bump(step)} onLongPress={() => bump(step * 4)} accessibilityLabel={`Plus ${label}`} style={st.stepBtn}><Icon name="plus" size={20} color={c.text} /></Pressable>
      </View>
    </View>);
}
function BigNum({ value, decimals, onChange }: { value: number; decimals?: boolean; onChange: (v: number) => void }) {
  const [txt, setTxt] = useState(String(value).replace('.', ','));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setTxt(String(value).replace('.', ',')); }, [value, focus]);
  return <TextInput value={txt} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus maxLength={5}
    onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    onChangeText={(t) => { setTxt(t); const n = num(t); if (n != null) onChange(Math.max(0, n)); }}
    style={[st.bigNum, { fontSize: decimals ? (txt.length > 4 ? 28 : 34) : txt.length > 2 ? 24 : 34 }]} />; // le nombre ne touche jamais les boutons, même « 102,5 » sur un petit écran
}

/** Minuteur de repos plein écran : anneau ambre qui se vide. */
/** Chrono : seul ce morceau se redessine chaque seconde. */
function Tick({ children }: { children: (now: number) => React.ReactNode }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <>{children(now)}</>;
}

function BigRest({ left, total, label = 'Repos', color = AMB }: { left: number; total: number; label?: string; color?: string }) {
  const S = 236, R = 98, C = 2 * Math.PI * R, p = total ? left / total : 0;
  return (
    <View style={{ width: S, height: S, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 6 }}>
      <Svg width={S} height={S} style={StyleSheet.absoluteFill}>
        <Circle cx={S / 2} cy={S / 2} r={112} stroke="rgba(233,184,114,0.16)" strokeWidth={1} fill="none" strokeDasharray="2 6" />
        <Circle cx={S / 2} cy={S / 2} r={R} stroke="rgba(255,255,255,0.07)" strokeWidth={12} fill="none" />
        <Circle cx={S / 2} cy={S / 2} r={R} stroke={left <= 3 ? '#FB7185' : color} strokeWidth={12} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - p)} rotation={-90} originX={S / 2} originY={S / 2} />
        <Circle cx={S / 2} cy={S / 2} r={80} stroke="rgba(233,184,114,0.22)" strokeWidth={1} fill="none" />
      </Svg>
      <Text style={st.fMeta}>{label}</Text>
      <Text style={st.restBig}>{fmt(Math.ceil(left))}</Text>
      <Text style={st.fMeta}>sur {fmt(total)}</Text>
    </View>);
}

const nextLabel = (l: LiveT) => { const it = l.items[l.idx]; return it ? it.name : ''; };

/** Minuteur de repos : anneau qui se vide, ajustable à ±15 s. L'alarme est gérée globalement (LiveTicker). */
function Rest({ left, total, next, timer }: { left: number; total: number; next: string; timer?: boolean }) {
  const R = 29, C = 2 * Math.PI * R, p = total ? left / total : 0;
  return (
    <View style={st.rest}>
      <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={70} height={70} style={StyleSheet.absoluteFill}>
          <Circle cx={35} cy={35} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={6} fill="none" />
          <Circle cx={35} cy={35} r={R} stroke={left <= 3 ? c.amber : c.accentSoft} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - p)} transform="rotate(-90 35 35)" />
        </Svg>
        <Text style={st.restTime}>{fmt(Math.ceil(left))}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.restLabel}>{timer ? 'En cours' : 'Repos'}</Text>
        <Text style={st.restNext} numberOfLines={1}>Ensuite : {next}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
          <Pressable onPress={() => { hTap(); adjustRest(-15); }} style={st.restBtn}><Text style={st.restBtnT}>−15</Text></Pressable>
          <Pressable onPress={() => { hTap(); adjustRest(15); }} style={st.restBtn}><Text style={st.restBtnT}>+15</Text></Pressable>
          <Pressable onPress={() => { hTap(); stopRest(); }} style={[st.restBtn, { borderColor: c.accentSoft }]}><Text style={[st.restBtnT, { color: c.accentSoft }]}>Passer</Text></Pressable>
        </View>
      </View>
    </View>);
}

/** Panneau musique : il lit le morceau en cours lui-même, la séance ne se redessine pas chaque seconde. */
function MusicSheet({ onClose }: { onClose: () => void }) {
  const { settings } = useStore();
  const { np } = useNowPlaying(true);
  return <MusicPanel np={np} pref={(settings.music as MusicId) ?? 'youtube'} onClose={onClose} />;
}

/** Lecteur : titre, artiste, pochette et commandes (nouvelle version de l'app), sinon ouverture de l'appli de musique. */
function Music({ onPanel }: { onPanel: () => void }) {
  const { settings, setSettings } = useStore();
  const { np, access, native } = useNowPlaying(true);
  const [choose, setChoose] = useState(false);
  const pref = (settings.music as MusicId) ?? 'youtube';
  const title = np.title ?? (native && !access ? 'Ta musique' : 'Aucune musique');
  const sub = np.artist ? `${np.artist}${np.app ? ' · ' + appName(np.app) : ''}` : native && !access ? 'Touche ici pour afficher le titre' : MUSIC_APPS.find((m) => m.id === pref)!.name;
  const tapInfo = () => { hTap(); if (native && !access) openMusicAccess(); else if (musicPanel && np.title) onPanel(); else if (!np.title) setChoose((v) => !v); else openMusicApp(pref); };
  return (
    <View style={st.music}>
      {choose && (
        <View style={st.choose}>
          {MUSIC_APPS.map((m) => (
            <Pressable key={m.id} onPress={() => { hTap(); setSettings((x) => ({ ...x, music: m.id as any })); setChoose(false); openMusicApp(m.id); }} style={[st.chooseItem, pref === m.id && { borderColor: c.accentSoft }]}>
              <Text style={st.chooseT}>{m.name}</Text>
            </Pressable>))}
        </View>)}
      <View style={st.musicRow}>
        <Pressable onPress={tapInfo} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={st.art}>{np.artwork ? <Image source={{ uri: np.artwork }} style={{ width: 44, height: 44 }} /> : <Icon name="music" size={20} color={c.accentSoft} />}</View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={st.mTitle} numberOfLines={1}>{title}</Text>
            <Text style={st.mSub} numberOfLines={1}>{sub}</Text>
          </View>
        </Pressable>
        {native ? (<>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('previous'); }} style={st.mBtn}><Icon name="prev" size={18} color={c.text} /></Pressable>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('toggle'); }} style={[st.mBtn, st.mPlay]}><Icon name={np.playing ? 'pause' : 'play'} size={18} color="#fff" stroke={2} /></Pressable>
          <Pressable hitSlop={6} onPress={() => { hTap(); musicCommand('next'); }} style={st.mBtn}><Icon name="chevron" size={18} color={c.text} /></Pressable>
        </>) : (
          <Pressable onPress={() => { hTap(); openMusicApp(pref); }} style={[st.mBtn, st.mPlay, { width: 'auto', paddingHorizontal: 14 }]}><Text style={{ color: '#fff', fontFamily: font.semi, fontSize: 13 }}>Ouvrir</Text></Pressable>)}
      </View>
    </View>);
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  topTitle: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  topTime: { color: c.text, fontFamily: font.bold, fontSize: 22, letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
  finish: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.5)' },
  finishT: { color: c.mint, fontFamily: font.semi, fontSize: 13 },
  stats: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 14, marginTop: 12, marginBottom: 12, paddingVertical: 10, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.85)' },
  stat: { flex: 1, alignItems: 'center' },
  statV: { color: c.text, fontFamily: font.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
  statU: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  statL: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 1 },
  sep: { width: 1, height: 26, backgroundColor: c.border },
  card: { marginBottom: 12, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(12,14,14,0.88)', padding: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  exName: { color: c.text, fontFamily: font.bold, fontSize: 17, letterSpacing: -0.3 },
  exSub: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  menuBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  menuT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
  note: { marginTop: 10, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)', color: c.text, fontFamily: font.regular, fontSize: 13.5, paddingHorizontal: 12, paddingVertical: 8 },
  thRow: { flexDirection: 'row', paddingHorizontal: 4, paddingTop: 12, paddingBottom: 4 },
  th: { flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 11.5, textAlign: 'center' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, borderRadius: 14, borderWidth: 1, borderColor: 'transparent', marginBottom: 3 },
  prev: { flex: 1.5, color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center', fontVariant: ['tabular-nums'] },
  cell: { flex: 1, paddingHorizontal: 4 },
  input: { height: 40, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', color: c.text, fontFamily: font.semi, fontSize: 16, textAlign: 'center', padding: 0, fontVariant: ['tabular-nums'] },
  badge: { minWidth: 28, height: 28, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeT: { fontFamily: font.bold, fontSize: 13 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingHorizontal: 4 },
  addSet: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(201,184,255,0.4)' },
  hint: { flex: 1, textAlign: 'right', color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginLeft: 10 },
  link: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14 },
  addEx: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 4, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.45)' },
  endBtn: { marginTop: 12, alignItems: 'center', padding: 15, borderRadius: 16, backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.5)' },
  endT: { color: c.mint, fontFamily: font.semi, fontSize: 15 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 26, paddingLeft: 96, paddingRight: 16, gap: 10 },
  rest: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: 'rgba(30,22,54,0.92)' },
  restTime: { color: c.text, fontFamily: font.bold, fontSize: 17, fontVariant: ['tabular-nums'] },
  restLabel: { color: c.accentSoft, fontFamily: font.medium, fontSize: 13 },
  restNext: { color: c.text, fontFamily: font.medium, fontSize: 13, marginTop: 2 },
  restBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  restBtnT: { color: c.text, fontFamily: font.semi, fontSize: 12.5 },
  music: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(20,16,32,0.94)', padding: 8 },
  musicRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  art: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.14)' },
  mTitle: { color: c.text, fontFamily: font.semi, fontSize: 13.5 },
  mSub: { color: c.mute, fontFamily: font.regular, fontSize: 12 },
  mBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  mPlay: { backgroundColor: c.accent },
  choose: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chooseItem: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.border },
  chooseT: { color: c.text, fontFamily: font.medium, fontSize: 12.5 },
  backFocus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginHorizontal: 14, marginBottom: 10, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(201,184,255,0.35)' },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  segFill: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '100%', borderRadius: 3 },
  segCur: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: '#fff', opacity: 0.6 },
  fMeta: { color: c.mute, fontFamily: font.medium, fontSize: 13 },
  ficheBtn: { position: 'absolute', left: 0, top: 4, flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: 'rgba(201,184,255,0.1)' },
  fLink: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13.5 },
  fName: { color: c.text, fontFamily: font.display, fontSize: 26, textAlign: 'center', letterSpacing: -0.3 },
  fSub: { color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center', marginTop: 2 },
  arrow: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)' },
  painBtn: { position: 'absolute', right: 0, top: 4, flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(240,138,108,0.45)', backgroundColor: 'rgba(240,138,108,0.1)' },
  painDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F08A6C' },
  pill: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  pillT: { color: c.mute, fontFamily: font.semi, fontSize: 15 },
  fCard: { borderRadius: 20, borderWidth: 1, backgroundColor: 'rgba(12,14,14,0.9)', paddingVertical: 16, paddingHorizontal: 12, gap: 14 },
  fCardT: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  recChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(233,184,114,0.12)' },
  recT: { color: '#E9B872', fontFamily: font.medium, fontSize: 12.5 },
  chipRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.04)' },
  chipT: { color: c.mute, fontFamily: font.semi, fontSize: 13 },
  stepBtn: { width: 40, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  bigNum: { color: c.text, fontFamily: font.num, fontSize: 34, textAlign: 'center', padding: 0, alignSelf: 'stretch', fontVariant: ['tabular-nums'] },
  fUnit: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: -2 },
  plates: { color: c.amber, fontFamily: font.medium, fontSize: 13, textAlign: 'center', fontVariant: ['tabular-nums'] },
  fLast: { color: c.mute, fontFamily: font.regular, fontSize: 13, textAlign: 'center' },
  validate: { height: 58, borderRadius: 18, backgroundColor: '#E9B872', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  validateT: { color: '#1A1205', fontFamily: font.bold, fontSize: 17 },
  doneChip: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(143,217,182,0.1)', borderWidth: 1, borderColor: 'rgba(143,217,182,0.3)' },
  doneChipT: { color: c.text, fontFamily: font.medium, fontSize: 14 },
  restBig: { color: c.text, fontFamily: font.num, fontSize: 62, lineHeight: 70, fontVariant: ['tabular-nums'] },
  rBtn: { flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  rBtnT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(12,14,14,0.9)' },
  nextT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, borderWidth: 1, maxWidth: 220 },
  tagT: { fontFamily: font.semi, fontSize: 11.5 },
  addedDot: { position: 'absolute', top: -2, right: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: ADDED },
  hint2: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 17, paddingHorizontal: 4 },
  finCard: { gap: 6, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(240,138,108,0.35)', backgroundColor: 'rgba(240,138,108,0.07)' },
  finT: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  finRec: { color: '#F08A6C', fontFamily: font.semi, fontSize: 13 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: c.border, backgroundColor: '#0E0C14' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 12 },
  sheetT: { color: c.text, fontFamily: font.semi, fontSize: 18 },
  sheetS: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 4, lineHeight: 18 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  tile: { width: '31%', flexGrow: 1, padding: 12, borderRadius: 18, borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.03)', gap: 6 },
  tileIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileT: { color: c.text, fontFamily: font.semi, fontSize: 14 },
  tileS: { color: c.mute, fontFamily: font.regular, fontSize: 11.5, lineHeight: 15 },
});
