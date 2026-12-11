import React from 'react';
import { Alert, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { estimateMealFromPhoto } from '../services/vision';
import { Btn, Card, H, T, s } from '../ui';

/** Bouton central : ouvre directement l'appareil photo. Les autres saisies sont juste en dessous. */
export default function Capture({ navigation }: any) {
  const shoot = async () => {
    const r = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 });
    if (r.canceled || !r.assets[0].base64) return;
    try { await estimateMealFromPhoto(r.assets[0].base64); }
    catch (e: any) { Alert.alert('Analyse photo', e.message); }
  };
  // Ouverture auto de la caméra à l'arrivée sur l'onglet
  React.useEffect(() => navigation.addListener('focus', shoot), [navigation]);
  return (
    <ScrollView style={s.screen}>
      <Card>
        <H>Ajouter un repas</H>
        <Btn title="Prendre une photo" onPress={shoot} />
        <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Ajouter')} />
        <Btn title="Rechercher un aliment" onPress={() => navigation.navigate('Ajouter')} />
        <Btn title="Dicter (bientôt)" onPress={() => Alert.alert('À venir', 'Saisie vocale (stub).')} />
        <T mute>L'estimation par photo sera branchée sur Claude vision.</T>
      </Card>
    </ScrollView>
  );
}
