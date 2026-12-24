import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { hTap } from '../haptics';
import { Icon } from '../icons';
import { today } from '../lib/nutrition';
import { race, standing } from '../lib/race';
import { isMissing, useFriends } from '../services/friends';
import { Card, c, font } from '../ui';
import { colorOf, useRunners } from './useRace';

/** Onglet Sport : la course en un coup d'œil. */
export function RaceCard({ onOpen }: { onOpen: () => void }) {
  const { board, error } = useFriends(), runners = useRunners();
  if (isMissing(error)) return null; // serveur pas encore prêt : on ne propose rien qui ne marche pas
  const on = !!board?.joined, lanes = race(runners, 'week', today()), alone = !on || lanes.length < 2;
  const line = board?.asks.length ? `${board.asks[0].name} veut te rejoindre` : on && board!.cheers.length ? `${board!.cheers.join(', ')} t'encourage${board!.cheers.length > 1 ? 'nt' : ''}` : !on ? 'Une course où chacun suit son propre objectif' : alone ? 'Invite un premier ami' : standing(lanes, 'week').title;
  return (
    <Card pad={14}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Course entre amis. ${line}`} onPress={() => { hTap(); onOpen(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {(alone ? [{ id: 'moi', pct: lanes.find((x) => x.me)?.pct ?? 0 }, { id: 'a', pct: 0 }, { id: 'b', pct: 0 }] : lanes.slice(0, 4)).map((x) => (
            <View key={x.id} style={{ width: 16, height: 46, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 1.2, borderBottomWidth: 0, borderColor: 'rgba(233,228,255,0.5)', overflow: 'hidden', justifyContent: 'flex-end' }}>
              <View style={{ height: `${Math.round(x.pct * 86)}%`, backgroundColor: colorOf(runners, x.id) }} />
            </View>))}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15.5 }}>Course entre amis</Text>
          <Text numberOfLines={2} style={{ color: '#B9B4C8', fontFamily: font.regular, fontSize: 13.5, lineHeight: 18, marginTop: 2 }}>{line}</Text>
        </View>
        <Icon name="chevron" size={18} color={c.mute} />
      </Pressable>
    </Card>);
}
