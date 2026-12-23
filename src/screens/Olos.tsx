import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { buildContext } from '../lib/context';
import { askOlos, ChatMsg } from '../services/olos';
import { dictationAvailable, startDictation, stopDictation } from '../services/voice';
import { hTap } from '../haptics';
import { useKeyboardOpen } from '../keyboard';
import { Icon, IconName } from '../icons';
import { Card, Chip, Input, T, c, s } from '../ui';
import { Dots, ErrorState, humanError } from '../kit';

const SUPPL_IDEAS = ['La créatine, vraiment utile ?', 'Quand prendre ma whey ?', 'Quels compléments sont inutiles ?', 'Comment repérer un produit de qualité ?'];
const IDEAS = ['Pourquoi je ne prends pas de poids ?', 'Comment prendre de la masse ?', 'Que manger ce soir pour mes protéines ?', 'Je progresse bien en muscu ?'];

/** Conversation avec Olos : il répond avec tes chiffres (calories, poids, séances). Conseils généraux, pas un avis médical. */
export default function OlosChat({ route, navigation }: any) {
  const st = useStore();
  const suppl = route?.params?.topic === 'suppl';
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: 'olos', text: suppl ? "Bienvenue dans ma boutique ! Une question sur un complément : utilité, dose, moment de prise, qualité ?" : "Pose-moi ta question : nutrition, prise de masse, entraînement. Je réponds avec tes propres données." }]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [rec, setRec] = useState(false);
  const [fail, setFail] = useState<any>(null);
  const typing = useKeyboardOpen();
  const scroll = useRef<any>(null);
  const send = async (text = q) => {
    const t = text.trim(); if (!t || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', text: t }];
    setMsgs(next); setQ(''); setBusy(true); setFail(null);
    try { const a = await askOlos(next, buildContext(st) + (suppl ? `\nCompléments suivis : ${st.supplements.map((x) => `${x.name} (${x.dose || 'dose non précisée'}, ${x.doses ?? 1}/j)`).join(', ') || 'aucun'}` : ''), suppl ? 'suppl' : undefined); setMsgs([...next, { role: 'olos', text: a || '...' }]); }
    catch (e: any) { setFail(e); setMsgs(next); }
    setBusy(false); setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
  };
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    if (await startDictation((t) => setQ(t), () => setRec(false))) setRec(true);
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {msgs.map((m, i) => (
          <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <Card glow={m.role === 'olos'} style={{ maxWidth: '88%' }}><T color={m.role === 'user' ? c.accentSoft : c.text}>{m.text}</T></Card>
          </View>))}
        {busy && <View style={{ alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12, borderRadius: 16, backgroundColor: 'rgba(12,14,14,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}><Dots /></View>}
        {fail && !busy && <ErrorState error={fail} actions={humanError(fail).kind === 'auth' ? [{ title: 'Se connecter', onPress: () => navigation.navigate('Connexion') }] : humanError(fail).kind === 'quota' ? [] : [{ title: 'Réessayer', onPress: () => { const last = msgs[msgs.length - 1]; if (last?.role === 'user') { setMsgs(msgs.slice(0, -1)); send(last.text); } } }]} />}
        {msgs.length === 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{(suppl ? SUPPL_IDEAS : IDEAS).map((x) => <Chip key={x} label={x} onPress={() => send(x)} />)}</View>}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}><Input value={q} onChangeText={setQ} placeholder={rec ? "Je t'écoute…" : 'Ta question à Olos'} returnKeyType="send" onSubmitEditing={() => send()} /></View>
          {q.trim() && !rec ? <Round icon="up" label="Envoyer" on onPress={() => send()} off={busy} />
            : dictationAvailable() ? <Round icon={rec ? 'check' : 'mic'} label={rec ? 'Terminer la dictée' : 'Dicter'} on={rec} onPress={mic} /> : <Round icon="up" label="Envoyer" off onPress={() => {}} />}
        </View>
        {!typing && <T mute size={11}>Conseils généraux : Olos n'est pas un professionnel de santé.</T>}
      </View>
    </View>
  );
}

const Round = ({ icon, label, on, off, onPress }: { icon: IconName; label: string; on?: boolean; off?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => { hTap(); onPress(); }} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.light : 'rgba(255,255,255,0.08)', opacity: off ? 0.45 : 1 }}>
    <Icon name={icon} size={21} color={on ? c.ink : c.text} stroke={1.9} />
  </Pressable>);
