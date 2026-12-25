import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { c, font } from '../ui';
import { ANCHOR, BodyMap } from './BodyMap';
import { MUSCLE_LABEL, MuscleKey } from './muscles';

const GAP = 24;
/** Un seul corps, avec le nom de chaque muscle écrit à côté et relié par un trait : on sait où toucher. */
export const BodyLabels = memo(function BodyLabels({ side, sel, onPress, width = 150, tint }: { side: 'face' | 'dos'; sel: MuscleKey | null; onPress: (m: MuscleKey) => void; width?: number; tint: string }) {
  const k = width / 120, left = 8, labelX = left + width + 34;
  const rows = useMemo(() => {
    const list = (Object.entries(ANCHOR[side]) as [MuscleKey, [number, number]][]).map(([m, [x, y]]) => ({ m, ax: left + x * k, ay: y * k, ly: y * k })).sort((a, b) => a.ay - b.ay);
    // noms répartis régulièrement sur la hauteur du corps, dans l'ordre des muscles : les traits s'ouvrent en éventail sans se croiser
    const n = list.length, top = list[0].ay, bottom = Math.max(list[n - 1].ay, top + GAP * (n - 1));
    list.forEach((r, i) => { r.ly = n > 1 ? top + ((bottom - top) * i) / (n - 1) : top; });
    return list;
  }, [side, k]);
  const H = (272 * width) / 120, state = sel ? { [sel]: tint } : {};
  return (
    <View style={{ height: Math.max(H, rows[rows.length - 1].ly + GAP) }}>
      <View style={{ position: 'absolute', left, top: 0 }}><BodyMap side={side} state={state} width={width} sel={sel} onPress={onPress} /></View>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        {rows.map((r) => <Line key={r.m} x1={r.ax} y1={r.ay} x2={labelX - 6} y2={r.ly} stroke={sel === r.m ? tint : 'rgba(201,184,255,0.35)'} strokeWidth={sel === r.m ? 1.2 : 0.8} />)}
      </Svg>
      {rows.map((r) => (
        <Pressable key={r.m} onPress={() => onPress(r.m)} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: sel === r.m }}
          style={{ position: 'absolute', left: labelX, top: r.ly - 11, height: 22, justifyContent: 'center' }}>
          <Text style={[st.t, sel === r.m && { color: tint, fontFamily: font.semi }]}>{MUSCLE_LABEL[r.m]}</Text>
        </Pressable>))}
    </View>);
});
const st = StyleSheet.create({ t: { color: '#A29DB3', fontFamily: font.regular, fontSize: 13 } });
