import { useEffect } from 'react';
import { useStore } from '../store';
import { defaultOpts, live, startLive } from '../sport/live';

/** Ancienne entrée « Séance » (Olos, carnet) : démarre la séance en direct puis ouvre sa page. */
export default function Seance({ route, navigation }: any) {
  const { programs, sessions } = useStore();
  useEffect(() => {
    const prog = programs.find((p) => p.id === route.params?.programId);
    if (!live.get()) startLive(route.params?.title ?? prog?.name ?? 'Séance libre', route.params?.plan ?? prog?.exercises ?? [], sessions, prog?.id, prog && !route.params?.plan ? defaultOpts(prog) : undefined);
    navigation.replace('SportLive');
  }, []);
  return null;
}
