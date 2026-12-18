import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Updates from 'expo-updates';
import { checkForUpdate, useUpdateState, updateSummary, STATE_LABEL } from '../updates';
import { getApiKey, setApiKey } from '../services/secrets';
import { CIQUAL_ATTRIBUTION } from '../data/ciqual';
import { saveConfig, signOut, syncNow, useAccountInfo, useSignedIn } from '../services/cloud';
import { useStore } from '../store';
import { bmr, dailyTargets, surplus, tdee } from '../lib/nutrition';
import { streak, weightTrend } from '../lib/progress';
import { HealthCard } from '../services/useHealthSync';
import { HAS_BACKEND } from '../config';
import { Icon, IconName } from '../icons';
import { hTap } from '../haptics';
import { Btn, Card, Chip, Input, Label, T, Tile, c, font } from '../ui';

const VERSION: string = (() => { try { return require('../../app.json').expo.version; } catch { return ''; } })();
const ACTIVITY: [number, string][] = [[1.2, 'Sédentaire'], [1.375, 'Léger'], [1.5, 'Actif'], [1.65, 'Très actif']];
const PACE = [0.25, 0.5, 0.75];
const num = (v: string) => parseFloat(v.replace(',', '.'));

/** Titre de section : pastille d'icône lumineuse + libellé. */
const Section = ({ icon, title, color = c.accentSoft, right }: { icon: IconName; title: string; color?: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 }}>
    <View style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}22`, borderWidth: 1, borderColor: `${color}55` }}>
      <Icon name={icon} size={17} color={color} glow />
    </View>
    <Text style={{ flex: 1, color: c.text, fontFamily: font.bold, fontSize: 17, letterSpacing: -0.3 }}>{title}</Text>
    {right}
  </View>);

/** Ligne de réglage avec interrupteur. */
const Row = ({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 12 }}>
    <View style={{ flex: 1 }}><T>{label}</T>{!!sub && <T mute size={12}>{sub}</T>}</View>
    <Switch value={value} onValueChange={(v) => { hTap(); onChange(v); }} trackColor={{ false: 'rgba(255,255,255,0.12)', true: `${c.accent}99` }} thumbColor={value ? c.accentSoft : '#B8B5CC'} />
  </View>);

/** Ligne de navigation / d'action. */
const Link = ({ icon, label, sub, onPress, color = c.accentSoft }: { icon: IconName; label: string; sub?: string; onPress: () => void; color?: string }) => (
  <Pressable onPress={() => { hTap(); onPress(); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 }}>
    <Icon name={icon} size={20} color={color} />
    <View style={{ flex: 1 }}><T>{label}</T>{!!sub && <T mute size={12}>{sub}</T>}</View>
    <Icon name="chevron" size={16} color={c.mute} />
  </Pressable>);

const Sep = () => <View style={{ height: 1, backgroundColor: c.border, marginVertical: 2 }} />;

export default function ProfileScreen() {
  const nav = useNavigation<any>();
  const { profile, setProfile, settings, setSettings, weighIns, meals, sessions, badges } = useStore();
  const signedIn = useSignedIn();
  const account = useAccountInfo();
  const upd = useUpdateState();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const [f, setF] = useState({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg) });
  const [sex, setSex] = useState(profile.sex);
  const [act, setAct] = useState(profile.activity);
  const [gain, setGain] = useState(profile.gainKgPerWeek);
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [cfg, setCfg] = useState({ url: '', anon: '' });
  useEffect(() => { getApiKey().then((k) => setHasKey(!!k)); }, []);
  useEffect(() => { if (!editing) { setF({ age: String(profile.age), weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), targetKg: String(profile.targetKg) }); setSex(profile.sex); setAct(profile.activity); setGain(profile.gainKgPerWeek); } }, [profile, editing]);

  const t = dailyTargets(profile);
  const tr = useMemo(() => weightTrend(weighIns), [weighIns]);
  const cur = tr.latest ?? profile.weightKg;
  const start = tr.series.length ? tr.series[0].w : profile.weightKg;
  const span = profile.targetKg - start;
  const pct = span ? Math.max(0, Math.min(1, (cur - start) / span)) : cur >= profile.targetKg ? 1 : 0;
  const left = profile.targetKg - cur;
  const weeks = profile.gainKgPerWeek > 0 && left > 0 ? Math.ceil(left / profile.gainKgPerWeek) : 0;
  const bmi = cur / Math.pow(profile.heightCm / 100, 2);
  const bmiLabel = bmi < 18.5 ? 'Maigreur' : bmi < 25 ? 'Corpulence normale' : bmi < 30 ? 'Surpoids' : 'Obésité';
  const st = useMemo(() => streak(meals, profile), [meals, profile]);
  const name = account?.username || profile.about?.name || account?.email.split('@')[0] || '';
  const since = account?.since ? new Date(account.since).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';

  const save = () => {
    const age = Math.round(num(f.age)), w = num(f.weightKg), h = num(f.heightCm), tg = num(f.targetKg);
    if (!(age >= 12 && age <= 100)) return Alert.alert('Profil', 'Âge : entre 12 et 100 ans.');
    if (!(w >= 30 && w <= 250)) return Alert.alert('Profil', 'Poids : entre 30 et 250 kg.');
    if (!(h >= 120 && h <= 230)) return Alert.alert('Profil', 'Taille : entre 120 et 230 cm.');
    if (!(tg >= 30 && tg <= 250)) return Alert.alert('Profil', 'Objectif : entre 30 et 250 kg.');
    setProfile({ ...profile, sex, age, weightKg: w, heightCm: h, targetKg: tg, activity: act, gainKgPerWeek: gain });
    setEditing(false);
  };
  const run = async (fn: () => Promise<string | void>) => { setBusy(true); try { const m = await fn(); if (m) Alert.alert('Compte', m); } catch (e: any) { Alert.alert('Compte', e.message); } setBusy(false); };
  const logout = () => Alert.alert('Se déconnecter ?', 'Tes données restent sur ce téléphone. Olos ne sera plus disponible tant que tu ne te reconnectes pas.', [
    { text: 'Annuler', style: 'cancel' }, { text: 'Se déconnecter', style: 'destructive', onPress: () => run(signOut) }]);
  const notif = (k: keyof typeof settings.notifications) => (v: boolean) => setSettings({ ...settings, notifications: { ...settings.notifications, [k]: v } });
  const ready = upd.state === 'ready';

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 60 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {/* ───── Carte d'identité ───── */}
      <Card glow accent={c.accent} pad={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.accentSoft, shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, overflow: 'hidden' }}>
            <LinearGradient colors={['#4C1D95', '#7C3AED', '#22D3EE55']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            {name ? <Text style={{ color: '#fff', fontFamily: font.bold, fontSize: 30 }}>{name.charAt(0).toUpperCase()}</Text> : <Icon name="user" size={32} color="#fff" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: c.text, fontFamily: font.bold, fontSize: 22, letterSpacing: -0.4 }}>{name || 'Invité'}</Text>
            {!!account?.email && <Text numberOfLines={1} style={{ color: c.mute, fontFamily: font.regular, fontSize: 13 }}>{account.email}</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: account ? c.ok : c.warn, shadowColor: account ? c.ok : c.warn, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} />
              <T size={12} color={account ? c.ok : c.warn}>{account ? `Connecté${since ? ` · depuis ${since}` : ''}` : HAS_BACKEND ? 'Non connecté' : 'Mode local'}</T>
            </View>
          </View>
        </View>
        {HAS_BACKEND && signedIn === false && (
          <View style={{ marginTop: 12 }}>
            <T mute size={13}>Crée un compte gratuit pour parler à Olos, analyser tes repas en photo et sauvegarder tes données.</T>
            <Btn title="Se connecter ou créer un compte" onPress={() => nav.navigate('Connexion')} />
          </View>)}
      </Card>

      {/* ───── Chiffres clés ───── */}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        <Tile label="Poids" value={`${cur.toFixed(1)} kg`} color={c.cyan} />
        <Tile label="Objectif" value={`${profile.targetKg} kg`} color={c.accentSoft} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Tile label="Série" value={`${st} j`} color={c.orange} icon={<Icon name="flame" size={13} color={c.orange} />} />
        <Tile label="Séances" value={String(sessions.length)} color={c.mint} />
        <Tile label="Badges" value={String(badges.length)} color={c.amber} icon={<Icon name="trophy" size={13} color={c.amber} />} />
      </View>

      {/* ───── Objectif ───── */}
      <Card accent={c.cyan}>
        <Section icon="target" title="Ma prise de masse" color={c.cyan} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T mute size={12}>{start.toFixed(1)} kg</T><T bold size={13}>{Math.round(pct * 100)} %</T><T mute size={12}>{profile.targetKg} kg</T></View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 6, overflow: 'hidden' }}>
          <LinearGradient colors={[`${c.cyan}99`, c.accentSoft]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 8, width: `${Math.max(2, pct * 100)}%`, borderRadius: 4 }} />
        </View>
        <T mute size={13}>{left > 0 ? `Encore ${left.toFixed(1)} kg${weeks ? ` · environ ${weeks} semaine${weeks > 1 ? 's' : ''} à +${profile.gainKgPerWeek} kg/sem` : ''}.` : 'Objectif atteint. Bravo.'}</T>
        {tr.ratePerWeek != null && <T mute size={13}>Rythme réel : {tr.ratePerWeek >= 0 ? '+' : ''}{tr.ratePerWeek.toFixed(2)} kg/sem.</T>}
        <View style={{ height: 10 }} />
        <Label>Cible quotidienne</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Tile label="Kcal" value={String(t.kcal)} color={c.accentSoft} />
          <Tile label="Prot." value={`${t.protein} g`} color={c.p} />
          <Tile label="Gluc." value={`${t.carbs} g`} color={c.g} />
          <Tile label="Lip." value={`${t.fat} g`} color={c.l} />
        </View>
        <Pressable onPress={() => setMore(!more)} style={{ paddingTop: 10 }}><T color={c.accentSoft} size={13}>{more ? 'Masquer le détail du calcul' : 'Voir le détail du calcul'}</T></Pressable>
        {more && <View style={{ marginTop: 4 }}>
          <T mute size={13}>IMC {bmi.toFixed(1)} · {bmiLabel}</T>
          <T mute size={13}>Métabolisme de base : {Math.round(bmr(profile))} kcal</T>
          <T mute size={13}>Dépense totale (TDEE) : {Math.round(tdee(profile))} kcal</T>
          <T mute size={13}>Surplus visé : +{surplus(profile)} kcal/j</T>
        </View>}
      </Card>

      {/* ───── Mes informations ───── */}
      <Card>
        <Section icon="edit" title="Mes informations" right={!editing ? <Pressable onPress={() => setEditing(true)} hitSlop={10}><T color={c.accentSoft} bold size={13}>Modifier</T></Pressable> : undefined} />
        {!editing ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {([['Sexe', profile.sex === 'male' ? 'Homme' : 'Femme'], ['Âge', `${profile.age} ans`], ['Taille', `${profile.heightCm} cm`], ['Poids', `${profile.weightKg} kg`],
              ['Activité', ACTIVITY.find(([v]) => v === profile.activity)?.[1] ?? `×${profile.activity}`], ['Rythme', `+${profile.gainKgPerWeek} kg/sem`]] as [string, string][]).map(([k, v]) => (
              <View key={k} style={{ width: '50%', paddingVertical: 6 }}><Label>{k}</Label><T bold>{v}</T></View>))}
          </View>
        ) : (
          <View>
            <Label>Sexe</Label>
            <View style={{ flexDirection: 'row' }}><Chip label="Homme" on={sex === 'male'} onPress={() => setSex('male')} /><Chip label="Femme" on={sex === 'female'} onPress={() => setSex('female')} /></View>
            {([['age', 'Âge'], ['weightKg', 'Poids (kg)'], ['heightCm', 'Taille (cm)'], ['targetKg', 'Objectif (kg)']] as [keyof typeof f, string][]).map(([k, label]) => (
              <View key={k}><Label>{label}</Label><Input keyboardType="decimal-pad" value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} /></View>))}
            <Label>Niveau d'activité (hors sport)</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{ACTIVITY.map(([v, l]) => <Chip key={v} label={l} on={act === v} onPress={() => setAct(v)} />)}</View>
            <Label>Rythme de prise</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{PACE.map((v) => <Chip key={v} label={`+${v} kg/sem`} on={gain === v} onPress={() => setGain(v)} />)}</View>
            <Btn title="Enregistrer" onPress={save} />
            <Btn ghost small title="Annuler" onPress={() => setEditing(false)} />
          </View>)}
      </Card>

      {/* ───── Préférences ───── */}
      <Card accent={c.mint}>
        <Section icon="settings" title="Préférences" color={c.mint} />
        <Row label="Sons d'Olos" sub="Bruitages et ambiance" value={settings.sounds} onChange={(v) => setSettings({ ...settings, sounds: v })} />
        <Row label="Suggestions d'Olos" sub="Idées de repas et conseils discrets" value={settings.aiSuggestions} onChange={(v) => setSettings({ ...settings, aiSuggestions: v })} />
        <Sep />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 }}>
          <Icon name="drop" size={20} color={c.cyan} />
          <View style={{ flex: 1 }}><T>Objectif d'eau</T><T mute size={12}>{(settings.waterGoalMl / 1000).toFixed(2).replace(/\.?0+$/, '')} L par jour</T></View>
          <Chip label="−" onPress={() => setSettings({ ...settings, waterGoalMl: Math.max(1000, settings.waterGoalMl - 250) })} />
          <Chip label="+" onPress={() => setSettings({ ...settings, waterGoalMl: Math.min(6000, settings.waterGoalMl + 250) })} />
        </View>
        <Sep />
        <Label>Notifications</Label>
        <Row label="Repas oublié" value={settings.notifications.missedMeal} onChange={notif('missedMeal')} />
        <Row label="Calories en retard" value={settings.notifications.calorieBehind} onChange={notif('calorieBehind')} />
        <Row label="Compléments" value={settings.notifications.supplements} onChange={notif('supplements')} />
        <Row label="Récap du soir" value={settings.notifications.dailyRecap} onChange={notif('dailyRecap')} />
      </Card>

      {/* ───── Raccourcis ───── */}
      <Card>
        <Section icon="grid" title="Mon espace" />
        <Link icon="pill" label="Compléments" sub="Prises, rappels et boutique" onPress={() => nav.navigate('SportSuppl')} />
        <Sep />
        <Link icon="scale" label="Poids et mensurations" onPress={() => nav.navigate('ProgPoids')} />
        <Sep />
        <Link icon="sparkle" label="Parler à Olos" onPress={() => nav.navigate('Olos')} />
      </Card>

      {/* ───── Santé ───── */}
      <HealthCard />

      {/* ───── Données et sauvegarde ───── */}
      <Card accent={c.indigo}>
        <Section icon="lock" title="Données et sauvegarde" color={c.indigo} />
        {HAS_BACKEND && !account ? <T mute size={13}>Connecte-toi pour sauvegarder tes données dans le cloud et les retrouver sur un autre téléphone.</T> : <>
          {!HAS_BACKEND && <>
            <T mute size={13}>Optionnel : crée un projet Supabase, exécute docs/supabase.sql, puis colle l'URL et la clé « anon ».</T>
            <Input placeholder="URL du projet" autoCapitalize="none" value={cfg.url} onChangeText={(v) => setCfg({ ...cfg, url: v })} />
            <Input placeholder="Clé anon" autoCapitalize="none" secureTextEntry value={cfg.anon} onChangeText={(v) => setCfg({ ...cfg, anon: v })} />
            <Btn ghost small title="Enregistrer la configuration" onPress={() => run(async () => { await saveConfig(cfg.url, cfg.anon); return 'Configuration enregistrée.'; })} />
            {!account && <Btn ghost small title="Se connecter" onPress={() => nav.navigate('Connexion')} />}
          </>}
          <Row label="Sauvegarde automatique" sub="Envoie tes données après chaque modification" value={settings.cloudBackup} onChange={(v) => setSettings({ ...settings, cloudBackup: v })} />
          <Btn ghost title={busy ? 'Synchronisation…' : 'Synchroniser maintenant'} onPress={() => run(async () => `${await syncNow()} jeu(x) de données récupéré(s).`)} />
        </>}
        {!HAS_BACKEND && <>
          <Sep />
          <T mute size={13}>{hasKey ? 'Une clé Claude est enregistrée (trousseau sécurisé).' : 'Colle ta clé Claude pour activer l’analyse photo. Elle reste sur ton téléphone.'}</T>
          <Input placeholder="sk-ant-..." secureTextEntry autoCapitalize="none" autoCorrect={false} value={key} onChangeText={setKey} />
          <Btn ghost small title="Enregistrer la clé" onPress={async () => { await setApiKey(key); setKey(''); setHasKey(!!key.trim()); Alert.alert('Clé', key.trim() ? 'Clé enregistrée.' : 'Clé supprimée.'); }} />
        </>}
        <Sep />
        <Link icon="play" label="Refaire la présentation de départ" sub="Reprendre le questionnaire d'Olos" onPress={() => Alert.alert('Refaire le questionnaire ?', 'Tes données sont conservées.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Continuer', onPress: () => setSettings({ ...settings, onboarded: false }) }])} />
      </Card>

      {/* ───── À propos ───── */}
      <Card>
        <Section icon="bulb" title="À propos" right={<T mute size={12}>{VERSION ? `v${VERSION}` : ''}</T>} />
        <T bold>Holmos · Olos, ton coach</T>
        <T mute size={11}>{updateSummary()}</T>
        {!!(STATE_LABEL[upd.state] || upd.detail) && <T mute size={12}>{STATE_LABEL[upd.state]} {upd.detail}</T>}
        <Btn ghost title={ready ? 'Redémarrer pour appliquer' : upd.state === 'checking' || upd.state === 'downloading' ? 'Recherche en cours…' : 'Vérifier les mises à jour'} onPress={() => (ready ? Updates.reloadAsync() : checkForUpdate())} />
        <View style={{ height: 6 }} />
        <T mute size={11}>{CIQUAL_ATTRIBUTION} (licence ouverte Etalab 2.0).</T>
        <T mute size={11}>Données produits : Open Food Facts (openfoodfacts.org), base collaborative sous licence ODbL ; contenus sous licence DbCL.</T>
        <T mute size={11}>Valeurs MET : Compendium of Physical Activities. Les valeurs des chaînes de restauration sont approximatives.</T>
      </Card>

      {!!account && <Btn ghost title="Se déconnecter" onPress={logout} />}
    </ScrollView>
  );
}
