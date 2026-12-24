import { useMemo } from 'react';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import { Runner, sharedDays } from '../lib/race';
import { useFriends } from '../services/friends';

/** Moi (depuis le téléphone, donc toujours à jour) et mes amis. */
export function useRunners(): Runner[] {
  const { sessions, profile } = useStore(), { board } = useFriends(), d = today();
  return useMemo(() => [{ id: 'moi', name: 'Toi', goal: profile.about?.sessionsPerWeek ?? 4, days: sharedDays(sessions, d), me: true }, ...(board?.friends ?? [])], [sessions, profile, board, d]);
}
/** Une couleur par ami, toujours la même quel que soit le classement. */
const PAL = ['#F3D7AE', '#F2A9C4', '#9CC7F2', '#A9DCC3', '#F2B59A'];
export const colorOf = (runners: Runner[], id: string) => (id === 'moi' ? '#C9B8FF' : PAL[runners.filter((x) => !x.me).map((x) => x.id).sort().indexOf(id) % PAL.length] ?? PAL[0]);
