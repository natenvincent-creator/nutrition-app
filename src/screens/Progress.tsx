import React from 'react';
import { ScrollView } from 'react-native';
import { Card, H, T, s } from '../ui';
export default function Progress() {
  return (<ScrollView style={s.screen}><Card><H>Progrès</H>
    <T mute>TODO : pesée hebdo + courbe de tendance (trend), barres kcal/macros, bilans, séries et badges, mensurations.</T></Card></ScrollView>);
}
