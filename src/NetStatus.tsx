import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline, probe } from './services/net';
import { usePendingSync } from './services/cloud';
import { useQueue } from './services/queue';
import { c, font } from './ui';

/** Indicateur discret d'état réseau : point orange hors-ligne (texte 5 s puis point seul), « Synchronisé » bref au retour, repas à vérifier. */
export function NetStatus({ onReview }: { onReview: () => void }) {
  const online = useOnline(); const pend = usePendingSync(); const q = useQueue();
  const { top } = useSafeAreaInsets();
  const [open, setOpen] = useState(false); const [back, setBack] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; if (online) return; }
    if (!online) { setOpen(true); const t = setTimeout(() => setOpen(false), 5000); return () => clearTimeout(t); }
    setBack(true); const t = setTimeout(() => setBack(false), 3000); return () => clearTimeout(t);
  }, [online]);
  const waiting = q.jobs.length + pend;
  const review = q.reviews.length;
  const base = { position: 'absolute' as const, top: top + (Platform_is() ? 50 : 66), alignSelf: 'center' as const, zIndex: 40 };
  if (review) return (
    <Pressable onPress={onReview} style={[base, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(20,16,32,0.92)', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)' }]}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.accentSoft, marginRight: 8 }} />
      <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 12 }}>{review} repas à vérifier</Text>
    </Pressable>);
  if (online && !back) return null;
  const dot = online ? '#2FBF71' : '#F59E0B';
  const label = online ? 'Synchronisé' : `Hors-ligne${waiting ? ` · ${waiting} en attente` : ' · tout est gardé sur ton téléphone'}`;
  return (
    <Pressable onPress={() => { setOpen((o) => !o); probe(); }} style={[base, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: open || online ? 12 : 8, paddingVertical: open || online ? 6 : 8, borderRadius: 999, backgroundColor: 'rgba(20,16,32,0.86)', borderWidth: 1, borderColor: dot + '66' }]}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot, shadowColor: dot, shadowOpacity: 0.9, shadowRadius: 5 }} />
      {(open || online) && <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 12, marginLeft: 8 }}>{label}</Text>}
    </Pressable>);
}
function Platform_is() { return require('react-native').Platform.OS === 'ios'; }
