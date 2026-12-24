import React from 'react';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { c } from './ui';

export type IconName = 'home' | 'book' | 'camera' | 'dumbbell' | 'chart' | 'user' | 'logout' | 'plus' | 'barcode' | 'search' | 'mic' | 'heart' | 'drop' | 'pill' | 'scale' | 'bolt' | 'check' | 'close' | 'flame' | 'trophy' | 'play' | 'pause' | 'music' | 'lock' | 'settings' | 'bell' | 'copy' | 'trash' | 'book2' | 'clock' | 'list' | 'chevron' | 'back' | 'next' | 'prev' | 'edit' | 'bulb' | 'up' | 'down' | 'run' | 'timer' | 'grid' | 'sparkle' | 'minus' | 'stop' | 'moon' | 'ruler' | 'target' | 'image' | 'scanner' | 'cloud' | 'help' | 'mail' | 'shield' | 'doc' | 'download' | 'leaf' | 'stretch' | 'warn' | 'wind' | 'swap' | 'link' | 'eye' | 'info' | 'speed';

const P: Record<IconName, string[]> = {
  leaf: ['M5 19c0-8 5-13 14-14-1 9-6 14-14 14z', 'M5 19c3-4 6-7 9-9'],
  stretch: ['M13 4.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z', 'M5 11l5-2 4 1 4-3', 'M10 9l1 5-4 6M11 14l5 2 1 4'],
  warn: ['M12 4l9 16H3z', 'M12 10v4.5M12 17.5h.01'],
  wind: ['M3 9h11a3 3 0 10-3-3', 'M3 13h15a3 3 0 11-3 3', 'M3 17h6'],
  link: ['M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1', 'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1'],
  swap: ['M7 4l-3 3 3 3M4 7h13', 'M17 14l3 3-3 3M20 17H7'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 15a3 3 0 100-6 3 3 0 000 6z'],
  info: ['M12 3.5a8.5 8.5 0 110 17 8.5 8.5 0 010-17z', 'M12 11v5.5M12 7.5h.01'],
  speed: ['M4.5 17a8 8 0 1115 0', 'M12 13l4-4.5', 'M12 13h.01'],
  cloud: ['M7 18h10a4 4 0 000-8 6 6 0 00-11.5 1.5A3.5 3.5 0 007 18z'],
  help: ['M12 3.5a8.5 8.5 0 110 17 8.5 8.5 0 010-17z', 'M9.5 9.5a2.5 2.5 0 114 2c-1 .6-1.5 1.2-1.5 2.5', 'M12 17h.01'],
  mail: ['M3.5 6h17v12h-17z', 'M4 7l8 6 8-6'],
  shield: ['M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z'],
  doc: ['M7 3h7l4 4v14H7z', 'M14 3v4h4M10 12h5M10 16h5'],
  download: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
  home: ['M3 11l9-8 9 8', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  book: ['M4 4h12a3 3 0 013 3v13H7a3 3 0 01-3-3V4z', 'M8 8h7M8 12h7'],
  book2: ['M4 5h7v14H4zM13 5h7v14h-7z'],
  camera: ['M4 8h3l2-3h6l2 3h3v12H4z'],
  dumbbell: ['M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12'],
  chart: ['M4 20V4', 'M4 20h16', 'M7 15l4-4 3 3 5-6'],
  logout: ['M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4', 'M15 8l4 4-4 4', 'M19 12H9'],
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
  clock: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M12 7v5l3 2'],
  list: ['M9 6h11M9 12h11M9 18h11', 'M4.5 6h.01M4.5 12h.01M4.5 18h.01'],
  chevron: ['M9 5l7 7-7 7'],
  back: ['M15 5l-7 7 7 7'],
  next: ['M5 5l10 7-10 7z', 'M19 5v14'],
  prev: ['M19 5L9 12l10 7z', 'M5 5v14'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  bulb: ['M9 18h6M10 21h4', 'M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z'],
  up: ['M6 15l6-6 6 6'],
  down: ['M6 9l6 6 6-6'],
  run: ['M14 5a1.6 1.6 0 100-3.2A1.6 1.6 0 0014 5z', 'M6 21l4-6 3 2 1 4', 'M10 15l1-6 4 3 3 1', 'M11 9L7 10l-2 3'],
  timer: ['M12 21a8 8 0 100-16 8 8 0 000 16z', 'M12 9v4l2 2', 'M10 2h4M19 6l1.5-1.5'],
  grid: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  // Symbole d'Olos (remplace l'étoile générique) : corps-flamme organique, deux yeux ovales, deux petites volutes.
  sparkle: ['M12 3c.8 2.6 5.8 5 5.8 10.2a5.8 5.8 0 01-11.6 0C6.2 8 11.2 5.6 12 3z', 'M9.7 12.2v2M14.3 12.2v2', 'M4.5 9.5c-.2 1.4.2 2.4 1 3.2M19.5 9.5c.2 1.4-.2 2.4-1 3.2'],
  minus: ['M5 12h14'],
  stop: ['M6 6h12v12H6z'],
  moon: ['M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z'],
  ruler: ['M3 15L15 3l6 6L9 21z', 'M7 11l2 2M10 8l2 2M13 5l2 2'],
  target: ['M12 21a9 9 0 100-18 9 9 0 000 18z', 'M12 16a4 4 0 100-8 4 4 0 000 8z', 'M12 12h.01'],
  scanner: ['M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3', 'M12 8.5c.4 2.2 1.3 3.1 3.5 3.5-2.2.4-3.1 1.3-3.5 3.5-.4-2.2-1.3-3.1-3.5-3.5 2.2-.4 3.1-1.3 3.5-3.5z'],
  image: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 3-3 4 4', 'M9 9h.01'],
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
