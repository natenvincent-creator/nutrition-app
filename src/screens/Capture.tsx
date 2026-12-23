import React, { useEffect, useRef, useState } from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, IconName } from '../icons';
import { startDictation, stopDictation } from '../services/voice';
import { hMed, hTap } from '../haptics';
import { isOnline } from '../services/net';
import { enqueuePhoto } from '../services/queue';
import { slotForHour, today } from '../lib/nutrition';
import { frDate } from '../lib/suivi';
import { useStore } from '../store';
import { useOrbActions } from '../orb/OrbContext';
import { Btn, Card, H, Input, T, c, font, s } from '../ui';
import { alert } from '../kit';
import { PageHeader } from '../kit';
import { AccountButton } from '../AccountButton';

type Mode = 'plat' | 'produit' | 'decrire';
const MODES: { id: Mode; label: string; icon: IconName }[] = [{ id: 'plat', label: 'Plat', icon: 'camera' }, { id: 'produit', label: 'Produit', icon: 'barcode' }, { id: 'decrire', label: 'Décrire', icon: 'edit' }];
const HINT: Record<Mode, string> = { plat: 'Cadre ton assiette : calories et macros estimées', produit: 'Place le code-barres dans le cadre, ou photographie le produit', decrire: '' };

/** Coin de visée lumineux. */
const Corner = ({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) => (
  <View style={{ position: 'absolute', width: 34, height: 34, borderColor: c.accentSoft, [pos[0] === 't' ? 'top' : 'bottom']: 18, [pos[1] === 'l' ? 'left' : 'right']: 18,
    [pos[0] === 't' ? 'borderTopWidth' : 'borderBottomWidth']: 3, [pos[1] === 'l' ? 'borderLeftWidth' : 'borderRightWidth']: 3,
    [`border${pos[0] === 't' ? 'Top' : 'Bottom'}${pos[1] === 'l' ? 'Left' : 'Right'}Radius`]: 14, shadowColor: c.accent, shadowOpacity: 1, shadowRadius: 8 } as any} />);

/** Onglet central : caméra intégrée à 3 modes — Plat (estimation), Produit (analyse façon Yuka), Décrire (texte ou voix). */
export default function Capture({ navigation, route }: any) {
  // Ouverte depuis le Journal : la photo va dans le repas et le jour affichés là-bas.
  const dest = route?.params?.meal ? { meal: route.params.meal as string, date: route.params.date as string | undefined } : {};
  useEffect(() => navigation.addListener('blur', () => {
    const st = navigation.getState(); // on change d'onglet : la destination ne doit pas rester pour la photo suivante
    if (st.routes[st.index]?.name !== 'Photo') navigation.setParams({ meal: undefined, date: undefined });
  }), [navigation]);
  const focused = useIsFocused();
  const [perm, ask] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('plat');
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const cam = useRef<any>(null);
  const busy = useRef(false);

  const { slots } = useStore(); const { say } = useOrbActions();
  const destLabel = dest.meal ? `${slots.find((x) => x.id === dest.meal)?.name ?? 'Repas'}${dest.date && dest.date !== today() ? ` · ${frDate(dest.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : ''}` : undefined;
  // Hors-ligne : la photo est gardée sur le téléphone et analysée dès que le réseau revient.
  const goPlat = async (r: { base64?: string | null; uri: string }) => {
    if (!r.base64) return;
    if (isOnline()) return navigation.navigate('Analyse', { uri: r.uri, base64: r.base64, ...dest });
    try { await enqueuePhoto(r.base64, r.uri, dest.meal ?? slotForHour(slots), dest.date); say("Pas de réseau : photo gardée. Je l'analyse dès que ça revient.", 'ok'); navigation.navigate('Accueil'); }
    catch (e: any) { alert('Photo', e?.message ?? 'Impossible de garder la photo.'); }
  };
  const goProduit = (r: { base64?: string | null; uri: string }) => r.base64 && navigation.navigate('Produit', { base64: r.base64, uri: r.uri, ...dest });
  const shoot = async () => {
    if (busy.current || !cam.current) return; busy.current = true; hMed();
    try { const p = await cam.current.takePictureAsync({ base64: true, quality: 0.5, skipProcessing: true }); (mode === 'plat' ? goPlat : goProduit)(p); } catch { alert('Caméra', 'Photo impossible, réessaie.'); }
    setTimeout(() => (busy.current = false), 800);
  };
  const gallery = async () => { const r = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 }); if (!r.canceled) (mode === 'plat' ? goPlat : goProduit)({ base64: r.assets[0].base64, uri: r.assets[0].uri }); };
  const onCode = (code: string) => { if (busy.current || mode !== 'produit') return; busy.current = true; hMed(); navigation.navigate('Produit', { code, ...dest }); setTimeout(() => (busy.current = false), 2500); };
  const describe = () => { if (text.trim().length > 1) navigation.navigate('Produit', { query: text.trim(), ...dest }); };
  const dictate = async () => {
    if (listening) { stopDictation(); return; }
    const ok = await startDictation((t) => setText(t), () => setListening(false));
    if (ok) setListening(true); else alert('Dictée', "Utilise le micro du clavier pour dicter.");
  };

  const switcher = (
    <View style={{ flexDirection: 'row', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, padding: 4, borderWidth: 1, borderColor: c.border, marginVertical: 12 }}>
      {MODES.map((m) => { const on = mode === m.id; return (
        <Pressable key={m.id} onPress={() => { hTap(); setMode(m.id); }} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? 'rgba(155,123,255,0.35)' : 'transparent' }}>
          <Icon name={m.icon} size={17} color={on ? '#fff' : c.mute} glow={on} />
          <Text style={{ color: on ? '#fff' : c.mute, fontFamily: font.semi, fontSize: 13, marginLeft: 6 }}>{m.label}</Text>
        </Pressable>); })}
    </View>);

  const links = (
    <Card>
      <H>Autres saisies</H>
      <Btn title="Dicter mon repas" onPress={() => navigation.navigate('Dictée', { mode: 'repas', ...dest })} ghost />
      <Btn title="Rechercher un aliment" onPress={() => navigation.navigate('Ajouter', dest)} ghost />
      <Btn title="Recettes et favoris" onPress={() => navigation.navigate('Recettes')} ghost />
      <Btn title="Photo de la carte du restaurant" onPress={() => navigation.navigate('Menu')} ghost />
    </Card>);

  if (mode === 'decrire') return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled">
      <PageHeader title="Ajouter un repas" sub={destLabel} right={<AccountButton />} />
      {switcher}
      <Card glow>
        <H>Décris le produit</H>
        <T mute>Marque et nom, comme sur l'emballage. Olos le retrouve et l'analyse.</T>
        <Input value={text} onChangeText={setText} placeholder="ex : compote pomme châtaigne Andros" onSubmitEditing={describe} returnKeyType="search" />
        <Btn title="Analyser le produit" onPress={describe} />
        <Btn title={listening ? 'Arrêter la dictée' : 'Dicter'} onPress={dictate} ghost />
      </Card>
      {links}
    </ScrollView>);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 150 }}>
      <PageHeader title="Ajouter un repas" sub={destLabel} right={<AccountButton />} />
      {switcher}
      <View style={{ height: 420, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201,184,255,0.45)', backgroundColor: '#000' }}>
        {!perm ? null : !perm.granted
          ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><T mute>Autorise la caméra pour photographier et scanner.</T><Btn title="Autoriser la caméra" onPress={ask} /></View>
          : focused && <CameraView ref={cam} style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={mode === 'produit' ? (r) => onCode(r.data) : undefined} />}
        {(['tl', 'tr', 'bl', 'br'] as const).map((p) => <Corner key={p} pos={p} />)}
        <LinearGradient colors={['transparent', 'rgba(7,6,12,0.85)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, justifyContent: 'flex-end', padding: 12 }}>
          <Text style={{ color: '#fff', textAlign: 'center', fontFamily: font.medium, fontSize: 13 }}>{HINT[mode]}</Text>
        </LinearGradient>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, marginTop: 18 }}>
        <Pressable onPress={gallery} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.05)' }}><Icon name="image" size={22} color={c.accentSoft} /></Pressable>
        <Pressable onPress={shoot} style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', shadowColor: c.accent, shadowOpacity: 0.9, shadowRadius: 14 }}>
          <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff' }} />
        </Pressable>
        <View style={{ width: 48 }} />
      </View>
      <View style={{ height: 16 }} />
      {links}
    </ScrollView>
  );
}
