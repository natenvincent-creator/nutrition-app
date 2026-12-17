import React, { useState } from 'react';
import { View, Pressable, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { StoreProvider } from './src/store';
import { c, font } from './src/ui';
import { Icon } from './src/icons';
import { TabBar } from './src/TabBar';
import { useDay } from './src/lib/day';
import { OrbProvider, useOrb } from './src/orb/OrbContext';
import { Olos } from './src/orb/Orb';
import { Splash } from './src/orb/Splash';
import { AbsorbFX } from './src/orb/AbsorbFX';
import { EnergyFX } from './src/orb/EnergyFX';
import { SourcePool } from './src/orb/SourcePool';
import { Backdrop, Decor } from './src/Backdrop';
import { Gamification } from './src/Gamification';
import { useSmartNotifications } from './src/services/smart';
import Onboarding from './src/screens/Onboarding';
import OlosPresentation from './src/screens/OlosPresentation';
import { useStore } from './src/store';
import { startAutoBackup } from './src/services/cloud';
import { publishWidgetSnapshot } from './src/widgets/snapshot';
import Dashboard from './src/screens/Dashboard';
import Journal from './src/screens/Journal';
import AddFood from './src/screens/AddFood';
import Workouts from './src/screens/Workouts';
import Training from './src/screens/Training';
import Carnet from './src/screens/Carnet';
import SeanceIA from './src/screens/SeanceIA';
import OlosChat from './src/screens/Olos';
import MenuResto from './src/screens/MenuResto';
import { talk } from './src/orb/talk';
import Analyse from './src/screens/Analyse';
import QuickPortion from './src/screens/QuickPortion';
import Dictee from './src/screens/Dictee';
import Seance from './src/screens/Seance';
import Scan from './src/screens/Scan';
import Recettes from './src/screens/Recettes';
import Capture from './src/screens/Capture';
import Progress from './src/screens/Progress';
import ProfileScreen from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const nav = createNavigationContainerRef<any>();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: 'transparent', card: 'transparent', primary: c.accent, text: c.text, border: 'transparent' } };
const hidden = { tabBarButton: () => null }; // écrans accessibles sans onglet

// Mises à jour automatiques : à l'ouverture, l'app cherche une nouvelle version et la charge tout de suite.
function useAutoUpdate() {
  React.useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    (async () => {
      try {
        const r = await Updates.checkForUpdateAsync();
        if (r.isAvailable) await Updates.fetchUpdateAsync(); // appliquée au prochain lancement : un rechargement en plein milieu relançait l'intro
      } catch { /* hors connexion : on garde la version installée */ }
    })();
  }, []);
}

function Shell() {
  const { setRoute } = useOrb();
  const { ready, settings, setSettings } = useStore();
  // En-tête transparent : le décor passe dessous, le contenu commence sous l'en-tête.
  const headerH = useSafeAreaInsets().top + (Platform.OS === 'ios' ? 44 : 64);
  useSmartNotifications();
  useAutoUpdate();
  const live = React.useRef(settings.cloudBackup); live.current = settings.cloudBackup;
  React.useEffect(() => { startAutoBackup(() => live.current); }, []);
  publishWidgetSnapshot(useDay());
  talk.open = () => { if (nav.getCurrentRoute()?.name !== 'Olos') nav.navigate('Olos'); };
  return (
    <NavigationContainer theme={theme} ref={nav} onStateChange={() => setRoute(nav.getCurrentRoute()?.name ?? 'Accueil')}>
      <Tab.Navigator tabBar={(p) => <TabBar {...p} />} screenLayout={({ children, route }) => (
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <Backdrop />
          <Decor route={route.name} />
          <SourcePool top={headerH} />
          <View style={{ flex: 1, paddingTop: headerH }}>{children}</View>
        </View>)} screenOptions={{
        sceneStyle: { backgroundColor: 'transparent' }, headerTransparent: true,
        headerStyle: { backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 }, headerTitleStyle: { color: c.text, fontFamily: font.bold, fontSize: 18, letterSpacing: -0.3 },
        headerRight: () => <Pressable onPress={() => nav.navigate('Profil')} style={{ marginRight: 16 }}><Icon name="user" size={24} color={c.accentSoft} glow /></Pressable>,
      }}>
        <Tab.Screen name="Accueil" component={Dashboard} options={{ title: '' }} />
        <Tab.Screen name="Journal" component={Journal} />
        <Tab.Screen name="Photo" component={Capture} options={{ title: 'Ajouter un repas' }} />
        <Tab.Screen name="Sport" component={Training} />
        <Tab.Screen name="Progrès" component={Progress} />
        <Tab.Screen name="Profil" component={ProfileScreen} options={hidden} />
        <Tab.Screen name="Ajouter" component={AddFood} options={hidden} />
        <Tab.Screen name="Analyse" component={Analyse} options={hidden} />
        <Tab.Screen name="Portion" component={QuickPortion} options={hidden} />
        <Tab.Screen name="Scan" component={Scan} options={{ ...hidden, title: 'Scanner' }} />
        <Tab.Screen name="Recettes" component={Recettes} options={hidden} />
        <Tab.Screen name="Dictée" component={Dictee} options={hidden} />
        <Tab.Screen name="Séance" component={Seance} options={hidden} />
        <Tab.Screen name="Carnet" component={Carnet} options={{ ...hidden, title: 'Carnet' }} />
        <Tab.Screen name="SeanceIA" component={SeanceIA} options={{ ...hidden, title: 'Séance Olos' }} />
        <Tab.Screen name="Olos" component={OlosChat} options={{ ...hidden, title: 'Olos' }} />
        <Tab.Screen name="Menu" component={MenuResto} options={{ ...hidden, title: 'Menu du restaurant' }} />
        <Tab.Screen name="Cardio" component={Workouts} options={{ ...hidden, title: 'Cardio et sport' }} />
      </Tab.Navigator>
      <EnergyFX />
      <AbsorbFX />
      <Gamification />
      {/* Olos se présente une fois (avant le profil au premier lancement, ou une fois après la mise à jour) */}
      {ready && !settings.olosPresented && <OlosPresentation onDone={() => setSettings({ ...settings, olosPresented: true })} />}
      {ready && settings.olosPresented && !settings.onboarded && <Onboarding />}
      <Olos />
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsOk] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [splash, setSplash] = useState(true);
  if (!fontsOk) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <Backdrop />
        <StatusBar style="light" />
        <StoreProvider>
          <OrbProvider>
            <Shell />
            {splash && <Splash onDone={() => setSplash(false)} />}
          </OrbProvider>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
