import React, { useMemo, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useHeaderHeight } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';
import * as Updates from 'expo-updates';
import { KScroll as ScrollView } from '../keyboard';
import { checkForUpdate, updateLine, useUpdateState } from '../updates';
import { flushPending, signOut, useAccountInfo, useSignedIn, usePendingSync } from '../services/cloud';
import { useStore } from '../store';
import { dailyTargets } from '../lib/nutrition';
import { weightTrend } from '../lib/progress';
import { HAS_BACKEND } from '../config';
import { c } from '../ui';
import { Button, ListGroup, ListRow, SectionTitle, alert, space, surface, type } from '../kit';
import { PAGE_END } from '../lib/pageEnd';
import { APP_VERSION } from '../version';
import { estSessionKcal } from '../lib/plan';
import { useStagePerch } from '../orb/StageOlos';
import { CompteHero, PlanCard } from './account/Hero';
import { mailSupport } from './account/Pages';

const fr = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

/** Mon compte : Olos sous sa cloche, ton plan en chiffres, puis des groupes de réglages (chaque ligne ouvre sa page). */
export default function ProfileScreen() {
  const nav = useNavigation<any>();
  const { profile, settings, setSettings, weighIns, sessions } = useStore();
  const signedIn = useSignedIn();
  const account = useAccountInfo();
  const pending = usePendingSync();
  const upd = useUpdateState();
  const taps = useRef(0);
  const [, force] = useState(0);
  const t = dailyTargets(profile);
  const tr = useMemo(() => weightTrend(weighIns), [weighIns]);
  const cur = tr.latest ?? profile.weightKg;
  const name = account?.username || profile.about?.name || account?.email.split('@')[0] || '';
  const olos = useStagePerch('Profil');
  const go = (r: string, p?: any) => nav.navigate(r, p);
  const headH = useHeaderHeight(), [away, setAway] = useState(false); // la serre passe derrière l'en-tête, qui se fonce dès qu'on défile
  const [leaving, setLeaving] = useState(false);
  const leave = async (save: boolean) => {
    setLeaving(true);
    try { if (save) await flushPending(); }
    catch { setLeaving(false); alert('Sauvegarde impossible', 'Tu es toujours connecté et rien n\'est perdu. Vérifie ta connexion internet, puis réessaie.'); return; }
    try { await signOut(); } catch { alert('Déconnexion impossible', 'Réessaie dans un instant.'); }
    setLeaving(false);
  };
  const logout = () => {
    if (leaving) return;
    const stay = 'Tes données restent sur ce téléphone. Olos et l\'analyse photo seront indisponibles jusqu\'à ta prochaine connexion.';
    if (pending) alert('Se déconnecter ?', `Une partie de tes données n'est pas encore sauvegardée en ligne. ${stay}`, [
      { text: 'Annuler', style: 'cancel' }, { text: 'Sauvegarder, puis se déconnecter', onPress: () => leave(true) }, { text: 'Se déconnecter sans sauvegarder', style: 'destructive', onPress: () => leave(false) }]);
    else alert('Se déconnecter ?', stay, [{ text: 'Annuler', style: 'cancel' }, { text: 'Se déconnecter', style: 'destructive', onPress: () => leave(false) }]);
  };
  const ready = upd.state === 'ready';
  const busyUpd = upd.state === 'checking' || upd.state === 'downloading';
  const versionTap = () => {
    taps.current += 1;
    if (taps.current >= 7 && !settings.devTools) { setSettings({ ...settings, devTools: true }); alert('Outils développeur activés', 'Ils apparaissent en bas de Mon compte.'); }
    force((x) => x + 1);
  };
  const auto = settings.cloudBackup;
  const status = account ? (pending ? 'Sauvegarde en attente' : auto ? 'Sauvegardé' : 'Sauvegarde automatique désactivée') : !HAS_BACKEND ? 'Données sur ce téléphone' : signedIn === null ? 'Lecture du compte…' : 'Non connecté';

  return (
    <View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ paddingTop: headH, paddingHorizontal: space.lg, paddingBottom: PAGE_END }} showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e: any) => { const y = e.nativeEvent.contentOffset.y; olos.scroll(y); setAway(y > 24); }}>
      <CompteHero top={headH} name={name} email={account?.email} status={status} tone={account ? (pending || !auto ? c.warn : c.ok) : '#B9B4C8'} saved={!!account && !pending && auto} onSpot={olos.spot} />
      {HAS_BACKEND && signedIn === false && (
        <View style={[surface.panel, { padding: space.lg, gap: space.sm, marginBottom: space.md }]}>
          <Text style={type.headline}>Tu n'es pas connecté</Text>
          <Text style={[type.footnote, { fontSize: 14, lineHeight: 20 }]}>Tes données sont seulement sur ce téléphone. Un compte gratuit les sauvegarde et active Olos et l'analyse photo.</Text>
          <Button title="Se connecter ou créer un compte" onPress={() => go('Connexion')} style={{ marginTop: space.xs }} />
        </View>)}
      {!!account && <ListGroup style={{ marginBottom: space.md }}>
        <ListRow icon="cloud" label="Sauvegarde" value={pending ? `${pending} en attente` : auto ? 'Automatique' : 'Manuelle'} onPress={() => go('CompteSync')} />
        <ListRow icon="logout" label={leaving ? 'Déconnexion…' : 'Se déconnecter'} onPress={logout} />
      </ListGroup>}

      <PlanCard profile={profile} kg={cur} rest={t} training={settings.adaptiveTargets !== false && sessions.length ? dailyTargets(profile, estSessionKcal(sessions)) : null} onEdit={() => go('ComptePlan')} />

      <SectionTitle title="Objectifs" />
      <ListGroup>
        <ListRow icon="scale" label="Poids et mensurations" value={`${fr(cur)} kg`} onPress={() => go('ProgPoids')} />
        <ListRow icon="pill" label="Compléments" onPress={() => go('SportSuppl')} />
      </ListGroup>

      <SectionTitle title="Application" />
      <ListGroup>
        <ListRow icon="settings" label="Préférences" sub="Sons, animations, mannequin, hydratation" onPress={() => go('ComptePrefs')} />
        <ListRow icon="bell" label="Rappels" value={{ calm: 'Discret', tap: 'En un appui', guide: 'Guidé' }[settings.remind?.mode ?? 'tap']} onPress={() => go('CompteNotifs')} />
        <ListRow icon="heart" label="Santé Connect" value={settings.healthConnect ? 'Connecté' : 'Désactivé'} onPress={() => go('CompteSante')} />
      </ListGroup>

      <SectionTitle title="Données" />
      <ListGroup>
        <ListRow icon="download" label="Exporter mes données" value="CSV, JSON" onPress={() => go('CompteExport')} />
        {!!account && <ListRow icon="trash" label="Supprimer mon compte" destructive onPress={() => go('CompteSuppr')} />}
      </ListGroup>

      <SectionTitle title="Aide" />
      <ListGroup>
        <ListRow icon="help" label="Questions fréquentes" onPress={() => go('CompteAide')} />
        <ListRow icon="mail" label="Contacter le support" onPress={() => mailSupport('Question sur Holmos')} />
        <ListRow icon="bulb" label="Signaler un problème" onPress={() => mailSupport('Problème dans Holmos', 'Décris ce qui s\'est passé et sur quelle page :\n')} />
        <ListRow icon="sparkle" label="Parler à Olos" onPress={() => go('Olos')} />
      </ListGroup>

      <SectionTitle title="Légal" />
      <ListGroup>
        <ListRow icon="lock" label="Confidentialité" onPress={() => go('CompteDoc', { id: 'privacy' })} />
        <ListRow icon="doc" label="Conditions d'utilisation" onPress={() => go('CompteDoc', { id: 'terms' })} />
        <ListRow icon="shield" label="Avertissement santé" onPress={() => go('CompteDoc', { id: 'health' })} />
        <ListRow icon="list" label="Sources des données" onPress={() => go('CompteDoc', { id: 'sources' })} />
      </ListGroup>

      {!!settings.devTools && <>
        <SectionTitle title="Développeur" />
        <ListGroup><ListRow icon="settings" label="Outils développeur" onPress={() => go('CompteDev')} /></ListGroup>
      </>}

      <Pressable onPress={versionTap} onLongPress={() => (ready ? Updates.reloadAsync() : checkForUpdate())} style={{ alignItems: 'center', paddingVertical: space.lg, gap: 4 }}>
        <Text style={type.caption}>Holmos {APP_VERSION}</Text>
        <Text accessibilityLiveRegion="polite" style={[type.caption, { textAlign: 'center' }]}>{updateLine(upd.state)}</Text>
      </Pressable>
      <Button variant="secondary" title={ready ? 'Redémarrer pour mettre à jour' : 'Vérifier les mises à jour'} loading={busyUpd} onPress={() => (ready ? Updates.reloadAsync() : checkForUpdate())} />
    </ScrollView>
      {away && <Animated.View pointerEvents="none" entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: headH, backgroundColor: 'rgba(9,8,12,0.94)' }} />}
    </View>);
}
