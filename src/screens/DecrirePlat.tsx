import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { PAGE_END } from '../lib/pageEnd';
import { cleanPlatText, localPlat } from '../lib/platText';
import { givePlat } from '../lib/platHandoff';
import { platFor } from '../data/plats';
import { describePlat, fromTemplate, PlatResult } from '../services/plat';
import { isOnline } from '../services/net';
import { dictationAvailable, startDictation, stopDictation } from '../services/voice';
import { Icon } from '../icons';
import { hSuccess, hTap } from '../haptics';
import { Btn, Input, T, c, s } from '../ui';

/**
 * Décrire un repas entier, à l'écrit ou à la voix. Le micro reste allumé jusqu'à ce qu'on le coupe (on peut réfléchir à ce qu'on a mangé),
 * les petits mots (« j'ai mangé », « alors », « genre »…) sont ignorés, et sans réseau ou sans quota l'analyse se fait sur le téléphone.
 */
export default function DecrirePlat({ navigation }: any) {
  const [text, setText] = useState(''), [rec, setRec] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => () => stopDictation(), []);
  // ce que l'appli a compris pendant que tu parles ou écris (calcul local, rien n'est envoyé)
  const seen = useMemo(() => (text.trim().length > 2 ? localPlat(text) : null), [text]);
  const textRef = useRef(''); textRef.current = text;
  const mic = async () => {
    hTap(); setErr('');
    if (rec) { stopDictation(); setRec(false); return; }
    const before = textRef.current.trim();
    const ok = await startDictation((t) => setText([before, t].filter(Boolean).join(' ')), () => setRec(false), { keepOn: true });
    if (ok) setRec(true); else setErr("La dictée n'est pas disponible ici : écris, ou utilise le micro du clavier.");
  };
  const go = async () => {
    stopDictation(); setRec(false);
    const clean = cleanPlatText(text);
    if (!clean) { setErr('Dis ou écris ce que tu as mangé.'); return; }
    setBusy(true); setErr('');
    let res: PlatResult | null = null;
    try {
      const tpl = platFor(clean);
      if (tpl && !/\d/.test(clean) && clean.split(/\s+/).length <= 4) res = fromTemplate(tpl);
      else if (isOnline()) { try { res = await describePlat(clean); } catch { res = null; } }
      if (!res || !res.lines.length) { const l = localPlat(clean); res = l.lines.length ? { lines: l.lines, extras: [] } : null; }
    } finally { setBusy(false); }
    if (!res || !res.lines.length) { setErr("Je n'ai reconnu aucun aliment. Essaie avec des mots simples : « 3 œufs, 200 g de riz ». "); return; }
    hSuccess(); givePlat(res); navigation.goBack();
  };
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled">
      <T bold size={20}>Qu'as-tu mangé ?</T>
      <View style={{ marginTop: 4 }}><T mute size={13}>Dis-le comme tu veux, par exemple « j'ai mangé une raclette avec 3 pommes de terre et du jambon ». Je retire les petits mots.</T></View>
      <View style={{ alignItems: 'center', marginVertical: 18 }}>
        {dictationAvailable() && (
          <Pressable onPress={mic} accessibilityRole="button" accessibilityLabel={rec ? 'Arrêter la dictée' : 'Dicter'} style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: rec ? c.bad : c.accent, shadowColor: rec ? c.bad : c.accent, shadowOpacity: rec ? 0.9 : 0.4, shadowRadius: rec ? 22 : 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 }}>
            <Icon name={rec ? 'close' : 'mic'} size={34} color={c.ink} />
          </Pressable>)}
        <View style={{ marginTop: 10 }}><T mute size={12}>{rec ? "Je t'écoute, prends ton temps. Touche pour arrêter." : dictationAvailable() ? 'Touche le micro pour parler' : 'Écris ton repas ci-dessous'}</T></View>
      </View>
      <Input multiline value={text} onChangeText={(t) => { setText(t); setErr(''); }} placeholder="Ex. 3 œufs, 200 g de riz, un yaourt…" style={{ minHeight: 120, textAlignVertical: 'top' }} />
      {seen && (seen.lines.length > 0 || seen.missing.length > 0) && (
        <View style={{ marginTop: 10 }}>
          {seen.lines.length > 0 && <T size={12} mute>Compris : {seen.lines.map((l) => `${l.food.name.split(',')[0]} ${l.grams} g`).join(', ')}</T>}
          {seen.missing.length > 0 && <T size={12} color={c.mute}>À préciser : {seen.missing.join(', ')}</T>}
        </View>)}
      {!!err && <View style={{ marginTop: 10 }}><T size={13} color={c.bad}>{err}</T></View>}
      <View style={{ marginTop: 16 }}><Btn title={busy ? 'Olos réfléchit…' : 'Ajouter au repas'} onPress={() => { if (!busy && text.trim()) go(); }} /></View>
      <View style={{ marginTop: 8 }}><T mute size={11}>Tu pourras ajuster chaque quantité avant de valider.</T></View>
    </ScrollView>
  );
}
