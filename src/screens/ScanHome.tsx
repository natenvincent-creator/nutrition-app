import { PAGE_END } from '../lib/pageEnd';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { KScroll as ScrollView } from '../keyboard';
import { AccountButton } from '../AccountButton';
import { LiveCamera } from '../photo/LiveCamera';
import { RoundButton } from '../photo/parts';
import { Aim } from '../scan/Aim';
import { ProductPic } from '../scan/ScoreCloche';
import { useCode } from '../scan/useCode';
import { StageOlos, useStagePerch } from '../orb/StageOlos';
import { Button, PageHeader, type } from '../kit';
import { Seg } from '../hubKit';
import { Icon } from '../icons';
import { readQuery, shelf } from '../lib/scans';
import { useStore } from '../store';
import { hMed, hTap } from '../haptics';
import { Input, PressScale, c, font, s } from '../ui';

const OLOS = 84;

/** Page Scan (bouton central) : vise un code-barres pour connaître la note d'un produit ; l'étagère garde ceux déjà scannés. */
export default function ScanHome({ navigation }: any) {
  const { scans } = useStore();
  const { width: W, height: H } = useWindowDimensions();
  const focused = useIsFocused();
  const [perm, ask] = useCameraPermissions();
  const [ready, setReady] = useState(false), [torch, setTorch] = useState(false), [locked, setLocked] = useState(false);
  const [q, setQ] = useState(''), [by, setBy] = useState<'recent' | 'best'>('recent');
  const busy = useRef(false), wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const perch = useStagePerch('Produits');
  useFocusEffect(useCallback(() => { busy.current = false; setLocked(false); return () => { clearTimeout(wait.current); setTorch(false); }; }, []));
  const open = (p: object) => navigation.navigate('Produit', p);
  const onCode = useCode((code) => {
    if (busy.current) return;
    busy.current = true; hMed(); setLocked(true);
    wait.current = setTimeout(() => open({ code }), 420); // le temps de voir le cadre se refermer
  });
  const ask1 = readQuery(q);
  const search = () => { if (ask1) { setQ(''); open(ask1); } };
  const items = useMemo(() => shelf(scans, by), [scans, by]);
  const granted = !!perm?.granted, VH = Math.min(300, Math.max(230, H * 0.33)), vw = W - 32, cell = (W - 32) / 4;
  const hint = locked ? 'Code lu' : ready ? 'Vise le code-barres' : 'La caméra démarre…';
  return (
    <ScrollView overScrollMode="never" style={s.screen} contentContainerStyle={{ paddingBottom: PAGE_END }} keyboardShouldPersistTaps="handled" onScroll={(e: any) => perch.scroll(e.nativeEvent.contentOffset.y)} scrollEventThrottle={32}>
      <PageHeader title="Scan" sub="La note de tes produits, sur 100" right={<AccountButton />} />
      <View onLayout={(e) => perch.spot(16 + OLOS / 2 - 14, e.nativeEvent.layout.y + VH - OLOS / 2 + 14)} style={{ height: VH, marginBottom: 26 }}>
        <View style={{ flex: 1, borderTopLeftRadius: 116, borderTopRightRadius: 116, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, borderWidth: 1.6, borderColor: locked ? c.mint : 'rgba(217,207,245,0.7)', backgroundColor: '#0B0A10', overflow: 'hidden' }}>
          {granted && <LiveCamera onReady={setReady} onCode={onCode} torch={torch} />}
          <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0.55)', 'rgba(9,8,12,0)', 'rgba(9,8,12,0)', 'rgba(9,8,12,0.82)']} locations={[0, 0.3, 0.62, 1]} style={StyleSheet.absoluteFill} />
          {granted ? (<>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 34, alignItems: 'center', justifyContent: 'center' }}><Aim w={Math.min(230, vw * 0.62)} h={VH * 0.42} active={focused && ready} locked={locked} /></View>
            <Text style={{ position: 'absolute', left: 80, right: 80, bottom: 18, textAlign: 'center', color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>{hint}</Text>
          </>) : perm ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 44 }}>
              <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 16 }}>Autorise la caméra</Text>
              <Text style={[type.footnote, { textAlign: 'center' }]}>Elle sert seulement à lire les codes-barres et tes repas.</Text>
              <Button title={perm.canAskAgain ? 'Autoriser' : 'Ouvrir les réglages'} style={{ paddingHorizontal: 26 }} onPress={() => (perm.canAskAgain ? ask() : Linking.openSettings())} />
            </View>) : null}
        </View>
        <View style={{ position: 'absolute', left: -14, bottom: -14 }}><StageOlos route="Produits" size={OLOS} /></View>
        {granted && <View style={{ position: 'absolute', right: 12, bottom: 12 }}><RoundButton icon="bolt" label="Lampe" on={torch} onPress={() => setTorch((t) => !t)} /></View>}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
        <View style={{ flex: 1 }}><Input value={q} onChangeText={setQ} placeholder="Nom ou numéro du produit" returnKeyType="search" onSubmitEditing={search} accessibilityLabel="Chercher un produit par son nom ou son numéro" /></View>
        {ask1 ? <Button title="Voir" style={{ paddingHorizontal: 20 }} onPress={search} /> : (
          <Pressable accessibilityRole="button" accessibilityLabel="Photographier un repas" onPress={() => { hTap(); navigation.navigate('Photo'); }} style={({ pressed }) => [st.photo, pressed && { opacity: 0.7 }]}>
            <Icon name="camera" size={19} color={c.accentSoft} /><Text style={{ color: '#D9CCFF', fontFamily: font.semi, fontSize: 14 }}>Un repas</Text>
          </Pressable>)}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 14, minHeight: 36 }}>
        <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 20 }}>Tes produits</Text>
        {scans.length > 1 && <Seg value={by} options={[{ v: 'recent', l: 'Récents' }, { v: 'best', l: 'Mieux notés' }]} onChange={setBy} style={{ width: 208 }} />}
      </View>
      {items.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {items.map((x) => (
            <PressScale key={x.code} outer={{ width: cell, marginBottom: 18 }} scale={0.95} onPress={() => open({ code: x.code })}>
              <View accessible accessibilityRole="button" accessibilityLabel={`${x.a.food.name}, ${x.a.score == null ? 'sans note' : `${x.a.score} sur 100`}`} style={{ alignItems: 'center' }}>
                <ProductPic uri={x.a.image} name={x.a.food.name} size={58} />
                <Steel />
                <Text allowFontScaling={false} style={{ color: x.a.color, fontFamily: font.num, fontSize: 25, lineHeight: 30, marginTop: 5 }}>{x.a.score ?? '–'}</Text>
                <Text numberOfLines={1} style={{ color: '#D5D0E2', fontFamily: font.medium, fontSize: 12.5, maxWidth: cell - 10 }}>{x.a.food.name.split(' · ')[0]}</Text>
              </View>
            </PressScale>))}
        </View>
      ) : (
        <View style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row' }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ width: cell, alignItems: 'center' }}><View style={{ width: 46, height: 54, borderRadius: 9, borderWidth: 1.2, borderStyle: 'dashed', borderColor: 'rgba(201,184,255,0.3)', marginBottom: 4 }} /><Steel /></View>)}</View>
          <Text style={[type.footnote, { textAlign: 'center', marginTop: 16, lineHeight: 20 }]}>Scanne un premier produit : il prendra place ici avec sa note. Tu pourras le revoir ou l'ajouter sans le rescanner.</Text>
        </View>)}
    </ScrollView>);
}
const Steel = () => <LinearGradient colors={['#4A4560', '#BDB4D6', '#4A4560']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'stretch', height: 6, marginTop: 3 }} />;
const st = StyleSheet.create({ photo: { height: 50, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(185,163,255,0.4)', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8 } });
