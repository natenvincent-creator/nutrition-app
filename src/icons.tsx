import React from 'react';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { c } from './ui';

export type IconName = 'home' | 'book' | 'camera' | 'dumbbell' | 'chart' | 'user' | 'plus' | 'barcode' | 'search' | 'mic' | 'heart' | 'drop' | 'pill' | 'scale' | 'bolt' | 'check' | 'close' | 'flame' | 'trophy' | 'play' | 'pause' | 'music' | 'lock' | 'settings' | 'bell' | 'copy' | 'trash' | 'book2';

const P: Record<IconName, string[]> = {
  home: ['M3 11l9-8 9 8', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  book: ['M4 4h12a3 3 0 013 3v13H7a3 3 0 01-3-3V4z', 'M8 8h7M8 12h7'],
  book2: ['M4 5h7v14H4zM13 5h7v14h-7z'],
  camera: ['M4 8h3l2-3h6l2 3h3v12H4z'],
  dumbbell: ['M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12'],
  chart: ['M4 20V4', 'M4 20h16', 'M7 15l4-4 3 3 5-6'],
  user: ['M12 12a4 4 0 100-8 4 4 0 000 8z', 'M4 21c0-4 3.5-6 8-6s8 2 8 6'],
  plus: ['M12 5v14M5 12h14'],
  barcode: ['M4 5v14M7 5v14M11 5v14M14 5v14M18 5v14M20 5v14'],
  search: ['M11 18a7 7 0 100-14 7 7 0 000 14z', 'M20 20l-4-4'],
  mic: ['M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3z', 'M6 11a6 6 0 0012 0M12 17v4'],
  heart: ['M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z'],
  drop: ['M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z'],
  pill: ['M8 4l12 12a4 4 0 01-6 6L2 10a4 4 0 016-6z', 'M7 11l6 6'],
  scale: ['M4 5h16v14H4z', 'M9 10a3 3 0 016 0l-3 2z'],
  bolt: ['M13 3L5 14h6l-1 7 8-11h-6z'],
  check: ['M5 12l5 5 9-10'],
  close: ['M6 6l12 12M18 6L6 18'],
  flame: ['M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z'],
  trophy: ['M8 4h8v6a4 4 0 01-8 0V4z', 'M8 6H4v2a3 3 0 003 3M16 6h4v2a3 3 0 01-3 3', 'M12 14v4M8 20h8'],
  play: ['M7 4l13 8-13 8z'],
  pause: ['M8 5v14M16 5v14'],
  music: ['M9 18V6l10-2v12', 'M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z'],
  lock: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 018 0v3'],
  settings: ['M12 15a3 3 0 100-6 3 3 0 000 6z', 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'],
  bell: ['M6 17V11a6 6 0 0112 0v6l2 2H4z', 'M10 21h4'],
  copy: ['M8 8h12v12H8z', 'M4 16V4h12'],
  trash: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'],
};

/** Icône au trait fin avec lueur violette (trait large translucide sous le trait net). */
export function Icon({ name, size = 24, color = c.mute, glow = false, stroke = 1.6 }: { name: IconName; size?: number; color?: string; glow?: boolean; stroke?: number }) {
  const paths = P[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {glow && <G opacity={0.35}>{paths.map((d, i) => <Path key={'g' + i} d={d} stroke={c.accent} strokeWidth={stroke + 3.5} strokeLinecap="round" strokeLinejoin="round" />)}</G>}
      {paths.map((d, i) => <Path key={i} d={d} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />)}
      {name === 'camera' && <Circle cx={12} cy={13} r={3.2} stroke={color} strokeWidth={stroke} />}
      {name === 'scale' && null}
      {name === 'play' && null}
    </Svg>
  );
}
