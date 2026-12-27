import React, { useCallback, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { KScroll as ScrollView } from '../../keyboard';
import { Shelf } from '../../still';
import { Field } from '../../account/Field';
import { readCode, showCode } from '../../lib/race';
import { frDate } from '../../lib/suivi';
import { Footer, useFooterEnd } from '../../nav/footer';
import { ask, myCode } from '../../services/friends';
import { Visible } from '../../friends/Visible';
import { Button, Dots, alert, humanError } from '../../kit';
import { hSuccess, hTap } from '../../haptics';
import { c, font, s } from '../../ui';

const fail = (e: any) => { const p = humanError(e); alert(p.title, p.body); };

/** Mon code à envoyer, et le champ pour celui d'un ami. */
export default function Inviter({ navigation }: any) {
  const { width: W } = useWindowDimensions(), end = useFooterEnd();
  const [mine, setMine] = useState<{ code: string; fin: string } | null>(null), [err, setErr] = useState<any>(null), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const load = (fresh = false) => { setErr(null); return myCode(fresh).then(setMine).catch(setErr); };
  useFocusEffect(useCallback(() => { load(); }, []));
  const share = () => { if (!mine) { load(); return; } hTap(); Share.share({ message: `On fait la course sur Holmos ? Ouvre l'onglet Sport, « Course entre amis », et entre mon code : ${showCode(mine.code)}. Il marche jusqu'au ${frDate(mine.fin.slice(0, 10))}` }).catch(() => {}); };
  const renew = () => alert('Changer de code ?', 'L\'ancien cesse de marcher tout de suite. Tes amis actuels restent.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Changer', onPress: () => { load(true); } }]);
  const send = async () => {
    setBusy(true);
    try { const r = await ask(readCode(text)); hSuccess(); setText(''); alert(r.friend ? `${r.name} est ton ami` : 'Demande envoyée', r.friend ? 'Vous courez ensemble dès maintenant.' : `${r.name} apparaîtra dans ta course après t'avoir accepté.`, [{ text: 'Voir la course', onPress: () => navigation.navigate('Amis') }]); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: end }} showsVerticalScrollIndicator={false}>
        <View style={{ marginHorizontal: -16 }}>
          <View style={{ height: 206, backgroundColor: '#14111C', overflow: 'hidden', alignItems: 'center' }}>
            <Svg width={W} height={206} viewBox="0 0 390 206" preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Path d="M195 -60C70 -40 0 80 0 206M195 -60C320 -40 390 80 390 206M-10 170C90 146 300 146 400 170" stroke="rgba(233,228,255,0.11)" strokeWidth={1.3} fill="none" /></Svg>
            <View style={{ width: 1.6, height: 44, backgroundColor: 'rgba(217,213,230,0.6)' }} />
            <View style={{ width: Math.min(290, W - 80), height: 128, borderRadius: 16, backgroundColor: c.light, alignItems: 'center', transform: [{ rotate: '-1.2deg' }] }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#14111C', marginTop: 9 }} />
              <Text style={{ color: c.ink, fontFamily: font.regular, fontSize: 14, marginTop: 8 }}>{mine ? `Ton code, jusqu'au ${frDate(mine.fin.slice(0, 10))}` : err ? 'Code indisponible hors connexion' : 'Ton code arrive'}</Text>
              {mine ? <Text selectable allowFontScaling={false} accessibilityLabel={`Ton code : ${mine.code.split('').join(' ')}`} style={{ color: c.ink, fontFamily: font.display, fontSize: 37, letterSpacing: 2 }}>{showCode(mine.code)}</Text> : err ? <Pressable accessibilityRole="button" onPress={() => load()} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.ink, fontFamily: font.semi, fontSize: 15 }}>Réessayer</Text></Pressable> : <View style={{ marginTop: 18 }}><Dots color={c.ink} /></View>}
            </View>
          </View>
          <Shelf />
        </View>
        <Text style={st.text}>Ton ami entre ce code dans Holmos, puis tu l'acceptes. Personne ne peut te trouver sans lui.</Text>
        {mine ? <Button title="Changer de code" variant="plain" onPress={renew} /> : null}
        <Text accessibilityRole="header" style={st.h}>Tu as reçu un code ?</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 10 }}>
          <View style={{ flex: 1 }}><Field label="Code de ton ami" value={text.length > 3 ? showCode(text) : text} onChangeText={(t) => setText(readCode(t))} autoCapitalize="characters" maxLength={9} placeholder="ABC 234" placeholderTextColor="#6F6A7E" onSubmitEditing={() => { if (text.length === 6) send(); }} /></View>
          <Button title="Envoyer" loading={busy} disabled={text.length !== 6} onPress={send} style={{ marginBottom: 12, paddingHorizontal: 18 }} />
        </View>
        <Visible />
        <Text style={st.text}>Pas de messages : on s'encourage d'un appui. Tu peux retirer, bloquer ou signaler quelqu'un en touchant son nom.</Text>
      </ScrollView>
      <Footer><Button title="Envoyer mon code" disabled={!mine} onPress={share} /></Footer>
    </View>);
}
const st = StyleSheet.create({ h: { color: c.text, fontFamily: font.display, fontSize: 20, marginTop: 14 }, text: { color: '#C6C1D3', fontFamily: font.regular, fontSize: 14.5, lineHeight: 21, marginTop: 14 } });
