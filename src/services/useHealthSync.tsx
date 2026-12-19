import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from '../store';
import { connectHealth, healthStatus, mergeRead, openHealthSettings, readActivity, readHealth, writeHealth } from './health';
import { mergeWalks, setActivity } from '../lib/walk';
import { Btn, Card, H, T } from '../ui';

const STEPS_KEY = 'health_steps';

/** Synchronise Santé Connect en arrière-plan quand l'utilisateur l'a activé (au lancement, au retour dans l'app, après un ajout). */
export function useHealthSync() {
  const { settings, meals, sessions, workouts, setWorkouts, weighIns, setWeighIns, checkins, setCheckins, profile } = useStore();
  const live = useRef({ meals, sessions, workouts, weighIns, checkins, profile });
  live.current = { meals, sessions, workouts, weighIns, checkins, profile };
  const run = useCallback(async () => {
    const r = await readHealth();
    if (r) {
      await AsyncStorage.setItem(STEPS_KEY, JSON.stringify({ date: new Date().toISOString().slice(0, 10), steps: r.steps })).catch(() => {});
      const m = mergeRead(r, live.current.weighIns, live.current.checkins);
      if (m.weighIns) setWeighIns(m.weighIns);
      if (m.checkins) setCheckins(m.checkins);
    }
    // la Marche : pas et marches des 7 derniers jours ; les pas en plus ajoutent des calories à l'objectif
    const act = await readActivity(7);
    if (act) {
      setActivity(act);
      const w = mergeWalks(live.current.workouts, act, live.current.profile);
      if (w) setWorkouts(w);
    }
    await writeHealth(live.current.meals, live.current.sessions, live.current.workouts);
  }, []);
  useEffect(() => {
    if (!settings.healthConnect) return;
    run();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') run(); });
    return () => sub.remove();
  }, [settings.healthConnect]);
  // Après un ajout de repas ou de séance : écriture différée pour grouper les changements.
  useEffect(() => {
    if (!settings.healthConnect) return;
    const t = setTimeout(() => { writeHealth(live.current.meals, live.current.sessions, live.current.workouts); }, 8000);
    return () => clearTimeout(t);
  }, [meals.length, sessions.length, workouts.length, settings.healthConnect]);
}

/** Carte « Santé Connect » du profil : activation, état, pas du jour. */
export function HealthCard() {
  const { settings, setSettings } = useStore();
  const [st, setSt] = useState<string>('…');
  const [steps, setSteps] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { healthStatus().then(setSt); AsyncStorage.getItem(STEPS_KEY).then((v) => { if (v) setSteps(JSON.parse(v).steps); }); }, [settings.healthConnect]);
  const enable = async () => {
    const ok = await connectHealth();
    if (ok) { setSettings({ ...settings, healthConnect: true }); setMsg(''); }
    else setMsg('Autorisations refusées ou incomplètes. Accepte tout dans la fenêtre Santé Connect (lecture : pas, distance, marches, sommeil, poids ; écriture : repas, séances).');
  };
  return (
    <Card>
      <H>Santé Connect</H>
      {st === 'ios' && <T mute>Disponible sur Android uniquement.</T>}
      {st === 'old' && <T mute>Cette version de l'application ne contient pas encore Santé Connect. Installe le dernier APK.</T>}
      {st === 'missing' && (<><T mute>Santé Connect n'est pas installé ou pas à jour sur ce téléphone (Play Store).</T><Btn title="Ouvrir les réglages" onPress={openHealthSettings} /></>)}
      {st === 'ok' && (settings.healthConnect ? (
        <>
          <T>Synchronisation active.</T>
          <T mute>Lecture : pas, distance, marches, sommeil, poids. Écriture : repas et séances de sport.</T>
          {steps != null && <T>Pas aujourd'hui : {steps.toLocaleString('fr-FR')}</T>}
          <Btn title="Gérer les autorisations" onPress={openHealthSettings} />
          <Btn title="Désactiver" onPress={() => setSettings({ ...settings, healthConnect: false })} />
        </>
      ) : (
        <>
          <T mute>Lis tes pas, ton sommeil et ton poids, et envoie tes repas et séances vers Santé Connect (Google Fit, Samsung Health, montres…).</T>
          <Btn title="Activer Santé Connect" onPress={enable} />
          {!!msg && <T mute>{msg}</T>}
        </>
      ))}
    </Card>
  );
}
