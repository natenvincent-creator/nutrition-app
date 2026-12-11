import React from 'react';
import { Pressable, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StoreProvider } from './src/store';
import { c } from './src/ui';
import Dashboard from './src/screens/Dashboard';
import Journal from './src/screens/Journal';
import AddFood from './src/screens/AddFood';
import Workouts from './src/screens/Workouts';
import Training from './src/screens/Training';
import Capture from './src/screens/Capture';
import { Orb } from './src/Orb';
import Progress from './src/screens/Progress';
import ProfileScreen from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: c.bg, card: c.card, primary: c.accent } };
const hidden = { tabBarButton: () => null }; // écrans accessibles sans onglet

const CameraButton = (props: any) => (
  <Pressable onPress={props.onPress} style={{ top: -16, width: 64, height: 64, borderRadius: 32, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 26, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#fff' }} />
  </Pressable>);

export default function App() {
  return (
    <StoreProvider>
      <NavigationContainer theme={theme}>
        <StatusBar style="light" />
        <Tab.Navigator screenOptions={{ tabBarActiveTintColor: c.accent }}>
          <Tab.Screen name="Accueil" component={Dashboard} />
          <Tab.Screen name="Journal" component={Journal} />
          <Tab.Screen name="Photo" component={Capture} options={{ tabBarButton: CameraButton, tabBarLabel: '' }} />
          <Tab.Screen name="Sport" component={Training} />
          <Tab.Screen name="Progrès" component={Progress} />
          <Tab.Screen name="Profil" component={ProfileScreen} options={hidden} /> {/* TODO : accès par l'en-tête */}
          <Tab.Screen name="Ajouter" component={AddFood} options={hidden} />
          <Tab.Screen name="Cardio" component={Workouts} options={hidden} />
        </Tab.Navigator>
        <Orb progress={0.5} />{/* TODO : progress/mood depuis le store */}
      </NavigationContainer>
    </StoreProvider>
  );
}
