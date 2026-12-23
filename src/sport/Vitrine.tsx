import React, { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Icon } from '../icons';
import { c, font } from '../ui';
import { Supplement, SupplementLog } from '../types';
import { FlaconKey, byTime, dosesOf, flaconOf, hourText, minOf, shortName, takenToday } from '../lib/suppl';

/** Images pré-rendues par scripts/raster-shop.mjs (case de 100 × 150, posée à y = 140). */
const IMG: Record<FlaconKey, number> = {
  creatine: require('../../assets/shop/creatine.png'), whey: require('../../assets/shop/whey.png'), vitd: require('../../assets/shop/vitd.png'),
  omega3: require('../../assets/shop/omega3.png'), magnesium: require('../../assets/shop/magnesium.png'), casein: require('../../assets/shop/casein.png'), autre: require('../../assets/shop/autre.png'),
};
const FOND = require('../../assets/shop/vitrine.png');

export const Flacon = React.memo(function Flacon({ name, height, dim }: { name: string; height: number; dim?: boolean }) {
  const k = flaconOf(name), w = (height * 100) / 150;
  return (
    <View style={{ width: w, height, opacity: dim ? 0.45 : 1 }}>
      <Image source={IMG[k]} fadeDuration={0} style={{ width: w, height }} />
      {k === 'autre' ? <Text allowFontScaling={false} style={{ position: 'absolute', left: 0, right: 0, top: height * 0.7, textAlign: 'center', color: c.text, fontFamily: font.display, fontSize: height * 0.095, lineHeight: height * 0.12 }}>{name.trim().slice(0, 2)}</Text> : null}
    </View>);
});

const H = 164, SHELF = H * (130 / 170), MAX = 5;

/**
 * Vitrine éclairée : les compléments posés sur la tablette, avec l'état du jour sur l'étiquette.
 * Vide, elle présente trois flacons éteints. `seen` : la carte est à l'écran, un reflet passe une fois sur la vitre.
 */
export const Vitrine = React.memo(function Vitrine({ supplements, logs, seen = true, onPick }: { supplements: Supplement[]; logs: SupplementLog[]; seen?: boolean; onPick?: (x: Supplement) => void }) {
  const [w, setW] = React.useState(0);
  const k = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(k); k.value = 0;
    if (seen) k.value = withDelay(500, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) }));
    return () => cancelAnimation(k);
  }, [seen]);
  const sheen = useAnimatedStyle(() => ({ opacity: k.value > 0 && k.value < 1 ? 1 : 0, transform: [{ translateX: -90 + (w + 180) * k.value }, { skewX: '-18deg' }] }));
  const mine = supplements.slice().sort(byTime), more = mine.length - MAX;
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const slots: { key: string; name: string; x?: Supplement }[] = mine.length ? mine.slice(0, MAX).map((x) => ({ key: x.id, name: x.name, x })) : ['Créatine monohydrate', 'Whey protéine', 'Magnésium'].map((name) => ({ key: name, name }));
  return (
    <View style={v.box} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Image source={FOND} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute', width: '100%', height: H }} />
      <View style={v.row}>
        {slots.map(({ key, name, x }) => {
          const n = x ? takenToday(x, logs) : 0, max = x ? dosesOf(x) : 1, full = !!x && n >= max, m = minOf(x?.reminderTime), due = !!x && !full && m != null && m <= now;
          const body = (
            <>
              <View style={v.stand}><Flacon name={name} height={116} dim={!x} /></View>
              <View style={v.tag}>
                <Text style={v.name} numberOfLines={1}>{shortName(name)}</Text>
                {x ? (full ? <View style={v.state}><Icon name="check" size={11} color={c.mint} stroke={2.4} /><Text style={[v.sub, { color: c.mint }]}>Pris</Text></View>
                  : <Text style={[v.sub, due && { color: c.amber }]} numberOfLines={1}>{max > 1 ? `${n}/${max}` : due ? 'À prendre' : x.reminderTime ? hourText(x.reminderTime) : 'Libre'}</Text>) : null}
              </View>
            </>);
          return x && onPick ? <Pressable key={key} style={v.slot} onPress={() => onPick(x)} accessibilityLabel={full ? `${x.name}, pris` : `Prendre ${x.name}`}>{body}</Pressable> : <View key={key} style={v.slot}>{body}</View>;
        })}
      </View>
      {more > 0 ? <View style={v.more}><Text style={v.moreT}>+{more}</Text></View> : null}
      <Animated.View pointerEvents="none" style={[v.sheen, sheen]}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(236,228,255,0.16)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View pointerEvents="none" style={v.edge} />
    </View>);
});

const v = StyleSheet.create({
  box: { height: H, borderRadius: 16, overflow: 'hidden', backgroundColor: '#110f19' },
  row: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 6, height: H },
  slot: { flex: 1, maxWidth: 92, height: H, alignItems: 'center' },
  // le bas du flacon (y = 140 sur 150) se pose au milieu de la tablette d'acier
  stand: { position: 'absolute', top: SHELF + 3 - 116 * (140 / 150), width: 116 * (100 / 150) },
  tag: { position: 'absolute', top: SHELF + 6, left: 1, right: 1, alignItems: 'center' },
  name: { color: c.text, fontFamily: font.medium, fontSize: 11, lineHeight: 14 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sub: { color: '#B9B4C8', fontFamily: font.regular, fontSize: 10.5, lineHeight: 13 },
  more: { position: 'absolute', right: 8, top: 10, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(9,8,12,0.7)' },
  moreT: { color: c.text, fontFamily: font.medium, fontSize: 11.5 },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 70 },
  edge: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(220,210,255,0.2)' },
});
