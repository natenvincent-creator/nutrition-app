import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hMed, hTick } from '../haptics';
import { isOnline } from '../services/net';
import { enqueuePhoto } from '../services/queue';
import { slotForHour } from '../lib/nutrition';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { lastPager } from '../nav/PagerTabs';
import { LiveCamera } from '../photo/LiveCamera';
import { OlosBeam, sceneFor } from '../photo/OlosBeam';
import { PhotoSheet, RoundButton, TopBar, destText } from '../photo/parts';
import { Button, ListGroup, ListRow, alert, type } from '../kit';
import { Chip, Input, c, font } from '../ui';

/**
 * Page photo : viseur plein écran, Olos éclaire l'assiette.
 * Un code-barres dans le cadre ouvre sa fiche tout seul ; sinon le déclencheur envoie l'assiette à l'analyse.
 */
export default function Capture({ navigation, route }: any) {
  const { slots } = useStore(); const { say } = useOrbActions();
  const focused = useIsFocused();
  const ins = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [view, setView] = useState({ w: win.width, h: win.height });
  const [perm, ask] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [pack, setPack] = useState(false); // photo d'un emballage plutôt que d'une assiette
  const [sheet, setSheet] = useState<'meal' | 'other' | null>(null);
  const [text, setText] = useState('');
  const cam = useRef<any>(null);
  const busy = useRef(false);
  const seen = useRef({ code: '', at: 0 });

  // Ouverte depuis le Journal : la photo va dans le repas et le jour affichés là-bas.
  const date = route?.params?.date as string | undefined;
  const meal = (route?.params?.meal as string | undefined) ?? slotForHour(slots);
  const dest = { meal, date };
  useEffect(() => navigation.addListener('blur', () => {
    setSheet(null); setTorch(false);
    const st = navigation.getState(); // on change d'onglet : la destination ne doit pas rester pour la photo suivante
    if (st.routes[st.index]?.name !== 'Photo') { navigation.setParams({ meal: undefined, date: undefined }); setPack(false); }
  }), [navigation]);
  useEffect(() => { if (focused) busy.current = false; }, [focused]);

  const flash = useSharedValue(0);
  const flashSt = useAnimatedStyle(() => ({ opacity: flash.value }));

  // Hors-ligne : la photo est gardée sur le téléphone et analysée dès que le réseau revient.
  const send = async (r: { base64?: string | null; uri: string }) => {
    if (!r.base64) return;
    if (pack) return navigation.navigate('Produit', { base64: r.base64, uri: r.uri, ...dest });
    if (isOnline()) return navigation.navigate('Analyse', { uri: r.uri, base64: r.base64, ...dest });
    try { await enqueuePhoto(r.base64, r.uri, meal, date); say("Pas de réseau : photo gardée. Je l'analyse dès que ça revient.", 'ok'); navigation.navigate('Accueil'); }
    catch (e: any) { alert('Photo', e?.message ?? 'Impossible de garder la photo.'); }
  };
  const shoot = async () => {
    if (busy.current || !ready || !cam.current) return;
    busy.current = true; hMed();
    flash.value = withSequence(withTiming(0.7, { duration: 60 }), withTiming(0, { duration: 260 }));
    // skipProcessing désactivé : la photo doit être dans le bon sens, sinon les étiquettes tombent à côté des aliments.
    try { await send(await cam.current.takePictureAsync({ base64: true, quality: 0.5, skipProcessing: false })); }
    catch { alert('Caméra', 'Photo impossible, réessaie.'); }
    finally { setTimeout(() => { busy.current = false; }, 800); }
  };
  const gallery = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 });
    if (!r.canceled) await send({ base64: r.assets[0].base64, uri: r.assets[0].uri });
  };
  // Deux lectures identiques de suite : évite d'ouvrir une fiche sur une lecture ratée.
  const onCode = (code: string) => {
    if (busy.current || sheet) return;
    const now = Date.now(), again = seen.current.code === code && now - seen.current.at < 1500;
    seen.current = { code, at: now };
    if (!again) return;
    busy.current = true; seen.current = { code: '', at: 0 }; hMed();
    navigation.navigate('Produit', { code, ...dest });
  };
  const open = (name: string, params?: object) => { setSheet(null); navigation.navigate(name, params); };
  const describe = () => { if (text.trim().length > 1) { const query = text.trim(); setText(''); open('Produit', { query, ...dest }); } };

  const g = sceneFor(view.w, view.h, ins.top);
  const hint = pack ? "Photographie l'avant de l'emballage" : ready ? 'Cadre ton assiette ou un code-barres' : 'La caméra démarre…';
  const granted = !!perm?.granted;
  return (
    <View style={{ flex: 1, backgroundColor: '#07060C' }} onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (!sheet && h > 0) setView({ w, h }); }}>
      {granted && <LiveCamera ref={cam} onReady={setReady} onCode={onCode} torch={torch} />}
      <LinearGradient pointerEvents="none" colors={['rgba(7,6,12,0.78)', 'rgba(7,6,12,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: g.cy - g.r }} />
      <LinearGradient pointerEvents="none" colors={['rgba(7,6,12,0)', 'rgba(7,6,12,0.92)']} locations={[0, 0.6]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(180, view.h - g.cy - g.r) }} />
      <OlosBeam W={view.w} H={view.h} safeTop={ins.top} stage="aim" active={focused} />

      {perm && !granted && (
        <View style={{ position: 'absolute', left: 40, right: 40, top: g.cy - 80, alignItems: 'center', gap: 14 }}>
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 17, textAlign: 'center' }}>Autorise la caméra</Text>
          <Text style={[type.footnote, { textAlign: 'center' }]}>Elle sert à reconnaître ton assiette et à lire les codes-barres.</Text>
          <Button title={perm.canAskAgain ? 'Autoriser' : 'Ouvrir les réglages'} style={{ paddingHorizontal: 28 }} onPress={() => (perm.canAskAgain ? ask() : Linking.openSettings())} />
        </View>)}

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(ins.bottom, 12) + 26, alignItems: 'center', gap: 26 }}>
        {pack
          ? <Chip label={`${hint}  ✕`} on onPress={() => setPack(false)} />
          : granted && <Text style={{ color: 'rgba(242,240,247,0.82)', fontFamily: font.medium, fontSize: 14 }}>{hint}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: 40 }}>
          <RoundButton icon="image" label="Choisir une photo" size={52} onPress={gallery} />
          <Pressable accessibilityRole="button" accessibilityLabel="Prendre la photo" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={shoot}
            style={({ pressed }) => [st.shutter, { opacity: ready ? 1 : 0.4, transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
            <View style={st.shutterCore} />
          </Pressable>
          <RoundButton icon="edit" label="Saisir sans photo" size={52} onPress={() => setSheet('other')} />
        </View>
      </View>

      <TopBar title={destText(slots.find((x) => x.id === meal)?.name ?? 'Repas', date)} onTitle={() => setSheet('meal')}
        onClose={() => navigation.navigate(lastPager.name)}
        right={<RoundButton icon="bolt" label="Lampe" on={torch} onPress={() => setTorch((t) => !t)} />} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#EFE8FF' }, flashSt]} />

      {sheet === 'meal' && (
        <PhotoSheet title="Dans quel repas ?" onClose={() => setSheet(null)}>
          <ListGroup>{slots.map((x) => <ListRow key={x.id} label={x.name} value={x.id === meal ? 'Choisi' : undefined} onPress={() => { hTick(); navigation.setParams({ meal: x.id }); setSheet(null); }} />)}</ListGroup>
        </PhotoSheet>)}
      {sheet === 'other' && (
        <PhotoSheet title="Sans photo de l'assiette" onClose={() => setSheet(null)}>
          <Input value={text} onChangeText={setText} placeholder="Marque et nom d'un produit" onSubmitEditing={describe} returnKeyType="search" />
          {text.trim().length > 1 && <Button title="Trouver ce produit" onPress={describe} />}
          <ListGroup>
            <ListRow icon="mic" label="Dicter ou écrire mon repas" onPress={() => open('Dictée', { mode: 'repas', ...dest })} />
            <ListRow icon="search" label="Rechercher un aliment" onPress={() => open('Ajouter', dest)} />
            <ListRow icon="camera" label="Photographier un emballage" sub="Si le code-barres est illisible" onPress={() => { setPack(true); setSheet(null); }} />
            <ListRow icon="heart" label="Recettes et favoris" onPress={() => open('Recettes')} />
            <ListRow icon="doc" label="Photo de la carte du restaurant" onPress={() => open('Menu')} />
          </ListGroup>
        </PhotoSheet>)}
    </View>);
}
const st = StyleSheet.create({
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 3, borderColor: c.accentSoft, backgroundColor: 'rgba(7,6,12,0.6)', alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.8, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  shutterCore: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#F6F2FF' },
});
