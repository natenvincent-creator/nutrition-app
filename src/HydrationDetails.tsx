import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { c, font } from './ui';
import { Icon } from './icons';
import { hTap } from './haptics';
import { WaterLog } from './types';
import { SLOTS, preSessionMl, waterByPeriod } from './lib/hydration';

const L = (ml: number) => (ml / 1000).toFixed(1).replace('.', ',');
const sub = { color: c.mute, fontFamily: font.semi, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' as const, marginTop: 12, marginBottom: 6 };

/** Rythme de la journée : l'eau bue (aliments compris) face au repère de l'heure. */
export function PaceLine({ ml, goal, pace, hour }: { ml: number; goal: number; pace: number; hour: number }) {
  const diff = ml - pace, show = hour >= 9 && hour < 23;
  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'visible' }}>
        <View style={{ width: `${Math.min(100, (ml / goal) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: c.cyan }} />
        {show ? <View style={{ position: 'absolute', left: `${Math.min(100, (pace / goal) * 100)}%`, top: -3, width: 2, height: 14, backgroundColor: '#fff', opacity: 0.8 }} /> : null}
      </View>
      {show ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 4 }}>{Math.abs(diff) < 150 ? 'Dans le rythme' : diff > 0 ? `En avance de ${L(diff)} L sur le rythme` : `En retard de ${L(-diff)} L sur le rythme`}<Text style={{ fontSize: 11 }}> (trait blanc)</Text></Text> : null}
    </View>);
}

export function HydrationDetails({ logs, drunk, food, goal, weightKg, sessionAt, hour }: { logs: WaterLog[]; drunk: number; food: number; goal: number; weightKg: number; sessionAt?: string; hour: number }) {
  const [open, setOpen] = React.useState(false);
  const { out, unknown } = waterByPeriod(logs), max = Math.max(250, ...out);
  const [lo, hi] = preSessionMl(weightKg);
  return (
    <View style={{ borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.09)', marginTop: 10 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { hTap(); setOpen(!open); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 11 }}>
        <Text style={{ color: c.accentSoft, fontFamily: font.medium, fontSize: 14 }}>Détails de l'hydratation</Text>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icon name="chevron" size={15} color={open ? c.accentSoft : c.mute} /></View>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(220)}>
          <Text style={sub}>Dans la journée</Text>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end', height: 76 }}>
            {SLOTS.map((sl, i) => {
              const future = hour < sl.from && sl.from > 0, h = out[i] ? 6 + (out[i] / max) * 46 : 3;
              return (
                <View key={sl.label} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 10, marginBottom: 2 }}>{out[i] ? `${out[i]}` : ''}</Text>
                  <View style={{ width: '100%', height: h, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: out[i] ? c.cyan : future ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)' }} />
                  <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginTop: 3 }}>{sl.label} h</Text>
                </View>);
            })}
          </View>
          {unknown > 0 ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginTop: 4 }}>{unknown} mL ajoutés sans heure enregistrée, non placés dans ce graphique.</Text> : null}

          <Text style={sub}>D'où vient l'eau</Text>
          <Line label="Boissons notées" v={drunk} />
          <Line label="Aliments (fruits, yaourts, soupe…)" v={food} note="estimé" />

          {sessionAt ? (<>
            <Text style={sub}>Séance à {sessionAt}</Text>
            <Text style={body}>Avant l'effort : boire lentement environ {lo} à {hi} mL (5 à 7 mL/kg), au moins 4 h avant. Peser avant et après aide à estimer les pertes à remplacer.</Text>
          </>) : null}

          <Text style={sub}>Pourquoi c'est important</Text>
          <Text style={body}>L'eau participe à la régulation de la température et au transport des nutriments. Une perte d'eau notable pendant l'effort peut diminuer les performances.</Text>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 6, lineHeight: 15 }}>Apport total conseillé : 2,5 L/j pour un homme adulte, boissons et aliments compris (EFSA, 2010) ; au moins 1,5 à 2 L d'eau par jour (Anses). Ton objectif de {L(goal)} L se règle dans Profil. Repère avant effort : ACSM, 2007. Information générale, non médicale.</Text>
        </Animated.View>) : null}
    </View>);
}
const body = { color: '#D8D4E8', fontFamily: font.regular, fontSize: 13, lineHeight: 18 };
const Line = ({ label, v, note }: { label: string; v: number; note?: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
    <Text style={{ color: c.text, fontFamily: font.regular, fontSize: 13, flex: 1 }}>{label}{note ? <Text style={{ color: c.mute }}> · {note}</Text> : null}</Text>
    <Text style={{ color: c.text, fontFamily: font.medium, fontSize: 13 }}>{v.toLocaleString('fr-FR')} mL</Text>
  </View>);
