import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { buildContext } from '../lib/context';
import { askOlos, ChatMsg } from '../services/olos';
import { dictationAvailable, startDictation, stopDictation } from '../services/voice';
import { hTap } from '../haptics';
import { Btn, Card, Chip, Input, T, c, s } from '../ui';

const IDEAS = ['Pourquoi je ne prends pas de poids ?', 'Comment prendre de la masse ?', 'Que manger ce soir pour mes protéines ?', 'Je progresse bien en muscu ?'];

/** Conversation avec Olos : il répond avec tes chiffres (calories, poids, séances). Conseils généraux, pas un avis médical. */
export default function OlosChat() {
  const st = useStore();
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: 'olos', text: "Pose-moi ta question : nutrition, prise de masse, entraînement. Je réponds avec tes propres données." }]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [rec, setRec] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const send = async (text = q) => {
    const t = text.trim(); if (!t || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', text: t }];
    setMsgs(next); setQ(''); setBusy(true);
    try { const a = await askOlos(next, buildContext(st)); setMsgs([...next, { role: 'olos', text: a || '...' }]); }
    catch (e: any) { setMsgs([...next, { role: 'olos', text: e.message }]); }
    setBusy(false); setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
  };
  const mic = async () => {
    hTap(); if (rec) { stopDictation(); setRec(false); return; }
    if (await startDictation((t) => setQ(t), () => setRec(false))) setRec(true);
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView ref={scroll} style={s.screen} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {msgs.map((m, i) => (
          <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <Card glow={m.role === 'olos'} style={{ maxWidth: '88%' }}><T color={m.role === 'user' ? c.accentSoft : c.text}>{m.text}</T></Card>
          </View>))}
        {busy && <T mute>Olos réfléchit...</T>}
        {msgs.length === 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{IDEAS.map((x) => <Chip key={x} label={x} onPress={() => send(x)} />)}</View>}
      </ScrollView>
      <View style={{ padding: 12, paddingBottom: 96 }}>
        <Input value={q} onChangeText={setQ} placeholder="Ta question à Olos" returnKeyType="send" onSubmitEditing={() => send()} />
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}><Btn title={busy ? '...' : 'Envoyer'} onPress={() => send()} /></View>
          {dictationAvailable() && <Pressable style={{ marginLeft: 8, justifyContent: 'center' }}><Btn ghost title={rec ? 'Stop' : 'Dicter'} onPress={mic} /></Pressable>}
        </View>
        <T mute size={11}>Conseils généraux : Olos n'est pas un professionnel de santé.</T>
      </View>
    </KeyboardAvoidingView>
  );
}
