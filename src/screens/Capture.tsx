import React from 'react';
import { Alert } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import * as ImagePicker from 'expo-image-picker';
import { Btn, Card, H, T, s } from '../ui';

/** Bouton central : ouvre directement l'appareil photo. Les autres saisies sont juste en dessous. */
export default function Capture({ navigation }: any) {
  const go = (r: ImagePicker.ImagePickerResult) => {
    if (r.canceled || !r.assets[0].base64) return;
    navigation.navigate('Analyse', { uri: r.assets[0].uri, base64: r.assets[0].base64 });
  };
  const shoot = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert('Caméra', "Autorise l'accès à la caméra dans les réglages.");
    go(await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 }));
  };
  const pick = async () => go(await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 }));
  // Ouverture auto de la caméra à l'arrivée sur l'onglet
  React.useEffect(() => navigation.addListener('focus', shoot), [navigation]);
  return (
    <ScrollView style={s.screen}>
      <Card glow>
        <H>Photo du repas</H>
        <Btn title="Prendre une photo" onPress={shoot} />
        <Btn title="Choisir dans la galerie" onPress={pick} ghost />
      </Card>
      <Card glow>
        <H>La plus rapide : dire ce que tu manges</H>
        <Btn title="Dicter ou écrire mon repas" onPress={() => navigation.navigate('Dictée', { mode: 'repas' })} />
      </Card>
      <Card>
        <H>Autres saisies</H>
        <Btn title="Scanner un code-barres" onPress={() => navigation.navigate('Scan')} ghost />
        <Btn title="Rechercher un aliment" onPress={() => navigation.navigate('Ajouter')} ghost />
        <Btn title="Recettes et favoris" onPress={() => navigation.navigate('Recettes')} ghost />
        <Btn title="Photo de la carte du restaurant" onPress={() => navigation.navigate('Menu')} ghost />
      </Card>
    </ScrollView>
  );
}
