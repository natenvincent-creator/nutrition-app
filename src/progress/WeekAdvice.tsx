import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Advice, Leaf } from '../lib/voyage';
import { Button } from '../kit';
import { Card, c, font } from '../ui';

/** Le conseil unique de la semaine : quoi changer, pourquoi, et ce que ça change à ta date d'arrivée. */
export function AdviceCard({ a, main, second }: { a: Advice; main?: { title: string; go: () => void }; second?: { title: string; go: () => void } }) {
  const tone = a.kind === 'ok' || a.kind === 'reached' ? c.mint : c.accentSoft;
  return (
    <Card pad={17} accent={tone} style={{ borderColor: `${tone}57` }}>
      <View>
        <Text style={{ color: tone, fontFamily: font.semi, fontSize: 12.5 }}>Cette semaine</Text>
        <Text accessibilityRole="header" style={{ color: c.text, fontFamily: font.display, fontSize: 23, lineHeight: 29, marginTop: 3 }}>{a.title}</Text>
        <Text style={{ color: '#DAD6E6', fontFamily: font.regular, fontSize: 14, lineHeight: 20.5, marginTop: 6 }}>{a.text}</Text>
      </View>
      {main || second ? <View style={{ gap: 4, marginTop: 14 }}>
        {main ? <Button title={main.title} onPress={main.go} /> : null}
        {second ? <Button title={second.title} variant="plain" onPress={second.go} /> : null}
      </View> : null}
    </Card>);
}

const LEAF: Record<Leaf, { s: number; fill: string }> = { full: { s: 26, fill: '#5FBF93' }, near: { s: 19, fill: '#3E8F6C' }, far: { s: 12, fill: '#2F6B54' }, none: { s: 0, fill: '' }, future: { s: 0, fill: '' } };
/** Régularité : une feuille par jour noté, d'autant plus grande que le jour était proche de l'objectif. Un seul dessin fixe. */
export const Leaves = React.memo(function Leaves({ days, today, full, past, any }: { days: { d: string; k: Leaf }[]; today: string; full: number; past: number; any: boolean }) {
  const W = useWindowDimensions().width - 32, w = W / 7, H = 36;
  return (
    <Card pad={16} accent={c.mint}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: c.text, fontFamily: font.display, fontSize: 19 }}>Régularité</Text>
        {full ? <Text style={{ color: c.mint, fontFamily: font.semi, fontSize: 13 }}>{full} jour{full > 1 ? 's' : ''} plein{full > 1 ? 's' : ''} sur {past}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10, marginBottom: 2 }}>{'LMMJVSD'.split('').map((x, i) => <Text key={i} style={st.day}>{x}</Text>)}</View>
      <View accessible accessibilityLabel={`${full} jours proches de ton objectif sur ${past}, sur les cinq dernières semaines.`}>
        <Svg width={W} height={H * 5}>
          {days.map((x, i) => {
            const cx = (i % 7) * w + w / 2, cy = Math.floor(i / 7) * H + H / 2, l = LEAF[x.k];
            return (
              <G key={x.d}>
                {x.d === today ? <Rect x={cx - 19} y={cy - 17} width={38} height={34} rx={11} fill="rgba(185,163,255,0.18)" /> : null}
                {l.s ? <G x={cx - l.s / 2} y={cy - l.s / 2} scale={l.s / 30}><Path d="M4 26 C2 10 12 3 27 3 C27 18 20 28 4 26Z" fill={l.fill} /><Path d="M5 25 L20 10" stroke="#BFF0D8" strokeOpacity={0.5} strokeWidth={1.2} /></G>
                  : <Circle cx={cx} cy={cy} r={x.k === 'none' ? 3 : 2} fill={x.k === 'none' ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.12)'} />}
              </G>);
          })}
        </Svg>
      </View>
      <Text style={{ color: '#C6C1D3', fontFamily: font.regular, fontSize: 13, lineHeight: 18.5, marginTop: 6 }}>{any ? 'Plus la feuille est grande, plus tu as été proche de ton objectif du jour.' : 'Note tes repas : chaque jour fera pousser une feuille, plus grande quand tu es proche de ton objectif.'}</Text>
    </Card>);
});
const st = StyleSheet.create({ day: { flex: 1, textAlign: 'center', color: '#B9B4C8', fontFamily: font.regular, fontSize: 12 } });
