import { Bench } from './src/bench';
import { JungleBack } from './src/plants';
import { startLiveNotif } from './src/sport/liveNotif';
import Marche from './src/screens/sport/Marche';
import React, { useState } from 'react';
import { View, Pressable, Platform, Text, Easing, Dimensions } from 'react-native';
const SCREEN_W = Dimensions.get('window').width;
// Pages with horizontal sliders keep a thin edge zone so dragging a slider never goes back.
/** Pages qu'on balaie du doigt dans les deux sens : le geste de retour de l'appli y est coupé (la flèche et le retour du téléphone restent). */
const SWIPE_PAGES = ['SportExercice', 'SportFinishers', 'SportPrete'];
const NARROW_BACK = ['Analyse', 'Portion', 'Produit', 'Scan', 'ProgSommeil', 'ProgPhotos'];
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useAutoUpdate, UpdateBanner } from './src/updates';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { hTick } from './src/haptics';
import { DockSlot, FooterSlot, dockHeight } from './src/nav/footer';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createPagerTabs } from './src/nav/PagerTabs';
import { createStackNavigator } from '@react-navigation/stack';
import { CLOSE, OPEN, fade, fromBottom, fromLeft, fromRect, noAnim, originFor, slide } from './src/nav/transitions';
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { StoreProvider } from './src/store';
import { CrashGuard } from './src/CrashGuard';
import { c, font } from './src/ui';
import { Icon } from './src/icons';
import { TabBar } from './src/TabBar';
import { useDay } from './src/lib/day';
import { OrbProvider, useOrbActions } from './src/orb/OrbContext';
import { MorphLayer, noteTouch, onNavDepth } from './src/morph';
import { Olos } from './src/orb/Orb';
import { VieHost } from './src/vie/VieHost';
import { noteActivity } from './src/vie/activite';
import { SplashSerre } from './src/orb/SplashSerre';
import { StartupWatch } from './src/startupGuard';
import { afterIntro, useIntroDone } from './src/orb/intro/gate';
import { AbsorbFX } from './src/orb/AbsorbFX';
import { EnergyFX } from './src/orb/EnergyFX';
import { SourcePool } from './src/orb/SourcePool';
import { Backdrop, Decor } from './src/Backdrop';
import { Gamification } from './src/Gamification';
import { Ambiance } from './src/orb/ambiance';
import { useSmartNotifications } from './src/services/smart';
import { useReminders } from './src/services/reminders';
import { CompteNotifs } from './src/screens/account/Rappels';
import Onboarding from './src/screens/Onboarding';
import Auth from './src/screens/Auth';
import Amis from './src/screens/amis/Amis';
import AmisInviter from './src/screens/amis/Inviter';
import { FriendsSync } from './src/friends/FriendsSync';
import { HAS_BACKEND } from './src/config';
import OlosPresentation from './src/screens/OlosPresentation';
import { ComptePlan, ComptePrefs, CompteSante, CompteSync, CompteExport, CompteSuppr, CompteAide, CompteDoc, CompteDev } from './src/screens/account/Pages';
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
import Historique from './src/screens/sport/Historique';
import SeanceIA from './src/screens/SeanceIA';
import Suppl from './src/screens/Supplements';
import OlosChat from './src/screens/Olos';
import WeeklyReview from './src/screens/WeeklyReview';
import MenuResto from './src/screens/MenuResto';
import ProteinPrices from './src/screens/ProteinPrices';
import RetroMois from './src/screens/RetroMois';
import { talk } from './src/orb/talk';
import Analyse from './src/screens/Analyse';
import Journee from './src/screens/Journee';
import PointMatin from './src/screens/PointMatin';
import QuickPortion from './src/screens/QuickPortion';
import Dictee from './src/screens/Dictee';
import DecrirePlat from './src/screens/DecrirePlat';
import Seance from './src/screens/Seance';
import Scan from './src/screens/Scan';
import ScanHome from './src/screens/ScanHome';
import Produit from './src/screens/Produit';
import Recettes from './src/screens/Recettes';
import Capture from './src/screens/Capture';
import Progress from './src/screens/Progress';
import { CorpsPage, PhotosPage, PoidsPage } from './src/screens/progress/Pages1';
import { BilanPage, ForcePage, NutritionPage } from './src/screens/progress/Pages2';
import SommeilPage from './src/screens/progress/Sommeil';
import ProfileScreen from './src/screens/ProfileScreen';
import Programme from './src/screens/sport/Programme';
import Editeur from './src/screens/sport/Editeur';
import Relecture from './src/screens/sport/Relecture';
import Pretes from './src/screens/sport/Pretes';
import Complet from './src/screens/sport/Complet';
import Prete from './src/screens/sport/Prete';
import Biblio from './src/screens/sport/Biblio';
import Exercice from './src/screens/sport/Exercice';
import LiveScreen from './src/screens/sport/Live';
import Bilan from './src/screens/sport/Bilan';
import NouvelExo from './src/screens/sport/NouvelExo';
import Mal from './src/screens/sport/Mal';
import Cycle from './src/screens/sport/Cycle';
import Courbe from './src/screens/sport/Courbe';
import { Creer as SportCreer, MesSeances as SportMesSeances, Semaine as SportSemaine } from './src/screens/sport/Hub';
import ProgResume from './src/screens/progress/Resume';
import Recup from './src/screens/sport/Recup';
import MuscleScreen from './src/screens/sport/Muscle';
import RoutineScreen from './src/screens/sport/Routine';
import Avant from './src/screens/sport/Avant';
import Finishers from './src/screens/sport/Finishers';
import { LiveTicker } from './src/sport/kit';
import { CookTicker } from './src/cuisine/parts';
import Recette from './src/screens/Recette';
import Cuisiner from './src/screens/Cuisiner';
import Frigo from './src/screens/Frigo';
import { KeyboardLift, startKeyboard, useKeyboardOpen } from './src/keyboard';
import { warmFoodIndex } from './src/lib/foodSearch';
import { PerfHud, PerfProbe, perf, usePerfSettings } from './src/perf';
import { SheetHost } from './src/kit';
import { ShortcutsHost } from './src/Shortcuts';
import NiveauForce from './src/screens/NiveauForce';
import Simulateur from './src/screens/Simulateur';
import Plante from './src/screens/Plante';

startKeyboard();

/** Onglets qui suivent le doigt (bande de pages) ; Photo s'ouvre par-dessus. */
const Tab = createPagerTabs();
const PAGES = ['Accueil', 'Journal', 'Sport', 'Progrès'];
/** Pages qui gèrent elles-mêmes le bas de l'écran (séance en direct : barre de musique avec la place d'Olos). */
const NO_DOCK = ['Olos', 'Produit', 'SportLive', 'RaccourciSeance', 'Analyse', 'Recette', 'Cuisiner', 'Frigo', 'Connexion', 'MotDePasse'];
/** Pages plein écran : elles passent sous la barre d'état et placent elles-mêmes leur contenu. */
const FULL = ['Tabs', 'SportLive', 'Analyse', 'Cuisiner', 'Profil'];
const Stack = createStackNavigator();
const nav = createNavigationContainerRef<any>();
/** Liens profonds (widgets d'écran d'accueil) : holmos://photo, ajouter, scan (page Scan), dictee, seance, progres, accueil. */
const LINKING = { prefixes: ['holmos://'], config: { screens: { Tabs: { screens: { Accueil: 'accueil', Produits: 'scan', Photo: 'photo', 'Progrès': 'progres' } }, Ajouter: 'ajouter', Profil: 'profil', 'Dictée': 'dictee', RaccourciSeance: 'seance', SportLive: 'live' } } };
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: 'transparent', card: 'transparent', primary: c.accent, text: c.text, border: 'transparent' } };

// Les 5 onglets. Toutes les autres pages s'ouvrent PAR-DESSUS (pile), le retour ramène exactement où on était.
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
  const introDone = useIntroDone(); // jamais pendant l'intro : construire une page la ferait saccader
  React.useEffect(() => {
    if (warm >= 3 || !introDone) return;
    const t = setTimeout(() => setWarm((w) => w + 1), warm === 0 ? 1500 : 900);
    return () => clearTimeout(t);
  }, [warm, introDone]);
  return (
      <View style={{ flex: 1 }}>
        {/* Un seul bassin de lumière pour les 4 onglets (avant : un canevas plein écran par onglet) */}
        <SourcePool top={headerH + (Platform.OS === 'ios' ? 40 : 60)} />
        <Tab.Navigator pages={PAGES} inset={['Produits']} tabBar={(p: any) => <TabBar {...p} />} screenLayout={({ children, route }: any) => (
          <View style={{ flex: 1 }}>
            {PAGES.includes(route.name) ? <Decor route={route.name} /> : route.name === 'Produits' ? <Decor route="Journal" /> : null}
            <View style={{ flex: 1, paddingTop: route.name === 'Photo' ? 0 : headerH }}><KeyboardLift>{children}</KeyboardLift></View>
          </View>)}>
          <Tab.Screen name="Accueil" component={Dashboard} />
          <Tab.Screen name="Journal" component={Journal} options={{ lazy: warm < 1 }} />
          <Tab.Screen name="Produits" component={ScanHome} />
          <Tab.Screen name="Photo" component={Capture} />
          <Tab.Screen name="Sport" component={Training} options={{ lazy: warm < 2 }} />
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
  // l'index de recherche d'aliments se prépare au repos (voir warmFoodIndex), pas à la première recherche
  React.useEffect(() => { let t: ReturnType<typeof setTimeout>; const off = afterIntro(() => { t = setTimeout(warmFoodIndex, perf.low ? 8000 : 5000); }); return () => { off(); clearTimeout(t); }; }, []);
  const hooks = React.useRef({ addMeal, say }); hooks.current = { addMeal, say };
  React.useEffect(() => (ready ? watchQueue({ addMeal: (m) => hooks.current.addMeal(m), say: (t, k) => hooks.current.say(t, k) }) : undefined), [ready]);
  useSmartNotifications();
  useReminders(nav);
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
  if (!settings.onboarded) return <Onboarding onAccount={(create) => { if (nav.isReady()) nav.navigate('Connexion', { create }); }} />;
  return null;
}


/** Voile léger derrière le titre : lisible sur les feuilles, sans bande qui coupe le décor. */
const HeaderShade = () => <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0.72)', 'rgba(9,8,12,0)']} style={{ flex: 1 }} />;

/**
 * Cadre d'une page empilée. Une page qui défile (KScroll) descend jusqu'au bas de l'écran, derrière Olos ; les autres s'arrêtent
 * au-dessus de lui. Rien n'est réservé quand le clavier est ouvert (sinon le vide s'ajoute à la hauteur du clavier).
 */
function StackFrame({ children, route, dockH, headerH }: any) {
  const kbOpen = useKeyboardOpen();
  const [taken, setTaken] = React.useState(false); // la page a posé son bouton dans la bande du bas
  const dock = route.name !== 'Tabs' && !NO_DOCK.includes(route.name) && !kbOpen && !taken;
  const [under, setUnder] = React.useState(false); // la page défile sous Olos et garde elle-même sa place
  const slot = React.useMemo(() => ({ h: dock ? dockH : 0, take: setUnder }), [dock, dockH]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Le halo de lumière reste aux onglets ; les sous-pages ont leur coin de jungle et leur propre scène. */}
      {route.name === 'Tabs' ? <Backdrop /> : <JungleBack route={route.name} />}
      <View style={{ flex: 1, paddingTop: FULL.includes(route.name) ? 0 : headerH, paddingBottom: dock && !under ? dockH : 0 }}>{route.name === 'Tabs' ? children : <FooterSlot.Provider value={setTaken}><DockSlot.Provider value={slot}><KeyboardLift><NextFrame>{children}</NextFrame></KeyboardLift></DockSlot.Provider></FooterSlot.Provider>}</View>
      {dock && under && <LinearGradient pointerEvents="none" colors={['rgba(9,8,12,0)', 'rgba(9,8,12,0.94)', 'rgba(9,8,12,0.94)']} locations={[0, 0.42, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: dockH }} />}
    </View>);
}

const Shell = React.memo(function Shell() {
  const { setRoute } = useOrbActions();
  // En-tête transparent : le décor passe dessous, le contenu commence sous l'en-tête.
  const headerH = useSafeAreaInsets().top + (Platform.OS === 'ios' ? 44 : 64);
  const insBottom = useSafeAreaInsets().bottom;
  // Pages empilées : un « dock » en bas de page où Olos se pose (le contenu s'arrête au-dessus, rien n'est jamais caché).
  const dockH = dockHeight(insBottom);
  const stackLayout = React.useCallback(({ children, route }: any) => <StackFrame route={route} dockH={dockH} headerH={headerH}>{children}</StackFrame>, [dockH, headerH]);
  talk.open = () => { if (nav.getCurrentRoute()?.name !== 'Olos') nav.navigate('Olos'); };
  return (
    <NavigationContainer navigationInChildEnabled theme={theme} ref={nav} linking={LINKING} onReady={() => setRoute(nav.getCurrentRoute()?.name ?? 'Accueil')} onStateChange={() => { setRoute(nav.getCurrentRoute()?.name ?? 'Accueil'); onNavDepth(nav.getRootState()?.routes?.length ?? 1); }}>
      <View style={{ flex: 1 }} onStartShouldSetResponderCapture={(e) => { noteTouch(e.nativeEvent.pageX, e.nativeEvent.pageY); return false; }}>
      <Stack.Navigator screenLayout={stackLayout} screenOptions={({ route }) => {
        // La page naît du bloc touché et y retourne ; retour en glissant depuis le bord gauche (la page suit le doigt).
        const o = originFor(route.key);
        return {
          freezeOnBlur: true, headerMode: 'screen',
          headerTransparent: true, headerShadowVisible: false, headerTintColor: c.text, headerBackButtonDisplayMode: 'minimal',
          headerStyle: { backgroundColor: 'transparent' }, headerBackground: HeaderShade, headerTitleStyle: { color: c.text, fontFamily: font.display, fontSize: 18 },
          cardStyle: { flex: 1, backgroundColor: 'transparent' }, cardOverlayEnabled: true, cardShadowEnabled: false,
          gestureEnabled: !SWIPE_PAGES.includes(route.name), gestureDirection: 'horizontal', gestureResponseDistance: NARROW_BACK.includes(route.name) ? 36 : Math.round(SCREEN_W * 0.4),
          cardStyleInterpolator: route.name === 'SportExercice' ? fromLeft : o ? fromRect(o) : slide, transitionSpec: { open: OPEN, close: CLOSE },
        };
      }}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, cardStyleInterpolator: noAnim }} />
        <Stack.Screen name="Connexion" component={Auth} options={{ title: 'Connexion' }} />
        <Stack.Screen name="Profil" component={ProfileScreen} options={{ title: 'Mon compte' }} />
        <Stack.Screen name="ComptePlan" component={ComptePlan} options={{ title: 'Mon plan' }} />
        <Stack.Screen name="ComptePrefs" component={ComptePrefs} options={{ title: 'Préférences' }} />
        <Stack.Screen name="CompteNotifs" component={CompteNotifs} options={{ title: 'Rappels' }} />
        <Stack.Screen name="CompteSante" component={CompteSante} options={{ title: 'Santé Connect' }} />
        <Stack.Screen name="CompteSync" component={CompteSync} options={{ title: 'Sauvegarde' }} />
        <Stack.Screen name="CompteExport" component={CompteExport} options={{ title: 'Exporter mes données' }} />
        <Stack.Screen name="CompteSuppr" component={CompteSuppr} options={{ title: 'Supprimer mon compte' }} />
        <Stack.Screen name="CompteAide" component={CompteAide} options={{ title: 'Questions fréquentes' }} />
        <Stack.Screen name="CompteDoc" component={CompteDoc} options={{ title: '' }} />
        <Stack.Screen name="CompteDev" component={CompteDev} options={{ title: 'Outils développeur' }} />
        <Stack.Screen name="MotDePasse" component={MotDePasse} options={{ title: 'Mot de passe oublié' }} />
        <Stack.Screen name="Ajouter" component={AddFood} options={{ title: 'Ajouter un aliment' }} />
        <Stack.Screen name="Analyse" component={Analyse} options={{ headerShown: false, cardStyleInterpolator: noAnim, gestureEnabled: false }} />
        <Stack.Screen name="Matin" component={PointMatin} options={{ title: 'Le point du matin' }} />
        <Stack.Screen name="Journee" component={Journee} options={{ title: 'Toute ma journée' }} />
        <Stack.Screen name="Portion" component={QuickPortion} options={{ title: 'Portion' }} />
        <Stack.Screen name="Produit" component={Produit} options={{ title: 'Note du produit' }} />
        <Stack.Screen name="Scan" component={Scan} options={{ title: 'Ajouter en scannant' }} />
        <Stack.Screen name="Recettes" component={Recettes} options={{ title: 'Recettes' }} />
        <Stack.Screen name="Recette" component={Recette} options={{ title: '' }} />
        <Stack.Screen name="Frigo" component={Frigo} options={{ title: 'Mon frigo' }} />
        <Stack.Screen name="Cuisiner" component={Cuisiner} options={{ headerShown: false, cardStyleInterpolator: fromBottom, gestureEnabled: false }} />
        <Stack.Screen name="Dictée" component={Dictee} options={{ title: 'Dictée' }} />
        <Stack.Screen name="DecrirePlat" component={DecrirePlat} options={{ title: 'Décrire ton repas' }} />
        <Stack.Screen name="RaccourciSeance" component={RaccourciSeance} options={{ headerShown: false, cardStyleInterpolator: noAnim, gestureEnabled: false }} />
        <Stack.Screen name="Séance" component={Seance} options={{ title: '' }} />
        <Stack.Screen name="Carnet" component={Carnet} options={{ title: 'Saisie rapide' }} />
        <Stack.Screen name="SeanceIA" component={SeanceIA} options={{ title: 'Séance Olos' }} />
        <Stack.Screen name="Olos" component={OlosChat} options={{ title: 'Olos' }} />
        <Stack.Screen name="Menu" component={MenuResto} options={{ title: 'Menu du restaurant' }} />
        <Stack.Screen name="RetroMois" component={RetroMois} options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="NiveauForce" component={NiveauForce} options={{ title: 'Niveau de force' }} />
        <Stack.Screen name="Simulateur" component={Simulateur} options={{ title: 'Simulateur' }} />
        <Stack.Screen name="Plante" component={Plante} options={{ title: 'Ta plante' }} />
        <Stack.Screen name="ProteinPrices" component={ProteinPrices} options={{ title: 'Protéines pas chères' }} />
        <Stack.Screen name="Cardio" component={Workouts} options={{ title: 'Cardio et sport' }} />
        <Stack.Screen name="ProgPoids" component={PoidsPage} options={{ title: 'Poids' }} />
        <Stack.Screen name="ProgCorps" component={CorpsPage} options={{ title: 'Corps' }} />
        <Stack.Screen name="ProgResume" component={ProgResume} options={{ title: 'Mes chiffres' }} />
        <Stack.Screen name="ProgPhotos" component={PhotosPage} options={{ title: 'Photos' }} />
        <Stack.Screen name="ProgSommeil" component={SommeilPage} options={{ title: 'Sommeil' }} />
        <Stack.Screen name="ProgNutrition" component={NutritionPage} options={{ title: 'Nutrition' }} />
        <Stack.Screen name="ProgForce" component={ForcePage} options={{ title: 'Force' }} />
        <Stack.Screen name="BilanHebdo" component={WeeklyReview} options={{ title: 'Bilan hebdo' }} />
        <Stack.Screen name="ProgBilan" component={BilanPage} options={{ title: 'Bilan' }} />
        <Stack.Screen name="SportProgramme" component={Programme} options={{ title: 'Séance' }} />
        <Stack.Screen name="SportEditeur" component={Editeur} options={{ title: 'Nouvelle séance' }} />
        <Stack.Screen name="SportRelecture" component={Relecture} options={{ title: 'La relecture d’Olos' }} />
        <Stack.Screen name="SportComplet" component={Complet} options={{ title: 'Programmes complets' }} />
        <Stack.Screen name="SportPretes" component={Pretes} options={{ title: 'Séances prêtes' }} />
        <Stack.Screen name="SportPrete" component={Prete} options={{ title: 'Séance prête' }} />
        <Stack.Screen name="SportBiblio" component={Biblio} options={{ title: 'Exercices' }} />
        <Stack.Screen name="SportExercice" component={Exercice} options={{ title: 'Exercice' }} />
        <Stack.Screen name="SportCreer" component={SportCreer} options={{ title: 'Créer une séance' }} />
        <Stack.Screen name="SportMesSeances" component={SportMesSeances} options={{ title: 'Mes séances' }} />
        <Stack.Screen name="SportSemaine" component={SportSemaine} options={{ title: 'Ma semaine' }} />
        <Stack.Screen name="SportRecup" component={Recup} options={{ title: 'Récupération' }} />
        <Stack.Screen name="Amis" component={Amis} options={{ title: 'Amis' }} />
        <Stack.Screen name="AmisInviter" component={AmisInviter} options={{ title: 'Inviter un ami' }} />
        <Stack.Screen name="SportCycle" component={Cycle} options={{ title: 'Ton programme' }} />
        <Stack.Screen name="SportCourbe" component={Courbe} options={{ title: 'Ta progression' }} />
        <Stack.Screen name="SportMal" component={Mal} options={{ title: "J'ai mal ici" }} />
        <Stack.Screen name="SportMuscle" component={MuscleScreen} options={{ title: 'Muscle' }} />
        <Stack.Screen name="SportRoutine" component={RoutineScreen} options={{ title: 'Routine' }} />
        <Stack.Screen name="SportAvant" component={Avant} options={{ title: 'Avant de commencer' }} />
        <Stack.Screen name="SportHistorique" component={Historique} options={{ title: 'Historique' }} />
        <Stack.Screen name="SportFinishers" component={Finishers} options={{ title: 'Finishers' }} />
        <Stack.Screen name="SportMarche" component={Marche} options={{ title: 'Marche' }} />
        <Stack.Screen name="SportSuppl" component={Suppl} options={{ title: 'Boutique d’Olos' }} />
        <Stack.Screen name="SportNouvelExo" component={NouvelExo} options={{ title: 'Créer un exercice' }} />
        <Stack.Screen name="SportLive" component={LiveScreen} options={{ headerShown: false, cardStyleInterpolator: fromBottom, gestureEnabled: false }} />
        <Stack.Screen name="SportBilan" component={Bilan} options={{ title: 'Bilan', headerLeft: () => null, gestureEnabled: false, cardStyleInterpolator: fade }} />
      </Stack.Navigator>
      </View>
      <NetStatus onReview={() => nav.navigate('Analyse', { review: true })} />
      <LiveTicker />
      <CookTicker />
      <EnergyFX />
      <AbsorbFX />
      <Gamification />
      <Ambiance />
      <FriendsSync />
      <UpdateBanner />
      <MorphLayer />
      <Services />
      <PerfHud />
      <Bench />
      <PerfProbe />
      <FirstRun />
      <Olos />
      <VieHost />
      <ShortcutsHost />
      <SheetHost />
    </NavigationContainer>
  );
});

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
  const [shown, setShown] = useState(true); // dessinée une fois sous le noir de l'intro (ses images sont prêtes pour la fin), puis cachée tant que le film joue
  if (!fontsOk) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <StoreProvider>
          <OrbProvider>
            <CrashGuard><View onStartShouldSetResponderCapture={() => { noteActivity(); return false; }} style={{ flex: 1, opacity: shown ? 1 : 0 }}><Shell /></View></CrashGuard>
            <StartupWatch armed={!splash} />
            {splash && <SplashSerre onStart={() => setShown(false)} onReveal={() => setShown(true)} onDone={() => setSplash(false)} />}
          </OrbProvider>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
