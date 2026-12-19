import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Group } from '../data/exercises';
import { Recovery } from '../lib/training';
import { c, font } from '../ui';

/** Couleur d'un groupe selon sa récupération : prêt (sève), bientôt (ambre), encore fatigué (braise). */
export const recColor = (r?: Recovery) => (!r || r.hoursLeft === 0 ? c.mint : r.hoursLeft <= 24 ? c.amber : c.coral);
export const recText = (r: Recovery) => (r.hoursLeft === 0 ? 'Prêt' : r.hoursLeft < 24 ? `Encore ${r.hoursLeft} h` : `Encore ${Math.round(r.hoursLeft / 24 * 10) / 10} j`.replace('.', ','));

// Silhouettes de face et de dos (viewBox 60 × 150), une zone par groupe musculaire.
const OUTLINE = 'M22 26 Q30 22 38 26 L46 32 L50 62 L45 63 L42 44 L41 74 L45 140 L36 140 L30 92 L24 140 L15 140 L19 74 L18 44 L15 63 L10 62 L14 32 Z';
const FRONT: Partial<Record<Group, string[]>> = {
  'Épaules': ['M14 32 Q18 28 22 30 L21 38 L15 39 Z', 'M46 32 Q42 28 38 30 L39 38 L45 39 Z'],
  Pectoraux: ['M22 32 L29.5 33 L29.5 42 Q24 44 20 40 Z', 'M38 32 L30.5 33 L30.5 42 Q36 44 40 40 Z'],
  Biceps: ['M15 40 L20 40 L19 52 L14 52 Z', 'M45 40 L40 40 L41 52 L46 52 Z'],
  Abdos: ['M23.5 45 L36.5 45 L35.5 70 L24.5 70 Z'],
  Jambes: ['M20 78 L29 80 L27 112 L21 112 Z', 'M40 78 L31 80 L33 112 L39 112 Z', 'M22 118 L27 118 L26 136 L23 136 Z', 'M38 118 L33 118 L34 136 L37 136 Z'],
};
const BACK: Partial<Record<Group, string[]>> = {
  'Épaules': ['M14 32 Q18 28 22 30 L21 37 L15 38 Z', 'M46 32 Q42 28 38 30 L39 37 L45 38 Z'],
  Dos: ['M22 31 L38 31 L40 44 L36 62 L24 62 L20 44 Z'],
  Triceps: ['M15 39 L20 39 L19 52 L14 52 Z', 'M45 39 L40 39 L41 52 L46 52 Z'],
  Jambes: ['M20 80 L29 82 L27 112 L21 112 Z', 'M40 80 L31 82 L33 112 L39 112 Z', 'M21 116 L27 116 L26 134 L22 134 Z', 'M39 116 L33 116 L34 134 L38 134 Z'],
};

function Body({ zones, rec, label }: { zones: Partial<Record<Group, string[]>>; rec: Recovery[]; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={62} height={150} viewBox="0 0 60 150">
        <Circle cx={30} cy={14} r={8.5} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1.1} />
        <Path d={OUTLINE} fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.22)" strokeWidth={1.1} strokeLinejoin="round" />
        {(Object.keys(zones) as Group[]).map((g) => {
          const r = rec.find((x) => x.group === g), trained = !!r?.last;
          return zones[g]!.map((d, i) => <Path key={g + i} d={d} fill={trained ? recColor(r) : 'rgba(255,255,255,0.10)'} opacity={trained ? 0.62 : 1} />);
        })}
      </Svg>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 10.5, marginTop: 2 }}>{label}</Text>
    </View>);
}

/** Carte de récupération : silhouettes de face et de dos colorées par groupe musculaire. */
export function RecoveryMap({ rec }: { rec: Recovery[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      <Body zones={FRONT} rec={rec} label="Face" />
      <Body zones={BACK} rec={rec} label="Dos" />
    </View>);
}
