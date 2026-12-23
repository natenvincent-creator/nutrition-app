import { useEffect } from 'react';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import { todayPrograms } from '../lib/pain';
import { defaultOpts, live, startLive } from '../sport/live';

/** Lien profond du widget « Séance » : relance la séance en cours, sinon démarre la prochaine séance de la rotation (ou une séance libre). */
export default function RaccourciSeance({ navigation }: any) {
  const { programs: saved, sessions, ready, settings } = useStore();
  useEffect(() => {
    if (!ready) return;
    if (!live.get()) {
      const programs = todayPrograms(saved, settings, sessions), pin = settings.dayEdits?.date === today() && !settings.dayEdits.skip ? settings.dayEdits.programId : undefined;
      const last = (n: string) => sessions.slice().reverse().find((x) => x.title === n)?.date ?? '';
      const next = programs.find((p) => p.id === pin) ?? programs.slice().sort((a, b) => last(a.name).localeCompare(last(b.name)))[0];
      if (next) startLive(next.name, next.exercises, sessions, next.id, defaultOpts(next)); else startLive('Séance libre', [], sessions);
    }
    navigation.replace('SportLive');
  }, [ready]);
  return null;
}
