import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '../icons';
import { hTap } from '../haptics';
import { c, font } from '../ui';

export interface StripDay { d: string; pct: number }
/** Sept jours et leur fiole (part de l'objectif mangée). Les flèches changent de semaine. */
export const WeekStrip = React.memo(function WeekStrip({ days, sel, today, onSel, onShift }: { days: StripDay[]; sel: string; today: string; onSel: (d: string) => void; onShift: (n: number) => void }) {
  const next = days[days.length - 1].d < today;
  const arrow = (dir: -1 | 1, on: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={dir < 0 ? 'Semaine précédente' : 'Semaine suivante'} disabled={!on} onPress={() => { hTap(); onShift(dir * 7); }} style={{ width: 26, height: 56, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.2, transform: [{ rotate: dir < 0 ? '180deg' : '0deg' }] }}><Icon name="chevron" size={15} color="#B9B4C8" /></Pressable>);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -10 }}>
      {arrow(-1, true)}
      {days.map((x) => {
        const on = x.d === sel, dt = new Date(x.d + 'T12:00:00'), l = 'DLMMJVS'[dt.getDay()];
        return (
          <Pressable key={x.d} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${Math.round(x.pct * 100)} % de l'objectif`} onPress={() => { if (!on) { hTap(); onSel(x.d); } }}
            style={{ flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 14, backgroundColor: on ? 'rgba(185,163,255,0.16)' : 'transparent' }}>
            <Text allowFontScaling={false} style={{ color: on ? c.text : '#B9B4C8', fontFamily: on ? font.semi : font.regular, fontSize: 12 }}>{l} {dt.getDate()}</Text>
            <View style={{ width: 13, height: 24, borderWidth: 1.2, borderColor: 'rgba(217,207,245,0.5)', borderTopLeftRadius: 3, borderTopRightRadius: 3, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' }}>
              <View style={{ height: `${Math.round(Math.min(1, x.pct) * 100)}%`, backgroundColor: '#B9A3FF' }} />
            </View>
          </Pressable>);
      })}
      {arrow(1, next)}
    </View>);
});
