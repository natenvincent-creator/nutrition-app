import React, { useMemo, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Updates from 'expo-updates';
import { KScroll as ScrollView } from '../keyboard';
import { checkForUpdate, useUpdateState } from '../updates';
import { signOut, useAccountInfo, useSignedIn, usePendingSync } from '../services/cloud';
import { useStore } from '../store';
import { dailyTargets } from '../lib/nutrition';
import { weightTrend } from '../lib/progress';
import { HAS_BACKEND } from '../config';
import { Icon } from '../icons';
import { hTap } from '../haptics';
import { c, font } from '../ui';
import { Button, ListGroup, ListRow, SectionTitle, alert, nums, space, surface, type } from '../kit';
import { mailSupport } from './account/Pages';

const VERSION: string = (() => { try { return require('../../app.json').expo.version; } catch { return ''; } })();
const fr = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

/** Mon compte : une carte d'identité, trois chiffres clés, puis des groupes de réglages (chaque ligne ouvre sa page). */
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
  const go = (r: string, p?: any) => nav.navigate(r, p);
  const logout = () => alert('Se déconnecter ?', 'Tes données restent sur ce téléphone. Olos et l\'analyse photo seront indisponibles jusqu\'à ta prochaine connexion.', [
    { text: 'Annuler', style: 'cancel' }, { text: 'Se déconnecter', style: 'destructive', onPress: () => signOut().catch(() => alert('Déconnexion impossible', 'Réessaie dans un instant.')) }]);
  const ready = upd.state === 'ready';
  const busyUpd = upd.state === 'checking' || upd.state === 'downloading';
  const versionTap = () => {
    taps.current += 1;
    if (taps.current >= 7 && !settings.devTools) { setSettings({ ...settings, devTools: true }); alert('Outils développeur activés', 'Ils apparaissent en bas de Mon compte.'); }
    force((x) => x + 1);
  };
  const status = account ? (pending ? `${pending} modification${pending > 1 ? 's' : ''} en attente d'envoi` : 'Sauvegardé') : HAS_BACKEND ? 'Non connecté' : 'Données sur ce téléphone';

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
      {/* Identité */}
      <View style={[surface.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: space.lg }]}>
        <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#120E1C', borderWidth: 1.5, borderColor: 'rgba(201,184,255,0.7)' }}>
          {name ? <Text style={{ color: '#F2EDFF', fontFamily: font.display, fontSize: 24 }}>{name.charAt(0).toUpperCase()}</Text> : <Icon name="user" size={24} color="#F2EDFF" />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={type.title}>{name || 'Invité'}</Text>
          {!!account?.email && <Text numberOfLines={1} style={type.footnote}>{account.email}</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: account ? (pending ? c.warn : c.ok) : c.mute }} />
            <Text style={type.caption}>{status}</Text>
          </View>
        </View>
      </View>
      {HAS_BACKEND && signedIn === false && (
        <View style={[surface.panel, { padding: space.lg, gap: space.sm, marginTop: space.md }]}>
          <Text style={type.headline}>Sauvegarde ton profil</Text>
          <Text style={[type.footnote, { fontSize: 14, lineHeight: 20 }]}>Un compte gratuit garde tes données en sécurité et active Olos et l'analyse photo.</Text>
          <Button title="Se connecter ou créer un compte" onPress={() => go('Connexion')} style={{ marginTop: space.xs }} />
        </View>)}

      {/* Chiffres clés */}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        {[[t.kcal.toLocaleString('fr-FR'), 'kcal par jour'], [fr(cur), 'kg actuels'], [String(sessions.length), `séance${sessions.length > 1 ? 's' : ''}`]].map(([v, l]) => (
          <View key={l} style={[surface.panel, { flex: 1, borderRadius: 14, padding: space.md }]}>
            <Text style={[nums.big, { fontSize: 22 }]}>{v}</Text>
            <Text style={type.caption}>{l}</Text>
          </View>))}
      </View>

      <SectionTitle title="Objectifs" />
      <ListGroup>
        <ListRow icon="target" label="Mon plan" sub="Objectif, cible quotidienne, informations" onPress={() => go('ComptePlan')} />
        <ListRow icon="scale" label="Poids et mensurations" onPress={() => go('ProgPoids')} />
        <ListRow icon="pill" label="Compléments" onPress={() => go('SportSuppl')} />
      </ListGroup>

      <SectionTitle title="Application" />
      <ListGroup>
        <ListRow icon="settings" label="Préférences" sub="Sons, animations, mannequin, hydratation" onPress={() => go('ComptePrefs')} />
        <ListRow icon="bell" label="Notifications" value={`${Object.values(settings.notifications).filter(Boolean).length} actives`} onPress={() => go('CompteNotifs')} />
        <ListRow icon="heart" label="Santé Connect" value={settings.healthConnect ? 'Connecté' : 'Désactivé'} onPress={() => go('CompteSante')} />
      </ListGroup>

      <SectionTitle title="Données" />
      <ListGroup>
        <ListRow icon="cloud" label="Sauvegarde et synchronisation" value={account ? (settings.cloudBackup ? 'Auto' : 'Manuelle') : undefined} onPress={() => go('CompteSync')} />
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

      {!!account && <Button variant="secondary" title="Se déconnecter" onPress={logout} style={{ marginTop: space.xl }} />}
      <Pressable onPress={versionTap} onLongPress={() => (ready ? Updates.reloadAsync() : checkForUpdate())} style={{ alignItems: 'center', paddingVertical: space.lg, gap: 4 }}>
        <Text style={type.caption}>Holmos {VERSION}{ready ? ' · mise à jour prête' : busyUpd ? ' · recherche de mise à jour…' : ''}</Text>
      </Pressable>
      <Button variant="plain" title={ready ? 'Redémarrer pour mettre à jour' : 'Vérifier les mises à jour'} loading={busyUpd} onPress={() => (ready ? Updates.reloadAsync() : checkForUpdate())} />
    </ScrollView>);
}
