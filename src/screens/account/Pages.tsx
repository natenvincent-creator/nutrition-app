import { startBench } from '../../bench';
import { playScene, vieReport } from '../../vie/activite';
import type { Scene } from '../../vie/scenes';
import type { Args } from '../../vie/moments';
import { treatLine } from '../../lib/gourmand';
import { VolumeSlider } from '../../orb/VolumeSlider';
import { DEFAULT_AMBIANCE } from '../../orb/ambiance';
import { birthOf, birthText } from '../../lib/birthday';
import { GOAL_NAME, GoalKind, canLose, defaultRate, goalIssue, kindOf, kindOfRate, noLossReason, pacesFor, signedRate, targetFor } from '../../lib/goal';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import * as Updates from 'expo-updates';
import { introReport } from '../../orb/intro/gate';
import { useStore } from '../../store';
import { bmr, dailyTargets, floored, kcalFloor, surplus, tdee } from '../../lib/nutrition';
import { weightTrend } from '../../lib/progress';
import { estSessionKcal } from '../../lib/plan';
import { planTargets } from '../../lib/targets';
import { HealthCard } from '../../services/useHealthSync';
import { deleteAccount, saveConfig, syncNow, useAccountInfo, useLastSync, usePendingSync } from '../../services/cloud';
import { getApiKey, setApiKey } from '../../services/secrets';
import { HAS_BACKEND } from '../../config';
import { Mannequin } from '../../sport/Mannequin';
import { MUSCLE_COLORS } from '../../sport/mannequinPrefs';
import { allJson, mealsCsv, saveFile, sessionsCsv, weightCsv } from '../../lib/exportData';
import { LEGAL, LegalId, SUPPORT_EMAIL } from '../../legal';
import { linkAccount } from '../../account/linkAccount';
import { hTap } from '../../haptics';
import { perf } from '../../perf';
import { Chip, Input, Label, c, font } from '../../ui';
import { WeightRule, StatLine } from '../../dome';
import { EmptyState, Button, ListGroup, ListRow, SectionTitle, alert, space, surface, type } from '../../kit';
import { APP_VERSION } from '../../version';

const ACTIVITY: [number, string][] = [[1.2, 'Sédentaire'], [1.375, 'Léger'], [1.5, 'Actif'], [1.65, 'Très actif']];
const num = (v: string) => parseFloat(v.replace(',', '.'));
const fr = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

/** Gabarit commun des pages de Mon compte : défilement, marges et bas de page identiques. */
export function Page({ children }: { children: React.ReactNode }) {
  return <ScrollView overScrollMode="never" contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: 48 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>;
}
const Panel = ({ children, style }: { children: React.ReactNode; style?: any }) => <View style={[surface.panel, { padding: space.lg, gap: space.sm }, style]}>{children}</View>;
const P = ({ children, mute, style }: { children: React.ReactNode; mute?: boolean; style?: any }) => <Text style={[type.body, mute && { color: c.mute, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;

/** Ligne avec interrupteur, au format des ListRow. */
export function SwitchRow({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return <ListRow label={label} sub={sub} right={<Switch value={value} onValueChange={(v) => { hTap(); onChange(v); }} trackColor={{ false: 'rgba(255,255,255,0.12)', true: `${c.accent}99` }} thumbColor={value ? c.accentSoft : '#B8B5CC'} />} />;
}

// ───────────────────────── Mon plan ─────────────────────────
export function ComptePlan() {
  const { profile, setProfile, weighIns, sessions, settings, setSettings } = useStore();
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const init = () => ({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg), birth: birthText(profile.about?.birth) });
  const [f, setF] = useState(init);
  const [sex, setSex] = useState(profile.sex);
  const [act, setAct] = useState(profile.activity);
  const [gain, setGain] = useState(profile.gainKgPerWeek);
  useEffect(() => { if (!editing) { setF(init()); setSex(profile.sex); setAct(profile.activity); setGain(profile.gainKgPerWeek); } }, [editing, profile]);
  const { rest: t, training: tt0 } = planTargets(profile, sessions), est = estSessionKcal(sessions), tt = tt0 ?? dailyTargets(profile, est);
  const tr = useMemo(() => weightTrend(weighIns), [weighIns]);
  const cur = tr.latest ?? profile.weightKg;
  const start = tr.series.length ? tr.series[0].w : profile.weightKg;
  const left = profile.targetKg - cur;
  const kind = kindOf(profile), toGo = kind !== 'keep' && left * profile.gainKgPerWeek > 0 && Math.abs(left) >= 0.1, weeks = toGo ? Math.ceil(left / profile.gainKgPerWeek) : 0;
  const nk = kindOfRate(gain), draft = { age: Math.round(num(f.age)) || profile.age, weightKg: num(f.weightKg) || profile.weightKg, heightCm: num(f.heightCm) || profile.heightCm, targetKg: num(f.targetKg) || profile.targetKg };
  const pickGoal = (k: GoalKind) => { setGain(defaultRate(k, draft.weightKg)); setF((x) => ({ ...x, targetKg: String(targetFor(k, draft)) })); };
  const bmi = cur / Math.pow(profile.heightCm / 100, 2);
  const bmiLabel = bmi < 18.5 ? 'Maigreur' : bmi < 25 ? 'Corpulence normale' : bmi < 30 ? 'Surpoids' : 'Obésité';
  const save = () => {
    const age = Math.round(num(f.age)), w = num(f.weightKg), h = num(f.heightCm), tg = nk === 'keep' ? num(f.weightKg) : num(f.targetKg);
    if (!(age >= 12 && age <= 100)) return alert('Âge invalide', 'Entre un âge entre 12 et 100 ans.');
    if (!(w >= 30 && w <= 250)) return alert('Poids invalide', 'Entre un poids entre 30 et 250 kg.');
    if (!(h >= 120 && h <= 230)) return alert('Taille invalide', 'Entre une taille entre 120 et 230 cm.');
    if (!(tg >= 30 && tg <= 250)) return alert('Objectif invalide', 'Entre un objectif entre 30 et 250 kg.');
    const birth = birthOf(f.birth); if (f.birth.trim() && !birth) return alert('Anniversaire invalide', 'Écris le jour et le mois, par exemple 14/07.');
    const issue = goalIssue({ age, weightKg: w, heightCm: h, targetKg: tg, gainKgPerWeek: gain });
    if (issue) return alert('Objectif à revoir', issue);
    setProfile({ ...profile, sex, age, weightKg: w, heightCm: h, targetKg: tg, activity: act, gainKgPerWeek: gain, about: { ...profile.about, birth } });
    setEditing(false);
  };
  return (
    <Page>
      <Panel>
        <Text style={type.title}>Objectif de poids</Text>
        <WeightRule start={start} now={cur} target={profile.targetKg} />
        <P mute>{kind === 'keep' ? 'Tu gardes ton poids.' : toGo ? `Encore ${fr(Math.abs(left))} kg, environ ${weeks} semaine${weeks > 1 ? 's' : ''} à ${signedRate(profile.gainKgPerWeek)} kg par semaine.` : 'Objectif atteint.'}</P>
        {tr.ratePerWeek != null && <P mute>Rythme réel : {tr.ratePerWeek >= 0 ? '+' : ''}{fr(tr.ratePerWeek, 2)} kg/sem.</P>}
      </Panel>
      <SectionTitle title="Cible quotidienne" />
      <Panel>
        <StatLine items={[{ v: t.kcal.toLocaleString('fr-FR'), l: 'kcal' }, { v: String(t.protein), u: 'g', l: 'Protéines' }, { v: String(t.carbs), u: 'g', l: 'Glucides' }, { v: String(t.fat), u: 'g', l: 'Lipides' }]} />
        <Pressable onPress={() => { hTap(); setMore(!more); }} hitSlop={8}><Text style={{ color: c.accentSoft, fontFamily: font.medium, fontSize: 14 }}>{more ? 'Masquer le calcul' : 'Comment c’est calculé'}</Text></Pressable>
        {more && <>
          <P mute>Métabolisme de base (Mifflin-St Jeor) : {Math.round(bmr(profile))} kcal</P>
          <P mute>Dépense totale avec ton activité : {Math.round(tdee(profile))} kcal</P>
          {kind !== 'keep' && <P mute>{kind === 'loss' ? 'Déficit' : 'Surplus'} pour ton rythme : {surplus(profile) > 0 ? '+' : '−'}{Math.abs(surplus(profile))} kcal par jour</P>}
          {floored(profile) && <P mute>On ne descend pas sous {kcalFloor(profile)} kcal, le minimum conseillé pour ton corps : la perte sera un peu plus lente.</P>}
          <P mute>IMC {fr(bmi)}, {bmiLabel}</P>
        </>}
      </Panel>
      <SectionTitle title="Jours d'entraînement" />
      <Panel>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[{ l: 'Jour de repos', t, hi: false }, { l: "Jour d'entraînement", t: tt, hi: true }].map((x) => (
            <View key={x.l} style={{ flex: 1, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: x.hi ? 'rgba(185,163,255,0.5)' : 'rgba(255,255,255,0.09)', backgroundColor: x.hi ? 'rgba(155,123,255,0.09)' : 'rgba(255,255,255,0.03)' }}>
              <Text style={{ color: x.hi ? c.accentSoft : c.mute, fontFamily: font.semi, fontSize: 11.5 }}>{x.l}</Text>
              <Text style={{ color: c.text, fontFamily: font.num, fontSize: 26, marginTop: 4 }}>{x.t.kcal.toLocaleString('fr-FR')}</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12 }}>kcal</Text>
              <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 13, marginTop: 6, lineHeight: 19 }}>Protéines {x.t.protein} g{'\n'}Glucides {x.t.carbs} g{'\n'}Lipides {x.t.fat} g</Text>
            </View>))}
        </View>
        <SwitchRow label="Adapter mes cibles les jours de séance" sub={`Les jours où une séance est prévue, la cible monte d'environ ${est} kcal (moyenne de tes dernières séances), surtout en glucides.`} value={settings.adaptiveTargets !== false} onChange={(v) => setSettings({ ...settings, adaptiveTargets: v })} />
        <Pressable onPress={() => { hTap(); alert('Pourquoi des cibles différentes ?', `Ta cible de base couvre ta vie de tous les jours (hors sport)${kind === 'keep' ? '' : kind === 'loss' ? ', moins le déficit qui te fait perdre du poids' : ' plus ton surplus pour prendre du poids'}. Une séance dépense environ ${est} kcal : sans les ajouter, tu manques d'énergie et tu récupères moins bien. Les calories en plus sont surtout des glucides, car ce sont eux qui alimentent l'effort. Estimation, pas un avis médical.`); }} hitSlop={8}><Text style={{ color: c.accentSoft, fontFamily: font.medium, fontSize: 14 }}>Pourquoi ?</Text></Pressable>
      </Panel>
      <SectionTitle title="Mes informations" right={!editing ? <Pressable onPress={() => { hTap(); setEditing(true); }} hitSlop={10}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>Modifier</Text></Pressable> : undefined} />
      {!editing ? (
        <ListGroup>
          <ListRow label="Sexe" value={profile.sex === 'male' ? 'Homme' : 'Femme'} />
          <ListRow label="Âge" value={`${profile.age} ans`} />
          <ListRow label="Anniversaire" value={birthText(profile.about?.birth) || 'Non renseigné'} />
          <ListRow label="Taille" value={`${profile.heightCm} cm`} />
          <ListRow label="Poids actuel" value={`${fr(profile.weightKg)} kg`} />
          <ListRow label="Objectif" value={`${fr(profile.targetKg)} kg`} />
          <ListRow label="Activité hors sport" value={ACTIVITY.find(([v]) => v === profile.activity)?.[1] ?? `×${profile.activity}`} />
          <ListRow label="Direction" value={GOAL_NAME[kind]} />
          {kind !== 'keep' && <ListRow label="Rythme" value={`${signedRate(profile.gainKgPerWeek)} kg par semaine`} />}
        </ListGroup>
      ) : (
        <Panel>
          <Label>Sexe</Label>
          <View style={{ flexDirection: 'row' }}><Chip label="Homme" on={sex === 'male'} onPress={() => setSex('male')} /><Chip label="Femme" on={sex === 'female'} onPress={() => setSex('female')} /></View>
          {([['age', 'Âge'], ['weightKg', 'Poids (kg)'], ['heightCm', 'Taille (cm)']] as [keyof typeof f, string][]).map(([k, label]) => (
            <View key={k}><Label>{label}</Label><Input keyboardType="decimal-pad" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /></View>))}
          <Label>Anniversaire (facultatif)</Label><Input keyboardType="numbers-and-punctuation" placeholder="JJ/MM" maxLength={5} value={f.birth} onChangeText={(v) => setF({ ...f, birth: v })} />
          <Label>Niveau d'activité (hors sport)</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{ACTIVITY.map(([v, l]) => <Chip key={v} label={l} on={act === v} onPress={() => setAct(v)} />)}</View>
          <Label>Direction</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{(['loss', 'keep', 'gain'] as const).filter((k) => k !== 'loss' || nk === 'loss' || canLose(draft)).map((k) => <Chip key={k} label={GOAL_NAME[k]} on={nk === k} onPress={() => pickGoal(k)} />)}</View>
          {!canLose(draft) && <P mute>{noLossReason(draft)}</P>}
          {nk !== 'keep' && <>
            <Label>Poids visé (kg)</Label><Input keyboardType="decimal-pad" value={f.targetKg} onChangeText={(v) => setF({ ...f, targetKg: v })} />
            <Label>Rythme</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{pacesFor(nk, draft.weightKg).map(({ rate }) => <Chip key={rate} label={`${signedRate(rate)} kg par semaine`} on={gain === rate} onPress={() => setGain(rate)} />)}</View>
          </>}
          <Button title="Enregistrer" onPress={save} style={{ marginTop: space.sm }} />
          <Button variant="plain" title="Annuler" onPress={() => setEditing(false)} />
        </Panel>)}
    </Page>);
}

// ───────────────────────── Préférences ─────────────────────────
export function ComptePrefs() {
  const { settings, setSettings, profile } = useStore();
  const s = (k: keyof typeof settings) => (v: boolean) => setSettings({ ...settings, [k]: v });
  const mq = settings.mannequin ?? (profile.sex === 'female' ? 'f' : 'h');
  const water = (d: number) => setSettings({ ...settings, waterGoalMl: Math.max(1000, Math.min(6000, settings.waterGoalMl + d)) });
  return (
    <Page>
      <SectionTitle title="Olos" style={{ marginTop: 0 }} />
      <ListGroup>
        <SwitchRow label="Sons" sub="Bruitages et ambiance" value={settings.sounds} onChange={s('sounds')} />
        <SwitchRow label="Ambiance de fond" sub="Musique douce, pluie légère et petits oiseaux. Ne coupe pas ta musique." value={!!settings.ambiance} onChange={s('ambiance')} />
        {settings.ambiance ? <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}><VolumeSlider value={settings.ambianceVolume ?? DEFAULT_AMBIANCE} onChange={(v) => setSettings({ ...settings, ambianceVolume: v })} /></View> : null}
        <SwitchRow label="Suggestions" sub="Idées de repas et conseils discrets" value={settings.aiSuggestions} onChange={s('aiSuggestions')} />
        <SwitchRow label="Olos s'occupe" sub={settings.lightFx ? 'Coupé par les animations allégées' : "Quand tu ne touches pas l'écran, il joue, puis vient voir si tu es là"} value={settings.olosVie !== false} onChange={s('olosVie')} />
      </ListGroup>
      <SectionTitle title="Accueil" />
      <ListGroup>
        {([[true, 'Complet', 'Plan du jour, semaine, nutriments, eau et gadgets à la suite'], [false, 'Simplifié', "L'essentiel du moment, le reste d'un appui"]] as const).map(([v, l, sub]) => {
          const on = (settings.homeFull !== false) === v;
          return (
            <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Accueil ${l.toLowerCase()}. ${sub}`} onPress={() => { hTap(); setSettings({ ...settings, homeFull: v }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <View style={{ flex: 1 }}><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15 }}>{l}</Text><Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 }}>{sub}</Text></View>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: on ? c.accentSoft : 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.accentSoft }} /> : null}</View>
            </Pressable>);
        })}
      </ListGroup>
      <SectionTitle title="Affichage" />
      <ListGroup>
        <View style={{ padding: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15 }}>Mode économe</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2, marginBottom: 8 }}>
            {(settings.perfMode ?? 'auto') === 'auto' ? (perf.auto === undefined ? 'Holmos mesure la fluidité de ton téléphone pendant ses premières minutes.' : perf.auto ? 'Activé : ton téléphone avait du mal.' : 'Désactivé : ton téléphone est assez rapide.') : 'Mêmes animations, plus légères (fluide, mannequins) : pour les téléphones modestes.'}
          </Text>
          <View style={{ flexDirection: 'row' }}>
            {([['auto', 'Auto'], ['on', 'Oui'], ['off', 'Non']] as const).map(([v, l]) => <Chip key={v} label={l} on={(settings.perfMode ?? 'auto') === v} onPress={() => setSettings({ ...settings, perfMode: v })} />)}
          </View>
        </View>
        <SwitchRow label="Animations allégées" sub="Fondus simples, sans fluide ni plantes animées" value={!!settings.lightFx} onChange={s('lightFx')} />
        <SwitchRow label="Intro rapide" sub="Version courte de l'intro au lancement" value={!!settings.quickIntro} onChange={s('quickIntro')} />
      </ListGroup>
      <SectionTitle title="Sport" />
      <ListGroup>
        <View style={{ padding: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15 }}>Mannequin des exercices</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 2 }}>Le corps qui montre chaque mouvement</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {(['h', 'f'] as const).map((x) => {
              const on = mq === x;
              return (
                <Pressable key={x} onPress={() => { hTap(); setSettings({ ...settings, mannequin: x }); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: on ? c.accentSoft : 'rgba(255,255,255,0.1)', backgroundColor: on ? 'rgba(155,123,255,0.12)' : 'transparent' }}>
                  <Mannequin id="curl" size={96} sex={x} />
                  <Text style={{ color: on ? c.text : c.mute, fontFamily: font.semi, fontSize: 13.5 }}>{x === 'h' ? 'Homme' : 'Femme'}</Text>
                </Pressable>);
            })}
          </View>
          <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 15, marginTop: 16 }}>Couleur du muscle travaillé</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
            {MUSCLE_COLORS.map((col) => {
              const on = (settings.muscleColor ?? MUSCLE_COLORS[0]) === col;
              return <Pressable key={col} accessibilityLabel={`Couleur ${col}`} accessibilityState={{ selected: on }} onPress={() => { hTap(); setSettings({ ...settings, muscleColor: col }); }}
                style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: col, borderWidth: on ? 3 : 0, borderColor: '#fff' }} />;
            })}
          </View>
        </View>
        <SwitchRow label="Vignettes animées" sub="Les mannequins visibles bougent dans la bibliothèque" value={settings.animThumbs !== false} onChange={(v) => setSettings({ ...settings, animThumbs: v })} />
      </ListGroup>
      <SectionTitle title="Hydratation" />
      <ListGroup>
        <ListRow icon="drop" iconColor={c.cyan} label="Objectif d'eau" sub={`${fr(settings.waterGoalMl / 1000, 2).replace(/,?0+$/, '')} L par jour`}
          right={<View style={{ flexDirection: 'row' }}><Chip label="−" onPress={() => water(-250)} /><Chip label="+" onPress={() => water(250)} /></View>} />
      </ListGroup>
    </Page>);
}

export function CompteSante() { return <Page><HealthCard /></Page>; }

// ───────────────────────── Données ─────────────────────────
export function CompteSync({ navigation }: any) {
  const { settings, setSettings } = useStore();
  const account = useAccountInfo();
  const [busy, setBusy] = useState(false);
  const pending = usePendingSync(), last = useLastSync();
  const go = async () => {
    setBusy(true);
    try {
      if (!(await linkAccount())) { setBusy(false); return; }
      await syncNow(); }
    catch (e) { alert('Synchronisation impossible', /hors-ligne|fetch|network/i.test(String((e as any)?.message)) ? 'Pas de connexion internet. Tes données sont gardées et partiront dès le retour du réseau.' : 'Réessaie dans un instant.'); }
    setBusy(false);
  };
  /** Activer la sauvegarde envoie tout de suite l'historique, pas seulement les prochaines modifications. */
  const toggle = async (v: boolean) => { setSettings((p) => ({ ...p, cloudBackup: v })); if (v) { await go(); setSettings((p) => ({ ...p, cloudBackup: true })); } };
  const stamp = (t: number) => { const d = new Date(t), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `Aujourd'hui à ${h}` : `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${h}`; };
  if (HAS_BACKEND && !account) return <Page><EmptyState still="phones" title="Sauvegarde désactivée" body="Connecte-toi pour sauvegarder tes données et les retrouver sur un autre téléphone." action="Se connecter" onAction={() => navigation.navigate('Connexion')} /></Page>;
  return (
    <Page>
      <ListGroup>
        <SwitchRow label="Sauvegarde automatique" sub="Après chaque modification" value={settings.cloudBackup} onChange={toggle} />
        <ListRow label="Dernière sauvegarde" value={last ? stamp(last) : 'Aucune'} />
        {last && pending ? <ListRow label="Modifications à envoyer" value={String(pending)} /> : null}
      </ListGroup>
      <Button variant="secondary" loading={busy} title="Sauvegarder maintenant" onPress={go} style={{ marginTop: space.lg }} />
      <P mute style={{ marginTop: space.md }}>Repas, séances, exercices créés, pesées, mesures, sommeil et réglages sont sauvegardés. Les photos de ton corps restent uniquement sur ce téléphone.</P>
    </Page>);
}

export function CompteExport() {
  const { meals, weighIns, sessions } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const day = new Date().toISOString().slice(0, 10);
  const run = async (id: string, name: string, mime: string, make: () => string | Promise<string>) => {
    setBusy(id);
    try {
      const r = await saveFile(name, mime, await make());
      if (r === 'saved') alert('Fichier enregistré', `${name} est dans le dossier choisi.`);
    } catch { alert('Export impossible', 'Réessaie, ou choisis un autre dossier.'); }
    setBusy(null);
  };
  const Item = ({ id, label, sub, onPress }: { id: string; label: string; sub: string; onPress: () => void }) => (
    <ListRow icon="download" label={label} sub={sub} onPress={busy ? undefined : onPress} right={busy === id ? <Text style={type.footnote}>…</Text> : undefined} />);
  return (
    <Page>
      <P mute style={{ marginBottom: space.md, marginHorizontal: space.xs }}>Les fichiers CSV s'ouvrent dans Excel, Google Sheets ou Numbers. Le fichier complet contient toutes tes données Holmos.</P>
      <ListGroup>
        <Item id="m" label="Journal des repas" sub={`CSV, ${meals.length} aliment${meals.length > 1 ? 's' : ''}`} onPress={() => run('m', `holmos-repas-${day}.csv`, 'text/csv', () => mealsCsv(meals))} />
        <Item id="w" label="Pesées" sub={`CSV, ${weighIns.length} pesée${weighIns.length > 1 ? 's' : ''}`} onPress={() => run('w', `holmos-poids-${day}.csv`, 'text/csv', () => weightCsv(weighIns))} />
        <Item id="s" label="Séances de musculation" sub={`CSV, ${sessions.length} séance${sessions.length > 1 ? 's' : ''}`} onPress={() => run('s', `holmos-seances-${day}.csv`, 'text/csv', () => sessionsCsv(sessions))} />
        <Item id="a" label="Toutes mes données" sub="JSON, profil, journal, sport, réglages" onPress={() => run('a', `holmos-donnees-${day}.json`, 'application/json', allJson)} />
      </ListGroup>
      <P mute style={{ marginTop: space.md, marginHorizontal: space.xs }}>Les photos de ton corps ne sont pas incluses : elles restent sur ce téléphone.</P>
    </Page>);
}

export function CompteSuppr({ navigation }: any) {
  const account = useAccountInfo();
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = txt.trim().toUpperCase() === 'SUPPRIMER';
  const go = () => alert('Supprimer définitivement ?', 'Ton compte et ta sauvegarde seront effacés. Cette action est irréversible.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: async () => {
      setBusy(true);
      try { await deleteAccount(); alert('Compte supprimé', 'Ton compte et ta sauvegarde ont été effacés. Tes données restent sur ce téléphone tant que l\'app est installée.'); navigation.popToTop(); }
      catch (e: any) { alert('Suppression impossible', String(e?.message ?? '')); }
      setBusy(false);
    } },
  ]);
  if (!account) return <Page><EmptyState still="phones" title="Aucun compte connecté" body="Sans compte, tes données ne sont que sur ce téléphone : désinstalle l'app pour tout effacer." /></Page>;
  return (
    <Page>
      <Panel>
        <Text style={type.title}>Ce qui sera supprimé</Text>
        <P mute>Ton compte ({account.email}), ta sauvegarde en ligne (profil, journal, pesées, séances, réglages) et ton historique d'utilisation d'Olos.</P>
        <P mute>Les données de ce téléphone restent tant que l'app est installée. Pense à exporter tes données avant si tu veux les garder.</P>
      </Panel>
      <Button variant="secondary" icon="download" title="Exporter mes données d'abord" onPress={() => navigation.navigate('CompteExport')} style={{ marginTop: space.md }} />
      <SectionTitle title="Confirmation" />
      <Panel>
        <P mute>Écris SUPPRIMER pour confirmer.</P>
        <TextInput value={txt} onChangeText={setTxt} autoCapitalize="characters" autoCorrect={false} placeholder="SUPPRIMER" placeholderTextColor="#5E5A6E"
          style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: ok ? 'rgba(240,138,108,0.6)' : 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.04)', color: c.text, fontFamily: font.semi, fontSize: 16, paddingHorizontal: 14 }} />
        <Button variant="destructive" disabled={!ok} loading={busy} title="Supprimer mon compte" onPress={go} style={{ marginTop: space.sm }} />
      </Panel>
    </Page>);
}

// ───────────────────────── Aide ─────────────────────────
const FAQ: [string, string][] = [
  ['Comment sont calculés mes objectifs ?', 'Ton métabolisme de base (formule de Mifflin-St Jeor) est multiplié par ton niveau d\'activité, puis on ajoute un surplus pour prendre du poids, ou on retire un déficit pour en perdre. Le détail est dans Mon compte, Mon plan.'],
  ['Pourquoi Olos ou l\'analyse photo ne répondent pas ?', 'Il faut un compte connecté et internet. Olos a une limite de 60 messages et 5 photos par jour : elle se remet à zéro à minuit.'],
  ['L\'analyse photo s\'est trompée', 'Touche l\'aliment pour corriger la portion ou le remplacer. Les estimations par photo peuvent varier de 10 à 30 %.'],
  ['Comment changer mes créneaux de repas ?', 'Dans le Journal, appuie longuement sur le nom d\'un repas pour le renommer, le déplacer ou le supprimer.'],
  ['Comment fonctionne le repos entre les séries ?', 'Il démarre quand tu valides une série. Une alarme sonne et le téléphone vibre à la fin, même si tu quittes la page.'],
  ['Comment récupérer mes données sur un autre téléphone ?', 'Connecte-toi avec le même compte : ta sauvegarde est récupérée automatiquement.'],
  ['La musique n\'affiche pas le titre', 'Autorise l\'accès aux notifications pour Holmos quand l\'app te le propose : c\'est ce qui permet de lire le titre en cours.'],
];
export function CompteAide() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Page>
      <ListGroup>
        {FAQ.map(([q, a], i) => (
          <Pressable key={q} onPress={() => { hTap(); setOpen(open === i ? null : i); }} style={{ paddingHorizontal: space.lg, paddingVertical: 14, gap: 6 }}>
            <Text style={[type.callout, { fontSize: 15, color: c.text }]}>{q.replace(' ?', '\u00a0?')}</Text>
            {open === i && <Text style={[type.footnote, { fontSize: 14, lineHeight: 20 }]}>{a}</Text>}
          </Pressable>))}
      </ListGroup>
      <Button variant="secondary" icon="mail" title="Contacter le support" onPress={() => mailSupport('Question sur Holmos')} style={{ marginTop: space.lg }} />
    </Page>);
}
export const mailSupport = (subject: string, body = '') => {
  const info = `\n\n---\nHolmos ${APP_VERSION}, ${Updates.updateId ? `mise à jour ${String(Updates.updateId).slice(0, 8)}` : 'version intégrée'}`;
  Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + info)}`).catch(() => alert('Aucune app de messagerie', `Écris-nous à ${SUPPORT_EMAIL}.`));
};

// ───────────────────────── Textes légaux ─────────────────────────
export function CompteDoc({ route }: any) {
  const doc = LEGAL[(route?.params?.id as LegalId) ?? 'privacy'];
  const blocks = doc.body.split(/\n\s*\n/);
  return (
    <Page>
      <Text style={[type.display, { marginBottom: space.md }]}>{doc.title}</Text>
      {blocks.map((b, i) => (
        <View key={i} style={{ marginBottom: space.md, gap: 6 }}>
          {b.split('\n').map((l, j) => l.startsWith('## ')
            ? <Text key={j} accessibilityRole="header" style={[type.headline, { marginTop: space.sm }]}>{l.slice(3)}</Text>
            : l.startsWith('- ')
              ? <View key={j} style={{ flexDirection: 'row', gap: 8 }}><Text style={[type.body, { color: c.mute }]}>•</Text><Text style={[type.body, { flex: 1, color: '#D6D2E2', lineHeight: 22 }]}>{l.slice(2)}</Text></View>
              : <Text key={j} style={[type.body, { color: '#D6D2E2', lineHeight: 22 }]}>{l}</Text>)}
        </View>))}
    </Page>);
}

// ───────────────────────── Outils développeur (cachés) ─────────────────────────
const SCENES: [Scene, string][] = [['veille', 'tu es toujours là ?'], ['luciole', 'la luciole'], ['eternue', "l'éternuement"], ['equilibre', "l'équilibre"], ['flamme', 'il court après sa flamme'], ['gourmand', 'gourmand'], ['reflet', 'son reflet'], ['record', 'record battu'], ['serie', 'sept jours de suite'], ['retour', 'retour après une pause'], ['souvenir', 'un souvenir'], ['noel', 'Noël'], ['anniversaire', 'anniversaire'], ['mois', 'un mois ensemble'], ['soir', 'rituel du soir'], ['seance', 'question sur la séance'], ['mot', 'mot de la semaine'],
  ['lever', 'réveil'], ['matin', 'bonjour'], ['midi', 'midi'], ['pause', "pause de l'après-midi"], ['determine', 'déterminé, avant la séance'], ['fatigue', 'fatigué, le soir'], ['nuit', 'la nuit'], ['fier', 'fier'], ['inquiet', 'inquiet'], ['detendu', 'détendu'], ['complice', 'complice'], ['plat', 'assiette colorée'], ['boude', 'petit-déjeuner sauté'], ['derniere', '« dernière série »']];
/** Textes d'exemple pour voir chaque scène sans attendre le bon jour. */
const EXEMPLE: Partial<Record<Scene, Args>> = {
  record: { kg: 80, was: 77.5, name: 'Développé couché' }, souvenir: { icone: 'barre', text: 'Développé couché : tu te rappelles tes 60 kg ? Tu en es à 80 kg.' }, seance: { kg: 77.5, name: 'Développé couché', suites: [{ kg: 80, text: 'Alors on monte. 80 kg la prochaine fois.' }, { kg: null, text: 'Parfait, on continue sur cette lancée.' }, { kg: 75, text: '75 kg la prochaine fois. On assure la technique, le reste revient vite.' }] },
  mot: { lignes: ['Ta semaine, en deux mots :', 'Quatre séances, le compte y est.', 'Tes protéines sont bien tenues.', 'Ton poids monte, au bon rythme.', 'La semaine prochaine,', 'on soigne le sommeil.'] },
  lever: { text: 'Bonjour. Deux minutes, je m\'allume.' }, matin: { text: 'Bonjour. Le petit-déjeuner nous attend.' }, midi: { text: 'Midi. Il te reste 90 g de protéines, on s\'en occupe.' }, pause: { text: 'Un verre d\'eau, et je te laisse tranquille.' }, determine: { text: 'Bientôt la séance. Je m\'échauffe déjà.' }, fatigue: { text: 'Je baisse la lumière. Tu devrais aussi.' }, nuit: { text: 'Hm, il est tard. Tu dors, je dors, et on progresse tous les deux.' },
  fier: { text: 'Ta semaine de séances est complète.' }, inquiet: { text: 'Trois nuits courtes de suite. On garde la séance, on baisse un peu les charges ?' }, detendu: { text: 'Jour de repos. C\'est aussi là que le muscle se construit.' }, complice: { text: 'Encore des œufs ? Je n\'ai rien vu.' }, derniere: { text: 'Vingt-deux séries aujourd\'hui.' },
};
export function CompteDev({ navigation }: any) {
  const { settings, setSettings } = useStore();
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [cfg, setCfg] = useState({ url: '', anon: '' });
  useEffect(() => { getApiKey().then((k) => setHasKey(!!k)); }, []);
  return (
    <Page>
      <ListGroup>
        <SwitchRow label="Mesure de fluidité" sub="Images par seconde et à-coups en haut de l'écran" value={!!settings.perfHud} onChange={(v) => setSettings({ ...settings, perfHud: v })} />
        {settings.perfHud ? <>
          <SwitchRow label="Test : Olos immobile" sub="Coupe son animation. Regarde si la mesure monte." value={!!settings.diagOlos} onChange={(v) => setSettings({ ...settings, diagOlos: v })} />
          <SwitchRow label="Test : sans décors de fond" sub="Retire feuillages et décors (change de page pour voir)" value={!!settings.diagDecor} onChange={(v) => setSettings({ ...settings, diagDecor: v })} />
          <SwitchRow label="Test : sans effet de lumière" sub="Coupe le fluide d'énergie au changement de page" value={!!settings.diagFx} onChange={(v) => setSettings({ ...settings, diagFx: v })} />
          <SwitchRow label="Test : sans images de fond" sub="Retire fond, décors et grandes images (relance l'app)" value={!!settings.diagImages} onChange={(v) => setSettings({ ...settings, diagImages: v })} />
          <SwitchRow label="Test : sans halo plein écran" sub="Retire le fluide posé derrière la page (relance l'app)" value={!!settings.diagToiles} onChange={(v) => setSettings({ ...settings, diagToiles: v })} />
        </> : null}
        <ListRow label="Test de défilement automatique" sub="Le Journal défile tout seul pendant 45 s, puis les résultats s'affichent : envoie la capture" onPress={() => { navigation.navigate('Tabs', { screen: 'Journal', params: { view: 'journal', at: Date.now() } }); startBench(); }} />
        <ListRow label="Fluidité de l'intro" sub={introReport()} />
        {SCENES.map(([id, l]) => <ListRow key={id} label={`Olos : ${l}`} onPress={() => playScene(id, EXEMPLE[id] ?? (id === 'gourmand' ? { text: treatLine(Date.now() % 6, false) } : {}))} />)}
        <ListRow label="Fluidité des scènes d'Olos" sub={vieReport()} />
        <ListRow label="Tester le bilan hebdo" sub="Aperçu sur les 7 derniers jours" onPress={() => navigation.navigate('BilanHebdo', { test: true })} />
        <ListRow label="Refaire le questionnaire de départ" onPress={() => alert('Refaire le questionnaire ?', 'Tes données sont conservées.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: () => setSettings({ ...settings, onboarded: false }) }])} />
        <ListRow label="Revoir la présentation d'Olos" onPress={() => setSettings({ ...settings, olosPresented: false })} />
      </ListGroup>
      {!HAS_BACKEND && <>
        <SectionTitle title="Serveur personnel" />
        <Panel>
          <Input placeholder="URL du projet Supabase" autoCapitalize="none" value={cfg.url} onChangeText={(v) => setCfg({ ...cfg, url: v })} />
          <Input placeholder="Clé anon" autoCapitalize="none" secureTextEntry value={cfg.anon} onChangeText={(v) => setCfg({ ...cfg, anon: v })} />
          <Button variant="secondary" title="Enregistrer" onPress={async () => { await saveConfig(cfg.url, cfg.anon); alert('Configuration enregistrée'); }} />
          <P mute>{hasKey ? 'Une clé Claude est enregistrée.' : 'Clé Claude (facultative, reste sur le téléphone).'}</P>
          <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" autoCorrect={false} value={key} onChangeText={setKey} />
          <Button variant="secondary" title="Enregistrer la clé" onPress={async () => { await setApiKey(key); setKey(''); setHasKey(!!key.trim()); }} />
        </Panel>
      </>}
    </Page>);
}
