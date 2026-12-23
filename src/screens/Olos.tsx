import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import OlosDay from '../olos/OlosDay';
import { useStore } from '../store';
import { buildContext } from '../lib/context';
import { askOlos, ChatMsg } from '../services/olos';
import { dictationAvailable, startDictation, stopDictation } from '../services/voice';
import { hTap } from '../haptics';
import { useKeyboardOpen } from '../keyboard';
import { Round } from '../olos/Round';
import { Card, Chip, Input, T, c, s } from '../ui';
import { Dots, ErrorState, humanError } from '../kit';

const SUPPL_IDEAS = ['La créatine, vraiment utile ?', 'Quand prendre ma whey ?', 'Quels compléments sont inutiles ?', 'Comment repérer un produit de qualité ?'];

/** Olos : ta journée qu'il adapte sur demande, ou la boutique de compléments (simple conversation). */
export default function OlosScreen(p: any) { return p.route?.params?.topic === 'suppl' ? <SupplChat {...p} /> : <OlosDay {...p} />; }

/** Conversation sur les compléments : conseils généraux, pas un avis médical. */
function SupplChat({ navigation }: any) {
  const st = useStore();
  const ins = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: 'olos', text: "Bienvenue dans ma boutique ! Une question sur un complément : utilité, dose, moment de prise, qualité ?" }]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [rec, setRec] = useState(false);
  const [fail, setFail] = useState<any>(null);
  const typing = useKeyboardOpen();
  const scroll = useRef<any>(null);
  const send = async (text = q) => {
    const t = text.trim(); if (!t || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', text: t }];
    setMsgs(next); setQ(''); setBusy(true); setFail(null);
    try { const a = await askOlos(next, buildContext(st) + `\nCompléments suivis : ${st.supplements.map((x) => `${x.name} (${x.dose || 'dose non précisée'}, ${x.doses ?? 1}/j)`).join(', ') || 'aucun'}`, 'suppl'); setMsgs([...next, { role: 'olos', text: a || '...' }]); }
    catch (e: any) { setFail(e); setMsgs(next); }
    setBusy(false); setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
  };
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    if (await startDictation((t) => setQ(t), () => setRec(false))) setRec(true);
  };
  return (
    <View style={{ flex: 1, paddingBottom: typing ? 0 : Math.max(ins.bottom, 8) + 74 }}>
      <ScrollView ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {msgs.map((m, i) => (
          <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <Card glow={m.role === 'olos'} style={{ maxWidth: '88%' }}><T color={m.role === 'user' ? c.accentSoft : c.text}>{m.text}</T></Card>
          </View>))}
        {busy && <View style={{ alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12, borderRadius: 16, backgroundColor: 'rgba(12,14,14,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}><Dots /></View>}
        {fail && !busy && <ErrorState error={fail} actions={humanError(fail).kind === 'auth' ? [{ title: 'Se connecter', onPress: () => navigation.navigate('Connexion') }] : humanError(fail).kind === 'quota' ? [] : [{ title: 'Réessayer', onPress: () => { const last = msgs[msgs.length - 1]; if (last?.role === 'user') { setMsgs(msgs.slice(0, -1)); send(last.text); } } }]} />}
        {msgs.length === 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{SUPPL_IDEAS.map((x) => <Chip key={x} label={x} onPress={() => send(x)} />)}</View>}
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
