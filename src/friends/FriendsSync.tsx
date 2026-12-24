import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import { sharedDays } from '../lib/race';
import { useSignedIn } from '../services/cloud';
import { onBackOnline } from '../services/net';
import { NOT_IN, loadCached, myId, publish, refresh } from '../services/friends';

/** Envoie mes jours de séance quand ils changent, seulement si j'ai rejoint la course avec ce compte. */
export function FriendsSync() {
  const { sessions, profile, settings, setSettings, ready } = useStore(), signedIn = useSignedIn();
  const me = settings.friends, goal = profile.about?.sessionsPerWeek ?? 4, days = JSON.stringify(sharedDays(sessions, today()));
  const sent = useRef('');
  useEffect(() => {
    if (!ready || signedIn === null) return;
    if (!signedIn || !me) { if (!signedIn) { sent.current = ''; refresh(); } return; }
    const key = JSON.stringify([me, goal, days]);
    const run = async () => {
      if (sent.current === key || (await myId()) !== me.uid) return;
      try { await publish(me.name, goal, JSON.parse(days)); sent.current = key; await refresh(); }
      catch (e: any) { if (e?.message === NOT_IN) setSettings((p) => ({ ...p, friends: undefined })); } // sinon, repart au retour du réseau
    };
    loadCached();
    const t = setTimeout(run, 2500), off = onBackOnline(run);
    return () => { clearTimeout(t); off(); };
  }, [ready, signedIn, me?.name, me?.uid, goal, days]);
  return null;
}
