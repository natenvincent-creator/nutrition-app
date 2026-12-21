import { startLiveNotif } from './src/sport/liveNotif';
import Marche from './src/screens/sport/Marche';
import React, { useState } from 'react';
import { View, Pressable, Platform, Text, Easing, Dimensions } from 'react-native';
const SCREEN_W = Dimensions.get('window').width;
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useAutoUpdate, UpdateBanner } from './src/updates';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { hTick } from './src/haptics';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { StoreProvider } from './src/store';
import { c, font } from './src/ui';
import { Icon } from './src/icons';
import { TabBar } from './src/TabBar';
import { useDay } from './src/lib/day';
import { OrbProvider, useOrbActions } from './src/orb/OrbContext';
import { MorphLayer, noteTouch, onNavDepth } from './src/morph';
import { Olos } from './src/orb/Orb';
import { SplashSerre } from './src/orb/SplashSerre';
import { AbsorbFX } from './src/orb/AbsorbFX';
import { EnergyFX } from './src/orb/EnergyFX';
import { SourcePool } from './src/orb/SourcePool';
import { Backdrop, Decor } from './src/Backdrop';
import { Gamification } from './src/Gamification';
import { useSmartNotifications } from './src/services/smart';
import Onboarding from './src/screens/Onboarding';
import Auth from './src/screens/Auth';
import { HAS_BACKEND } from './src/config';
import OlosPresentation from './src/screens/OlosPresentation';
import { ComptePlan, ComptePrefs, CompteNotifs, CompteSante, CompteSync, CompteExport, CompteSuppr, CompteAide, CompteDoc, CompteDev } from './src/screens/account/Pages';
import MotDePasse from './src/screens/MotDePasse';
import { useStore } from './src/store';
import { startAutoBackup } from './src/services/cloud';
import { startNetMonitor } from './src/services/net';
import { watchQueue } from './src/services/queue';
import { NetStatus } from './src/NetStatus';
import RaccourciSeance from './src/screens/RaccourciSeance';
import { useHealthSync } from './src/services/useHealthSync';
import { publishWidgetSnapshot } from './src/widgets/snapshot';
import Dashboard from './src/screens/Dashboard';
import Journal from './src/screens/Journal';
import AddFood from './src/screens/AddFood';
import Workouts from './src/screens/Workouts';
import Training from './src/screens/Training';
import Carnet from './src/screens/Carnet';
import SeanceIA from './src/screens/SeanceIA';
import Suppl from './src/screens/Supplements';
import OlosChat from './src/screens/Olos';
import WeeklyReview from './src/screens/WeeklyReview';
import MenuResto from './src/screens/MenuResto';
import { talk } from './src/orb/talk';
import Analyse from './src/screens/Analyse';
import QuickPortion from './src/screens/QuickPortion';
import Dictee from './src/screens/Dictee';
import Seance from './src/screens/Seance';
import Scan from './src/screens/Scan';
import Produit from './src/screens/Produit';
import Recettes from './src/screens/Recettes';
import Capture from './src/screens/Capture';
import Progress from './src/screens/Progress';
import { CorpsPage, PhotosPage, PoidsPage } from './src/screens/progress/Pages1';
import { BilanPage, ForcePage, NutritionPage, SommeilPage, SupplPage } from './src/screens/progress/Pages2';
import ProfileScreen from './src/screens/ProfileScreen';
import Programme from './src/screens/sport/Programme';
import Editeur from './src/screens/sport/Editeur';
import Biblio from './src/screens/sport/Biblio';
import Exercice from './src/screens/sport/Exercice';
import LiveScreen from './src/screens/sport/Live';
import Bilan from './src/screens/sport/Bilan';
import NouvelExo from './src/screens/sport/NouvelExo';
import { LiveTicker } from './src/sport/kit';
import { KeyboardLift, startKeyboard } from './src/keyboard';
import { PerfHud, usePerfSettings } from './src/perf';
import { SheetHost } from './src/kit';

startKeyboard();

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const nav = createNavigationContainerRef<any>();
/** Liens profonds (widgets d'écran d'accueil) : holmos://photo, ajouter, scan, dictee, seance, progres, accueil. */
const LINKING = { prefixes: ['holmos://'], config: { screens: { Tabs: { screens: { Accueil: 'accueil', Photo: 'photo', 'Progrès': 'progres' } }, Ajouter: 'ajouter', Profil: 'profil', Scan: 'scan', 'Dictée': 'dictee', RaccourciSeance: 'seance', SportLive: 'live' } } };
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: 'transparent', card: 'transparent', primary: c.accent, text: c.text, border: 'transparent' } };

// Les 5 onglets. Toutes les autres pages s'ouvrent PAR-DESSUS (pile), le retour ramène exactement où on était.
/** Glisser le doigt à gauche / à droite change d'onglet (Accueil, Journal, Sport, Progrès). Aux extrémités, rien ne se passe.
 *  La caméra (bouton central) est une action, pas une page : on la saute. */
/** Pages qui gèrent elles-mêmes le bas de l'écran (séance en direct : barre de musique avec la place d'Olos). */
const NO_DOCK = ['SportLive', 'RaccourciSeance'];
const SWIPE_ORDER = ['Accueil', 'Journal', 'Sport', 'Progrès'];
function SwipeTabs({ navigation, route, children }: { navigation: any; route: any; children: React.ReactNode }) {
  const go = React.useCallback((dir: 1 | -1) => {
    const i = SWIPE_ORDER.indexOf(route.name), n = SWIPE_ORDER[i + dir];
    if (i < 0 || !n) return;
    hTick(); navigation.navigate(n);
  }, [navigation, route.name]);
  const pan = React.useMemo(() => Gesture.Pan().runOnJS(true).activeOffsetX([-28, 28]).failOffsetY([-18, 18])
    .onEnd((e) => {
      if (Math.abs(e.translationX) < 60 && Math.abs(e.velocityX) < 700) return;
      if (Math.abs(e.translationY) > Math.abs(e.translationX)) return;
      go(e.translationX < 0 ? 1 : -1); // doigt vers la gauche = page à droite
    }), [go]);
  return <GestureDetector gesture={pan}><View style={{ flex: 1 }} collapsable={false}>{children}</View></GestureDetector>;
}

/**
 * Ouverture d'une page : le fond et l'en-tête partent tout de suite (l'animation native démarre sans attendre),
 * le contenu est construit à l'image suivante. Avant, le toucher attendait que toute la page soit construite.
 */
function NextFrame({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  React.useEffect(() => { const id = requestAnimationFrame(() => setOk(true)); return () => cancelAnimationFrame(id); }, []);
  return ok ? <>{children}</> : null;
}

function Tabs() {
  // Les onglets n'ont plus de barre de titre : chaque page porte son en-tête commun (PageHeader), à la même place.
  const headerH = useSafeAreaInsets().top + 4;
  // Préchauffage : une fois l'appli au repos, les onglets sont montés l'un après l'autre en arrière-plan,
  // pour que le premier passage sur chacun soit instantané (au lieu de construire la page au moment du toucher).
  const [warm, setWarm] = useState(0);
  React.useEffect(() => {
    if (warm >= 3) return;
    const t = setTimeout(() => setWarm((w) => w + 1), warm === 0 ? 3500 : 900);
    return () => clearTimeout(t);
  }, [warm]);
  return (
      <View style={{ flex: 1 }}>
        {/* Un seul bassin de lumière pour les 4 onglets (avant : un canevas plein écran par onglet) */}
        <SourcePool top={headerH + (Platform.OS === 'ios' ? 40 : 60)} />
        <Tab.Navigator tabBar={(p) => <TabBar {...p} />} screenLayout={({ children, route, navigation }) => (
          <View style={{ flex: 1 }}>
            <Decor route={route.name} />
            <SwipeTabs navigation={navigation} route={route}><View style={{ flex: 1, paddingTop: headerH }}><KeyboardLift>{children}</KeyboardLift></View></SwipeTabs>
          </View>)} screenOptions={{
          sceneStyle: { backgroundColor: 'transparent' }, freezeOnBlur: true, headerShown: false,
          // On traverse la serre : la page glisse dans le sens de l'onglet, comme une caméra qui passe d'une pièce à l'autre.
          // Courte (240 ms) et sur le thread natif ; la page quittée s'efface vite pour ne pas composer deux pages lourdes longtemps.
          animation: 'shift', transitionSpec: { animation: 'timing', config: { duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1) } },
          sceneStyleInterpolator: ({ current }: any) => ({ sceneStyle: {
            opacity: current.progress.interpolate({ inputRange: [-1, -0.3, 0, 0.3, 1], outputRange: [0, 0, 1, 0, 0] }),
            transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-SCREEN_W * 0.22, 0, SCREEN_W * 0.22] }) }],
          } }),
          headerStyle: { backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 }, headerTitleStyle: { color: c.text, fontFamily: font.display, fontSize: 20 },
        }}>
          <Tab.Screen name="Accueil" component={Dashboard} options={{ title: '' }} />
          <Tab.Screen name="Journal" component={Journal} options={{ lazy: warm < 1 }} />
          <Tab.Screen name="Photo" component={Capture} options={{ title: 'Ajouter un repas' }} />
          <Tab.Screen name="Sport" component={Training} options={{ title: '', lazy: warm < 2 }} />
          <Tab.Screen name="Progrès" component={Progress} options={{ lazy: warm < 3 }} />
        </Tab.Navigator>
      </View>);
}

/** Services de fond (notifications, sauvegarde, widgets, Santé, file hors-ligne). Isolés ici : quand les données changent,
 *  seul ce petit composant se redessine, plus toute la navigation (avant : chaque repas ajouté redessinait l'appli). */
function Services() {
  usePerfSettings();
  const { say } = useOrbActions();
  const { ready, settings, addMeal } = useStore();
  React.useEffect(() => { startNetMonitor(); }, []);
  const hooks = React.useRef({ addMeal, say }); hooks.current = { addMeal, say };
  React.useEffect(() => (ready ? watchQueue({ addMeal: (m) => hooks.current.addMeal(m), say: (t, k) => hooks.current.say(t, k) }) : undefined), [ready]);
  useSmartNotifications();
  useAutoUpdate();
  const live = React.useRef(settings.cloudBackup); live.current = settings.cloudBackup;
  React.useEffect(() => { startAutoBackup(() => live.current); }, []);
  publishWidgetSnapshot(useDay());
  useHealthSync();
  React.useEffect(() => { startLiveNotif(); }, []);
  return null;
}
function FirstRun() {
  const { ready, settings, setSettings } = useStore();
  if (!ready) return null;
  // Olos se présente une fois (avant le profil au premier lancement, ou une fois après la mise à jour)
  if (!settings.olosPresented) return <OlosPresentation onDone={() => setSettings({ ...settings, olosPresented: true })} />;
  if (!settings.onboarded) return <Onboarding />;
  return null;
}

function Shell() {
  const { setRoute } = useOrbActions();
  // En-tête transparent : le décor passe dessous, le contenu commence sous l'en-tête.
  const headerH = useSafeAreaInsets().top + (Platform.OS === 'ios' ? 44 : 64);
  const insBottom = useSafeAreaInsets().bottom;
  // Pages empilées : un « dock » en bas de page où Olos se pose (le contenu s'arrête au-dessus, rien n'est jamais caché).
  const dockH = Math.max(insBottom, 8) + 74;
  const stackLayout = React.useCallback(({ children, route }: any) => {
    const dock = route.name !== 'Tabs' && !NO_DOCK.includes(route.name);
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Backdrop />
        <View style={{ flex: 1, paddingBottom: dock ? dockH : 0 }}>{route.name === 'Tabs' ? children : <KeyboardLift><NextFrame>{children}</NextFrame></KeyboardLift>}</View>
        {dock && <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.94)']} locations={[0, 0.4]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: dockH + 18 }} />}
      </View>);
  }, [dockH]);
  talk.open = () => { if (nav.getCurrentRoute()?.name !== 'Olos') nav.navigate('Olos'); };
  return (
    <NavigationContainer navigationInChildEnabled theme={theme} ref={nav} linking={LINKING} onReady={() => setRoute(nav.getCurrentRoute()?.name ?? 'Accueil')} onStateChange={() => { setRoute(nav.getCurrentRoute()?.name ?? 'Accueil'); onNavDepth(nav.getRootState()?.routes?.length ?? 1); }}>
      <View style={{ flex: 1 }} onStartShouldSetResponderCapture={(e) => { noteTouch(e.nativeEvent.pageX, e.nativeEvent.pageY); return false; }}>
      <Stack.Navigator screenLayout={stackLayout} screenOptions={{
        freezeOnBlur: true,
        headerTransparent: true, headerShadowVisible: false, headerTintColor: c.text, headerBackButtonDisplayMode: 'minimal',
        headerStyle: { backgroundColor: 'rgba(9,8,12,0.78)' }, headerTitleStyle: { color: c.text, fontFamily: font.display, fontSize: 18 },
        contentStyle: { backgroundColor: 'transparent', paddingTop: headerH }, animation: 'fade_from_bottom', animationDuration: 320,
      }}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="Connexion" component={Auth} options={{ title: 'Connexion' }} />
        <Stack.Screen name="Profil" component={ProfileScreen} options={{ title: 'Mon compte' }} />
        <Stack.Screen name="ComptePlan" component={ComptePlan} options={{ title: 'Mon plan' }} />
        <Stack.Screen name="ComptePrefs" component={ComptePrefs} options={{ title: 'Préférences' }} />
        <Stack.Screen name="CompteNotifs" component={CompteNotifs} options={{ title: 'Notifications' }} />
        <Stack.Screen name="CompteSante" component={CompteSante} options={{ title: 'Santé Connect' }} />
        <Stack.Screen name="CompteSync" component={CompteSync} options={{ title: 'Sauvegarde' }} />
        <Stack.Screen name="CompteExport" component={CompteExport} options={{ title: 'Exporter mes données' }} />
        <Stack.Screen name="CompteSuppr" component={CompteSuppr} options={{ title: 'Supprimer mon compte' }} />
        <Stack.Screen name="CompteAide" component={CompteAide} options={{ title: 'Questions fréquentes' }} />
        <Stack.Screen name="CompteDoc" component={CompteDoc} options={{ title: '' }} />
        <Stack.Screen name="CompteDev" component={CompteDev} options={{ title: 'Outils développeur' }} />
        <Stack.Screen name="MotDePasse" component={MotDePasse} options={{ title: 'Mot de passe oublié' }} />
        <Stack.Screen name="Ajouter" component={AddFood} options={{ title: 'Ajouter un aliment' }} />
        <Stack.Screen name="Analyse" component={Analyse} options={{ title: 'Analyse' }} />
        <Stack.Screen name="Portion" component={QuickPortion} options={{ title: 'Portion' }} />
        <Stack.Screen name="Produit" component={Produit} options={{ title: 'Analyse du produit' }} />
        <Stack.Screen name="Scan" component={Scan} options={{ title: 'Scanner' }} />
        <Stack.Screen name="Recettes" component={Recettes} options={{ title: 'Recettes' }} />
        <Stack.Screen name="Dictée" component={Dictee} options={{ title: 'Dictée' }} />
        <Stack.Screen name="RaccourciSeance" component={RaccourciSeance} options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="Séance" component={Seance} options={{ title: '' }} />
        <Stack.Screen name="Carnet" component={Carnet} options={{ title: 'Carnet' }} />
        <Stack.Screen name="SeanceIA" component={SeanceIA} options={{ title: 'Séance Olos' }} />
        <Stack.Screen name="Olos" component={OlosChat} options={{ title: 'Olos' }} />
        <Stack.Screen name="Menu" component={MenuResto} options={{ title: 'Menu du restaurant' }} />
        <Stack.Screen name="Cardio" component={Workouts} options={{ title: 'Cardio et sport' }} />
        <Stack.Screen name="ProgPoids" component={PoidsPage} options={{ title: 'Poids' }} />
        <Stack.Screen name="ProgCorps" component={CorpsPage} options={{ title: 'Corps' }} />
        <Stack.Screen name="ProgPhotos" component={PhotosPage} options={{ title: 'Photos' }} />
        <Stack.Screen name="ProgSommeil" component={SommeilPage} options={{ title: 'Sommeil' }} />
        <Stack.Screen name="ProgNutrition" component={NutritionPage} options={{ title: 'Nutrition' }} />
        <Stack.Screen name="ProgForce" component={ForcePage} options={{ title: 'Force' }} />
        <Stack.Screen name="ProgSuppl" component={SupplPage} options={{ title: 'Compléments' }} />
        <Stack.Screen name="BilanHebdo" component={WeeklyReview} options={{ title: 'Bilan hebdo' }} />
        <Stack.Screen name="ProgBilan" component={BilanPage} options={{ title: 'Bilan' }} />
        <Stack.Screen name="SportProgramme" component={Programme} options={{ title: 'Séance' }} />
        <Stack.Screen name="SportEditeur" component={Editeur} options={{ title: 'Nouvelle séance' }} />
        <Stack.Screen name="SportBiblio" component={Biblio} options={{ title: 'Exercices' }} />
        <Stack.Screen name="SportExercice" component={Exercice} options={{ title: 'Exercice' }} />
        <Stack.Screen name="SportMarche" component={Marche} options={{ title: 'Marche' }} />
        <Stack.Screen name="SportSuppl" component={Suppl} options={{ title: 'Compléments' }} />
        <Stack.Screen name="SportNouvelExo" component={NouvelExo} options={{ title: 'Créer un exercice' }} />
        <Stack.Screen name="SportLive" component={LiveScreen} options={{ headerShown: false, animation: 'slide_from_bottom', gestureEnabled: false, contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="SportBilan" component={Bilan} options={{ title: 'Bilan', headerBackVisible: false, gestureEnabled: false, animation: 'fade' }} />
      </Stack.Navigator>
      </View>
      <NetStatus onReview={() => nav.navigate('Analyse', { review: true })} />
      <LiveTicker />
      <EnergyFX />
      <AbsorbFX />
      <Gamification />
      <UpdateBanner />
      <MorphLayer />
      <Services />
      <PerfHud />
      <FirstRun />
      <Olos />
      <SheetHost />
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsOk] = useFonts({
    Geist_400Regular, Geist_500Medium, Geist_600SemiBold,
    // Police maison Holmos (titres et chiffres), générée par scripts/gen-font.py
    'HolmosDisplay-Medium': require('./assets/fonts/HolmosDisplay-Medium.ttf'),
    'HolmosDisplay-Light': require('./assets/fonts/HolmosDisplay-Light.ttf'),
    'HolmosLumen-Light': require('./assets/fonts/HolmosLumen-Light.ttf'),
    'HolmosLumen-Medium': require('./assets/fonts/HolmosLumen-Medium.ttf'),
  });
  const [splash, setSplash] = useState(true);
  if (!fontsOk) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <StoreProvider>
          <OrbProvider>
            <Shell />
            {splash && <SplashSerre onDone={() => setSplash(false)} />}
          </OrbProvider>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
