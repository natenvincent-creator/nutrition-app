import { useEffect } from 'react';
import { useStore } from '../store';
import { defaultOpts, live, startLive } from '../sport/live';

/** Lien profond du widget « Séance » : relance la séance en cours, sinon démarre la prochaine séance de la rotation (ou une séance libre). */
export default function RaccourciSeance({ navigation }: any) {
  const { programs, sessions, ready } = useStore();
  useEffect(() => {
    if (!ready) return;
    if (!live.get()) {
      const last = (n: string) => sessions.slice().reverse().find((x) => x.title === n)?.date ?? '';
      const next = programs.slice().sort((a, b) => last(a.name).localeCompare(last(b.name)))[0];
      if (next) startLive(next.name, next.exercises, sessions, next.id, defaultOpts(next)); else startLive('Séance libre', [], sessions);
    }
    navigation.replace('SportLive');
  }, [ready]);
  return null;
}
