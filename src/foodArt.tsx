import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/**
 * Illustrations des aliments courants sans émoji (figue, artichaut, asperge…), à plat et en couleurs comme les émojis.
 * Repère 24 x 24. Choisies par foodArtId(nom) (src/lib/foodEmoji.ts).
 */
const ART: Record<string, React.ReactNode> = {
  figue: <>
    <Path d="M12 3.2c.9 0 1.4.6 1.5 1.5 3.6 1.2 6.2 4.4 6.2 8.1 0 4.4-3.6 8-7.7 8s-7.7-3.6-7.7-8c0-3.7 2.6-6.9 6.2-8.1.1-.9.6-1.5 1.5-1.5z" fill="#6B3FA0" />
    <Path d="M12 3.2c.9 0 1.4.6 1.5 1.5-.6.4-2.4.4-3 0 .1-.9.6-1.5 1.5-1.5z" fill="#4C2A78" />
    <Path d="M8.5 9.5c.8 3.2.9 6.4.3 9.8M15.5 9.5c-.8 3.2-.9 6.4-.3 9.8" stroke="#8E63C8" strokeWidth={0.9} strokeLinecap="round" fill="none" />
    <Ellipse cx="9.4" cy="9.6" rx="1.2" ry="2.1" fill="#fff" opacity={0.22} transform="rotate(20 9.4 9.6)" />
  </>,
  artichaut: <>
    <Path d="M12 21c-4.3 0-7-3-7-6.6 0-3 1.7-5.4 3.6-7.1C9.9 6.1 11 3.8 12 3.2c1 .6 2.1 2.9 3.4 4.1 1.9 1.7 3.6 4.100 3.6 7.100C19 18 16.300 21 12 21z" fill="#6E9A3C" />
    <Path d="M12 20.700c-2.500-2.200-3.700-4.800-3.700-7.800 0-2.100.8-4 2-5.500M12 20.700c2.500-2.200 3.700-4.800 3.700-7.800 0-2.100-.8-4-2-5.500M12 20.700V6.800" stroke="#4F7A26" strokeWidth={0.9} fill="none" strokeLinecap="round" />
    <Path d="M6 14.200c2 1.800 4 2.600 6 2.600s4-.8 6-2.600M7.600 10.600c1.400 1 2.900 1.500 4.400 1.500s3-.5 4.400-1.500" stroke="#A6C964" strokeWidth={1} fill="none" strokeLinecap="round" />
    <Path d="M11 21.200l1-2 1 2z" fill="#4F7A26" />
  </>,
  asperge: <>
    <Path d="M7 21V8.500" stroke="#7DB046" strokeWidth={2.600} strokeLinecap="round" />
    <Path d="M12 21V5" stroke="#7DB046" strokeWidth={2.600} strokeLinecap="round" />
    <Path d="M17 21V9.500" stroke="#7DB046" strokeWidth={2.600} strokeLinecap="round" />
    <Path d="M5.800 8.800C5.800 6.800 6.400 5.600 7 5c.6.6 1.200 1.800 1.200 3.800z" fill="#5A7F2E" />
    <Path d="M10.800 5.600c0-2 .6-3.200 1.200-3.800.6.600 1.200 1.800 1.200 3.800z" fill="#5A7F2E" />
    <Path d="M15.800 9.800c0-2 .6-3.200 1.200-3.800.6.600 1.200 1.800 1.200 3.800z" fill="#5A7F2E" />
    <Path d="M5 17h4M10 14.500h4M15 18h4" stroke="#C7E08E" strokeWidth={0.8} strokeLinecap="round" />
  </>,
  gombo: <>
    <Path d="M6 5.500c2.500 1 5 4 7 8.300 1.200 2.600 2.500 5 4.800 6.200-1.800 1-4 .6-5.800-1.200-2.800-2.700-4.800-7.100-5.800-12.600z" fill="#78A845" />
    <Path d="M6 5.500c.6-1.300 1.800-2.100 3.200-2.200l.9 2.800c-1.500.5-3 .3-4.100-.6z" fill="#4F7A26" />
    <Path d="M8.500 7.500c2 2.700 3.600 6 5 9.600" stroke="#A9D06A" strokeWidth={0.9} fill="none" strokeLinecap="round" />
    <Path d="M7.300 8.800c1.600 2.600 3.300 6 4.600 9.300" stroke="#4F7A26" strokeWidth={0.7} fill="none" strokeLinecap="round" />
  </>,
  rhubarbe: <>
    <Path d="M7.500 21L9.200 9.500" stroke="#C8344A" strokeWidth={2.800} strokeLinecap="round" />
    <Path d="M12.500 21l.4-12" stroke="#D9485C" strokeWidth={2.800} strokeLinecap="round" />
    <Path d="M17.500 21l-1.800-11" stroke="#C8344A" strokeWidth={2.800} strokeLinecap="round" />
    <Path d="M3.500 9.500c0-3.600 3-5.800 6-5.800 1.200.2 2.300.8 3 1.800 1.200-1.400 3-2 4.700-1.600 3 .7 4.300 3.700 3.300 6.300-1.800.4-3.500.2-5-.6-1.300 1-3 1.500-4.800 1.200-1.700-.3-3-1-3.700-2-1.100.5-2.200.5-3.500.2z" fill="#5E9A3A" />
    <Path d="M12.500 9.500V5M9.200 9l-2.700-2.700M15.700 9l2.700-2.700" stroke="#3E6F25" strokeWidth={0.8} strokeLinecap="round" />
  </>,
  radis: <>
    <Path d="M12 9.800c-1-2.700-3.400-4.200-6-4 .6-2.300 3.300-3.500 6-2.200 2.700-1.300 5.400-.1 6 2.200-2.600-.2-5 1.300-6 4z" fill="#5E9A3A" />
    <Path d="M12 10c4.500 0 7.500 2.700 7.500 6.300 0 2.800-2.700 4.500-6 5.500-.9.200-1.700.2-3 0-3.300-1-6-2.700-6-5.500C4.500 12.700 7.500 10 12 10z" fill="#D63A4E" />
    <Path d="M11.200 22.500c.5.200 1.100.2 1.600 0l-.8 1.200z" fill="#F4E9E1" />
    <Path d="M10 21.300c-3-1-5.500-2.600-5.500-5C4.500 12.700 7.500 10 12 10z" fill="#E85468" opacity={0.0} />
    <Path d="M7.200 14.200c.5-1.200 1.500-2 2.800-2.300" stroke="#fff" strokeWidth={1} strokeLinecap="round" opacity={0.35} fill="none" />
    <Path d="M10.500 21.500c.8.300 2.200.3 3 0" stroke="#F4E9E1" strokeWidth={1.600} strokeLinecap="round" fill="none" />
  </>,
  poireau: <>
    <Path d="M10.500 3.500c-2 3-2.500 6-2 9h4.400c.5-3-.4-6-2.400-9z" fill="#3F7F3A" />
    <Path d="M14.200 4.200c1.800 3 2.200 5.800 1.700 8.800h-3.700c-.4-2.800.5-5.800 2-8.800z" fill="#5E9A3A" />
    <Path d="M8 12.500h8l-.9 8.500c-.1 1.100-1 1.800-2.100 1.800h-2c-1.100 0-2-.7-2.100-1.800z" fill="#F1F5E0" />
    <Path d="M8 12.500h8v2H8z" fill="#9FC56A" />
    <Path d="M10.200 16.500v4M13.800 16.500v4" stroke="#D8E3B8" strokeWidth={0.8} strokeLinecap="round" />
    <Path d="M10 22.500l-.8 1M12 22.800v1M14 22.500l.8 1" stroke="#E7DFC9" strokeWidth={0.8} strokeLinecap="round" />
  </>,
  celeri: <>
    <Path d="M8 21.500L6.500 9.500" stroke="#9CCB5B" strokeWidth={3} strokeLinecap="round" />
    <Path d="M12.500 21.500V8" stroke="#B4DB72" strokeWidth={3} strokeLinecap="round" />
    <Path d="M17 21.500l1.500-12" stroke="#9CCB5B" strokeWidth={3} strokeLinecap="round" />
    <Path d="M3.800 8.200c.2-2.400 1.800-3.800 3.400-3.800s2.800 1.200 2.600 3.600c-.6.400-1.200.6-1.800.6-.8 0-1.200-.4-1.700-.6-.9.400-1.700.4-2.500.2z" fill="#4E8F34" />
    <Path d="M9.800 6.800c0-2.400 1.200-3.800 2.700-3.800s2.800 1.400 2.800 3.800c-.8.800-1.800.9-2.700.4-.9.500-2 .4-2.800-.4z" fill="#5E9A3A" />
    <Path d="M15.200 8c-.2-2.400 1-3.600 2.600-3.600s3 1.400 3.400 3.800c-.8.200-1.700.2-2.500-.2-.5.200-.9.600-1.700.6-.6 0-1.200-.2-1.800-.6z" fill="#4E8F34" />
    <Path d="M7.400 14h1.200M12 14h1M16.200 14h1.200" stroke="#7BAB3E" strokeWidth={0.8} strokeLinecap="round" />
  </>,
  algue: <>
    <Path d="M6 22c-1.500-4 1.500-6 0-9.500S6 6 8 3c-.2 3.500 2 5 1 9s1.800 6 .3 10z" fill="#2F6B4A" />
    <Path d="M12.500 22c-1.200-4 1.200-6.500 0-10s1.200-6 3-9c0 3.200 1.800 5.400.8 9.500s1.500 6 0 9.500z" fill="#3E8A5E" />
    <Path d="M18 22c-1-3 1-5 .2-8s1-4.500 2.300-6.500c0 2.400.9 4 .3 7s.8 5-.8 7.500z" fill="#2F6B4A" />
    <Path d="M7 8c.6 3 .1 5.500.6 8M14.200 8c.5 3.500 0 6 .6 9" stroke="#7CC499" strokeWidth={0.7} strokeLinecap="round" fill="none" opacity={0.7} />
  </>,
  canele: <>
    <Path d="M6.300 8.500h11.400l-1.700 11.500c-.1.900-.8 1.500-1.700 1.500H9.700c-.9 0-1.600-.6-1.700-1.500z" fill="#6B3A1C" />
    <Path d="M5.500 8.500C5.500 6 8.300 4 12 4s6.500 2 6.500 4.500z" fill="#8A5326" />
    <Path d="M12 4c-1 1-1 3 0 4.500M9 5c-.4 1.200-.4 2.400 0 3.500M15 5c.4 1.200.4 2.400 0 3.500" stroke="#B87A42" strokeWidth={0.7} fill="none" strokeLinecap="round" />
    <Path d="M9.500 11v8.500M12 11v9M14.500 11v8.500" stroke="#8A5326" strokeWidth={0.9} strokeLinecap="round" />
  </>,
};

export const FOOD_ART_IDS = Object.keys(ART);
export function FoodArt({ id, size = 24 }: { id: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">{ART[id] ?? null}</Svg>;
}
