import { lowestKg } from './lib/goal';
import React, { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useStore } from './store';
import { useOrbActions } from './orb/OrbContext';
import { goalInfo } from './lib/suivi';
import { celebrates } from './lib/voyage';
import { foodWaterOn, newBadges, streak, waterOn, weightTrend } from './lib/progress';
import { hSuccess } from './haptics';
import { setSoundsOn, play } from './orb/sounds';
import { Btn, H, T, c } from './ui';

/** Attribue les badges (messages d'Olos, jamais culpabilisants), applique le réglage des sons, et célèbre l'objectif atteint. */
export function Gamification() {
  const { meals, sessions, weighIns, water, badges, setBadges, settings, setSettings, profile, setProfile, ready } = useStore();
  const { say } = useOrbActions();
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => { setSoundsOn(settings.sounds); }, [settings.sounds]);
  useEffect(() => {
    if (!ready) return;
    const nb = newBadges(badges, meals, sessions, weighIns, water, settings.waterGoalMl, streak(meals, profile), foodWaterOn(meals));
    if (nb.length) { setBadges((p) => [...p, ...nb.map((b) => ({ ...b, date: new Date().toISOString().slice(0, 10) }))]); say(`Badge débloqué : ${nb[0].label}.`, 'tap'); play('badge'); }
  }, [ready, meals.length, sessions.length, weighIns.length, water.length]);
  const latest = weightTrend(weighIns).latest, g = goalInfo(profile, weighIns), hit = latest != null && celebrates(g, profile.gainKgPerWeek), dir = g.targetKg < g.startKg ? -1 : 1, more = dir < 0 ? 'de moins' : 'de plus';
  useEffect(() => {
    if (ready && hit && settings.goalCelebrated !== profile.targetKg) { setCelebrate(true); hSuccess(); play('proud'); }
  }, [ready, hit, profile.targetKg]);
  const next = (kg: number) => { setProfile({ ...profile, targetKg: profile.targetKg + kg, gainKgPerWeek: kg ? profile.gainKgPerWeek : 0 }); setSettings({ ...settings, goalCelebrated: profile.targetKg }); setCelebrate(false); say(kg ? `Nouvel objectif : ${profile.targetKg + kg} kg. On y va.` : 'On garde ce poids. Tes calories sont ajustées.', 'ok'); };
  return (
    <Modal visible={celebrate} transparent animationType="fade">
      <Animated.View entering={FadeIn} style={{ flex: 1, backgroundColor: 'rgba(7,7,13,0.94)', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Animated.View entering={ZoomIn.springify()} style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: c.accent, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 60, marginBottom: 32 }} />
        <H>Objectif atteint : {profile.targetKg} kg</H>
        <T mute>Tu l'as fait. Voici la suite ?</T>
        <View style={{ width: '100%', marginTop: 16 }}>
          {[5, 3].filter((n) => dir > 0 || profile.targetKg - n >= lowestKg(profile.heightCm)).map((n, i) => <Btn key={n} ghost={i > 0} title={`Viser ${n} kg ${more}`} onPress={() => next(n * dir)} />)}
          <Btn ghost title="Garder ce poids" onPress={() => next(0)} />
        </View>
      </Animated.View>
    </Modal>
  );
}
