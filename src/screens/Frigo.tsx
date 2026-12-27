import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KScroll as ScrollView } from '../keyboard';
import { PANTRY } from '../data/pantry';
import { KINDS_ALL, picks } from '../lib/cuisine';
import { norm } from '../lib/foodSearch';
import { readFridge } from '../services/frigo';
import { useCuisine } from '../cuisine/useCuisine';
import { FoodBadge } from '../foodIcons';
import { hSuccess, hTick } from '../haptics';
import { Icon } from '../icons';
import { Button, Dots, ErrorState, alert } from '../kit';
import { Card, Input, c, font, s } from '../ui';

const SHELF = [{ v: 'frais', l: 'Au frais' }, { v: 'fl', l: 'Fruits et légumes' }, { v: 'sec', l: 'Au placard' }] as const;
const KEYS = Object.keys(PANTRY).filter((k) => PANTRY[k].shop !== 'base');
const short = (k: string) => PANTRY[k].name.replace(/, (cru|crue|crus|crues|cuites|égoutté|égouttés).*$/, '');

/** Ce que tu as chez toi : une photo ou quelques touches, et la Cuisine sait ce que tu peux faire. */
export default function Frigo({ navigation }: any) {
  const ins = useSafeAreaInsets(), q = useCuisine(), have = q.kitchen?.have ?? [], no = q.kitchen?.no ?? [];
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState<any>(null), [found, setFound] = useState<string[] | null>(null);
  const ok = useMemo(() => KINDS_ALL.flatMap((k) => picks(q.ctx(k), k)).filter((x) => x.miss.length <= 2), [q]);
  const all = ok.filter((x) => !x.miss.length).length;
  const read = async (r: ImagePicker.ImagePickerResult) => {
    const b = !r.canceled && r.assets[0].base64; if (!b) return;
    setBusy(true); setErr(null); setFound(null);
    try { const keys = await readFridge(b); setFound(keys); if (keys.length) { q.setKitchen((k) => ({ ...k, have: Array.from(new Set([...(k.have ?? []), ...keys])) })); hSuccess(); } } catch (e) { setErr(e); } finally { setBusy(false); }
  };
  const shoot = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) { alert('Caméra', 'Autorise la caméra dans les réglages du téléphone, ou choisis une photo de ta galerie.'); return; }
    read(await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 }));
  };
  const words = norm(text), hit = (k: string) => !words || norm(PANTRY[k].name).includes(words);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: 110 + ins.bottom }} keyboardShouldPersistTaps="handled">
        <Card pad={16} accent={c.cyan}>
          <Text style={st.h}>Prends ton frigo en photo</Text>
          <Text style={st.sub}>Olos reconnaît les ingrédients. Tu corriges ensuite en touchant la liste.</Text>
          {busy ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 50, marginTop: 12 }}><Dots /><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>Olos regarde ce que tu as…</Text></View>
            : <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}><View style={{ flex: 1 }}><Button title="Photo" icon="camera" onPress={shoot} /></View><View style={{ flex: 1 }}><Button title="Galerie" icon="image" variant="secondary" onPress={async () => read(await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 }))} /></View></View>}
          {found ? <Text style={[st.sub, { marginTop: 10, color: found.length ? c.mint : c.amber }]}>{found.length ? `Reconnu : ${found.map((k) => short(k).toLowerCase()).join(', ')}.` : 'Rien de reconnu. Rapproche-toi, ou coche ce que tu as juste en dessous.'}</Text> : null}
        </Card>
        {err ? <ErrorState error={err} actions={[{ title: 'Fermer', onPress: () => setErr(null), variant: 'secondary' }]} /> : null}
        <Input accessibilityLabel="Chercher un ingrédient" placeholder="Chercher un ingrédient" value={text} onChangeText={setText} />
        {SHELF.map((g) => { const xs = KEYS.filter((k) => PANTRY[k].shop === g.v && hit(k)); return xs.length ? (
          <View key={g.v} style={{ marginTop: 18 }}>
            <Text style={[st.h, { marginBottom: 10 }]}>{g.l}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{xs.map((k) => { const on = have.includes(k); return (
              <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={short(k)} onPress={() => { hTick(); q.toggle('have', k); }} style={[st.chip, on && { borderColor: 'rgba(143,217,182,0.75)', backgroundColor: 'rgba(28,56,46,0.92)' }]}>
                <FoodBadge name={PANTRY[k].name} size={26} /><Text style={{ color: on ? '#fff' : '#C6C1D3', fontFamily: font.medium, fontSize: 13.5 }}>{short(k)}</Text>{on ? <Icon name="check" size={14} color={c.mint} stroke={2.2} /> : null}
              </Pressable>); })}</View>
          </View>) : null; })}
        {no.length > 0 && !words ? <View style={{ marginTop: 22 }}><Text style={st.h}>Ce que tu n'aimes pas</Text><Text style={[st.sub, { marginBottom: 10 }]}>Touche pour l'autoriser à nouveau.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{no.map((k) => PANTRY[k] ? <Pressable key={k} accessibilityRole="button" onPress={() => { hTick(); q.toggle('no', k); }} style={[st.chip, { borderColor: 'rgba(240,138,108,0.5)' }]}><Text style={{ color: '#F2C2B2', fontFamily: font.medium, fontSize: 13.5 }}>{short(k)}</Text><Icon name="close" size={14} color={c.coral} /></Pressable> : null)}</View></View> : null}
        <Text style={[st.sub, { marginTop: 18 }]}>Le sel, le poivre, l'huile et les épices courantes sont supposés chez toi.</Text>
        {have.length ? <Button title="Tout décocher" variant="plain" onPress={() => q.setKitchen((k) => ({ ...k, have: [] }))} /> : null}
      </ScrollView>
      <View style={[st.foot, { paddingBottom: 12 + ins.bottom }]}><Button title={!have.length ? 'Coche ce que tu as' : all ? `${all} recette${all > 1 ? 's' : ''} sans rien acheter` : ok.length ? `${ok.length} recette${ok.length > 1 ? 's' : ''} presque prête${ok.length > 1 ? 's' : ''}` : 'Ajoute encore quelques ingrédients'} disabled={!ok.length || !have.length} onPress={() => navigation.popTo('Tabs', { screen: 'Journal', params: { view: 'cuisine', frigo: Date.now(), at: Date.now() } })} /></View>
    </View>);
}
const st = StyleSheet.create({
  h: { color: c.text, fontFamily: font.display, fontSize: 19, lineHeight: 24 }, sub: { color: '#A7A1B8', fontFamily: font.regular, fontSize: 13.5, lineHeight: 19 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(21,19,27,0.94)', paddingLeft: 9, paddingRight: 13 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#0E0C14', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
});
