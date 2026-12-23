import React, { useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore } from '../store';
import { Icon } from '../icons';
import { Card, PressScale, s } from '../ui';
import { today } from '../lib/nutrition';
import { nextText, plantAt, plantOf } from '../lib/plant';
import { LIGHT, StageTitle, tint } from '../sport/capsule';
import { Dome, DOME_BASE } from '../gadgets/Dome';
import { PLANT_RATIO, PlantArt } from '../gadgets/PlantArt';
import { Pick, g } from '../gadgets/kit';

const AHEAD = [3, 14, 30, 60, 120, 180];

/** Ta plante : elle grandit avec chaque jour noté et ne perd jamais ses feuilles. On peut voir ses prochains stades. */
export default function Plante({ navigation }: any) {
  const { meals, sessions, workouts } = useStore(), { width: W } = useWindowDimensions();
  const p = useMemo(() => plantOf({ meals, sessions, workouts }, today()), [meals, sessions, workouts]);
  const [peek, setPeek] = useState<number | null>(null);
  const shown = useMemo(() => (peek ? plantAt(peek) : p), [peek, p]);
  useLayoutEffect(() => { navigation.setOptions({ headerTitleAlign: 'left', headerTitle: () => <StageTitle title="Ta plante" sub="Ta régularité" /> }); }, []);
  const dw = W - 32, dh = Math.min(420, dw * 1.02), pw = Math.min(dw * 0.84, (dh * DOME_BASE - 70) * PLANT_RATIO), next = nextText(p);
  const ahead = AHEAD.filter((d) => d > p.days).slice(0, 3);
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
      <Dome w={dw} h={dh} col={LIGHT.mint}>
        <View accessible accessibilityLabel={`Ta plante : ${shown.name}`} style={{ position: 'absolute', left: (dw - pw) / 2, bottom: dh * (1 - DOME_BASE) }}><PlantArt p={shown} w={pw} live /></View>
      </Dome>
      {ahead.length ? <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
        <Pick flex col={LIGHT.mint} label="Aujourd'hui" on={!peek} onPress={() => setPeek(null)} />
        {ahead.map((d) => <Pick key={d} flex col={LIGHT.mint} label={`Jour ${d}`} on={peek === d} onPress={() => setPeek(d)} />)}
      </View> : null}
      <Card pad={16} accent={LIGHT.mint} style={{ marginBottom: 10, borderWidth: 1, borderColor: `${LIGHT.mint}40`, backgroundColor: tint(LIGHT.mint, 0.07) }}>
        <Text style={[g.eye, { color: peek ? LIGHT.mint : LIGHT.violet }]}>{peek ? `Aperçu, dans ${peek - p.days} jour${peek - p.days > 1 ? 's' : ''} noté${peek - p.days > 1 ? 's' : ''}` : `${p.days} jour${p.days > 1 ? 's' : ''} noté${p.days > 1 ? 's' : ''}`}</Text>
        <Text accessibilityRole="header" style={[g.title, { marginTop: 2 }]}>{shown.name}</Text>
        <Text style={[g.body, { marginTop: 6 }]}>Un jour compte dès que tu notes un repas ou une séance. Si tu fais une pause, la plante t'attend : elle ne perd jamais ses feuilles.</Text>
      </Card>
      {next ? <PressScale onPress={() => (p.todayDone ? setPeek(p.next!.at) : navigation.navigate('Ajouter'))}><Card pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <View style={st.badge}><Icon name={p.todayDone ? 'eye' : 'plus'} size={19} color={LIGHT.mint} /></View>
          <View style={{ flex: 1 }}><Text style={g.head}>{next.title}</Text><Text style={g.small}>{next.sub}</Text></View>
          <Icon name="chevron" size={16} color="#A29DB3" />
        </View>
      </Card></PressScale> : <Card pad={14}><Text style={g.body}>Ta plante a tout donné : {p.days} jours notés. Merci d'en avoir pris soin.</Text></Card>}
    </ScrollView>);
}

/** Petite carte pour l'accueil : la plante d'aujourd'hui et ce qui arrive. */
export function PlantCard({ onPress }: { onPress: () => void }) {
  const { meals, sessions, workouts } = useStore();
  const p = useMemo(() => plantOf({ meals, sessions, workouts }, today()), [meals, sessions, workouts]), next = nextText(p);
  return (
    <PressScale morph={LIGHT.mint} onPress={onPress}><Card pad={12} accent={LIGHT.mint}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <PlantArt p={p} w={78} />
        <View style={{ flex: 1 }}><Text style={g.head}>Ta plante : {p.name.toLowerCase()}</Text><Text style={g.small}>{next?.title ?? `${p.days} jours notés`}</Text></View>
        <Icon name="chevron" size={16} color="#A29DB3" />
      </View>
    </Card></PressScale>);
}

const st = StyleSheet.create({ badge: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(143,217,182,0.16)', alignItems: 'center', justifyContent: 'center' } });
