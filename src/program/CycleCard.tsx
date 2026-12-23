import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../store';
import { WEEKS, boosted, cycleAt, lifts } from '../lib/cycle';
import { hTap } from '../haptics';
import { Icon } from '../icons';
import { Card, c, font } from '../ui';
import { Dots6 } from './Stem';

/** Page Sport : où on en est dans les six semaines, ou l'exercice bloqué du moment. */
export function CycleCard({ navigation }: { navigation: any }) {
  const { settings, programs, sessions } = useStore(), at = cycleAt(settings.cycle);
  const stuck = useMemo(() => lifts(programs, sessions).find((l) => l.state === 'stuck' && !boosted(settings.cycle, l.id)), [programs, sessions, settings.cycle]);
  if (!programs.length) return null;
  return (
    <Card pad={0} accent={c.mint}>
      <Pressable accessibilityRole="button" onPress={() => { hTap(); navigation.navigate('SportCycle'); }} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }, pressed && { opacity: 0.75 }]}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 5 }}><Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 12.5 }}>{at ? `Semaine ${at.week + 1} sur 6` : 'Programme'}</Text><Dots6 now={at?.week ?? null} /></View>
          <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19, lineHeight: 24 }}>{at ? WEEKS[at.week].title : 'Progresse sur six semaines'}</Text>
          <Text style={{ color: stuck ? c.amber : c.mute, fontFamily: font.regular, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{stuck ? `${stuck.name} : bloqué depuis ${stuck.weeks} semaines` : at ? WEEKS[at.week].text : 'Olos règle tes séries chaque semaine, puis te fait récupérer.'}</Text>
        </View>
        <Icon name="chevron" size={17} color={c.mute} />
      </Pressable>
    </Card>);
}
