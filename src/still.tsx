import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

/**
 * Natures mortes : un objet de la serre posé sur une tablette d'acier, pour les pages encore vides.
 * Au trait, sans halo ni rond coloré ; l'objet dit ce qui viendra remplir la page.
 */
export type StillKind = 'jar' | 'bar' | 'frame' | 'column' | 'path' | 'card' | 'phones' | 'book';
const G1 = '#8F8B9E', IN = '#14121B', LO = '#3E3A49', HI = '#F0ECFA', LEAF = '#2F5C4B';

const Leaf = ({ x, s = 1, flip }: { x: number; s?: number; flip?: boolean }) => (
  <G x={x} y={112} scaleX={flip ? -s : s} scaleY={s}>
    <Path d="M0 0C3 -22 10 -40 24 -54" stroke={LEAF} strokeWidth={1.6} fill="none" />
    {[[3, -14], [6, -24], [10, -33], [15, -42]].map(([a, b], i) => <Path key={i} d={`M${a} ${b}q${12 - i} ${-7} ${20 - i * 3} ${-1}q${-10} ${6} ${-20 + i * 3} ${1}M${a} ${b}q${-9} ${-9} ${-16 + i * 2} ${-7}q${5} ${8} ${16 - i * 2} ${7}`} fill={LEAF} />)}
  </G>);

function Obj({ kind, loaded }: { kind: StillKind; loaded?: boolean }) {
  if (kind === 'bar') return (<G>
    <Rect x={122} y={52} width={7} height={60} fill={LO} /><Rect x={191} y={52} width={7} height={60} fill={LO} />
    <Rect x={64} y={52} width={192} height={6} rx={3} fill={G1} /><Rect x={86} y={49} width={4} height={12} rx={1} fill={HI} /><Rect x={230} y={49} width={4} height={12} rx={1} fill={HI} />
    {[[68, 1], [252, -1]].map(([x, d]) => <Rect key={x} x={x - (d > 0 ? 0 : 12)} y={24} width={12} height={62} rx={3} fill={loaded ? '#E9B872' : 'none'} stroke={loaded ? '#F3D6A6' : G1} strokeWidth={1.3} strokeDasharray={loaded ? undefined : '4 4'} />)}
  </G>);
  if (kind === 'frame') return (<G>
    <Rect x={122} y={14} width={76} height={98} fill={IN} stroke="#4A4657" strokeWidth={5} />
    <Path d="M134 92l18-24 13 15 9-10 13 19z" fill="none" stroke={G1} strokeWidth={1.4} strokeDasharray="4 4" /><Circle cx={176} cy={42} r={7} fill="none" stroke={G1} strokeWidth={1.4} strokeDasharray="4 4" />
  </G>);
  if (kind === 'column') return (<G>
    <Rect x={142} y={8} width={32} height={104} rx={14} fill={IN} stroke={G1} strokeWidth={1.4} /><Rect x={149} y={20} width={2.5} height={56} rx={1} fill="#fff" opacity={0.14} />
    {[0, 1, 2, 3, 4, 5].map((i) => <Line key={i} x1={182} x2={i % 2 ? 189 : 196} y1={24 + i * 14} y2={24 + i * 14} stroke={G1} strokeWidth={1.4} />)}
    <Line x1={136} x2={180} y1={38} y2={38} stroke={HI} strokeWidth={1.4} strokeDasharray="4 4" />
  </G>);
  if (kind === 'path') return (<G>
    {[0, 1, 2, 3, 4].map((i) => <G key={i}><Rect x={78 + i * 41} y={112 - 26 - i * 12} width={3.5} height={26 + i * 12} fill={i ? LO : G1} /><Path d={`M${81.5 + i * 41} ${112 - 26 - i * 12}h15l-4 5 4 5h-15z`} fill={i ? IN : HI} stroke={i ? G1 : HI} strokeWidth={1.2} strokeDasharray={i ? '3 3' : undefined} /></G>)}
  </G>);
  if (kind === 'card') return (<G>
    <Path d="M116 112L126 14h70l10 98z" fill={IN} stroke={G1} strokeWidth={1.4} /><Path d="M206 112l14-6L208 18l-12-4" fill={LO} stroke={G1} strokeWidth={1.2} />
    {[[142, 180, 32], [136, 186, 50], [136, 172, 60], [134, 188, 76], [134, 170, 86]].map(([a, b, y], i) => <Line key={i} x1={a} x2={b} y1={y} y2={y} stroke={i ? G1 : HI} strokeWidth={i ? 1.6 : 2.4} strokeLinecap="round" opacity={i ? 0.7 : 1} />)}
  </G>);
  if (kind === 'book') return (<G>
    <Path d="M160 40C140 26 112 26 92 32v68c20-6 48-6 68 8c20-14 48-14 68-8V32c-20-6-48-6-68 8z" fill={IN} stroke={G1} strokeWidth={1.5} strokeLinejoin="round" /><Path d="M160 40v68" stroke={G1} strokeWidth={1.4} />
    {[[104, 146, 48], [104, 140, 60], [104, 144, 72]].map(([a, b, y], i) => <Path key={i} d={`M${a} ${y}q20 -3 ${b - a} 4`} stroke={G1} strokeWidth={1.4} fill="none" strokeDasharray="4 4" />)}
    <Path d="M194 84V58M194 72q-14 -3 -15 -15q14 1 15 15M194 64q13 -2 15 -14q-13 1 -15 14" stroke={LEAF} strokeWidth={1.4} fill={LEAF} fillOpacity={0.5} />
  </G>);
  if (kind === 'phones') return (<G>
    <Rect x={96} y={20} width={48} height={92} rx={8} fill={IN} stroke={G1} strokeWidth={1.5} /><Rect x={176} y={20} width={48} height={92} rx={8} fill={IN} stroke={G1} strokeWidth={1.5} strokeDasharray="4 4" />
    <Rect x={104} y={74} width={32} height={30} rx={3} fill="#8E6BFF" /><Line x1={104} x2={136} y1={74} y2={74} stroke={HI} strokeWidth={2} /><Path d="M150 64h20M164 58l6 6-6 6" stroke={HI} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </G>);
  return (<G>
    <Rect x={132} y={10} width={56} height={12} rx={3} fill={LO} stroke={G1} strokeWidth={1.2} />
    <Path d="M138 22h44c0 7 12 8 12 20v58q0 12-12 12h-44q-12 0-12-12V42c0-12 12-13 12-20z" fill={IN} stroke={G1} strokeWidth={1.5} />
    <Line x1={127} x2={193} y1={58} y2={58} stroke={HI} strokeWidth={1.3} strokeDasharray="4 4" /><Rect x={134} y={48} width={2.5} height={44} rx={1} fill="#fff" opacity={0.14} />
  </G>);
}

/** La tablette d'acier sous chaque objet. */
export const Shelf = () => <LinearGradient colors={['#55515F', '#D9D5E6', '#55515F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'stretch', height: 4 }} />;

export const Still = React.memo(function Still({ kind, loaded }: { kind: StillKind; loaded?: boolean }) {
  return (
    <View accessible={false} style={{ alignSelf: 'stretch', alignItems: 'center' }}>
      <Svg width={320} height={112} viewBox="0 0 320 112"><Leaf x={34} s={0.9} /><Leaf x={288} s={0.7} flip /><Obj kind={kind} loaded={loaded} /></Svg>
      <Shelf />
    </View>);
});
