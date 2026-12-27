import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { today } from '../../lib/nutrition';
import { DOCTOR, LEVELS, ZONES, activePains, painDays, painExercises, setPain, zone } from '../../lib/pain';
import { Pain, PainZone } from '../../types';
import { ChangeList, LevelPicker, Sharp } from '../../pain/parts';
import { BodyMap } from '../../sport/BodyMap';
import { Button } from '../../kit';
import { hSuccess, hTap } from '../../haptics';
import { Card, c, font, s } from '../../ui';

const NONE = {}, BW = 142;

/** « J'ai mal ici » : on touche la zone, on dit combien, et on voit tout de suite ce qui change dans les séances. */
export default function Mal({ navigation, route }: any) {
  const { settings, setSettings, programs, sessions } = useStore();
  const act = activePains(settings);
  const first: Pain | undefined = act.find((p) => p.zone === route.params?.zone) ?? act.find((p) => p.level > 0);
  const [z, setZ] = useState<PainZone | null>(first?.zone ?? null);
  const known = act.find((p) => p.zone === z && p.level > 0);
  const [lv, setLv] = useState<1 | 2 | 3 | null>((first?.level || null) as any);
  const pick = (id: PainZone) => { hTap(); setZ(id); const k = act.find((p) => p.zone === id && p.level > 0); setLv((k?.level ?? null) as any); };
  // ce que ça change, séance par séance (un exercice n'est listé qu'une fois)
  const changes = useMemo(() => {
    if (!z || !lv) return [];
    const pains = activePains({ pains: setPain(settings.pains, z, lv) }), seen = new Set<string>();
    return programs.flatMap((p) => painExercises(p.exercises, pains, sessions).changes).filter((x) => !seen.has(x.from) && seen.add(x.from));
  }, [z, lv, programs, sessions, settings.pains]);
  const same = known && known.level === lv;
  const save = () => { if (!z || !lv) return; setSettings((p) => ({ ...p, pains: setPain(p.pains, z, lv) })); hSuccess(); navigation.goBack(); };
  const healed = () => { if (!z) return; setSettings((p) => ({ ...p, pains: setPain(p.pains, z, 0) })); hSuccess(); navigation.goBack(); };
  const zn = z ? zone(z) : null, days = known ? painDays(known, today()) : 0;
  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <Card pad={14}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-evenly' }}>
          {(['face', 'dos'] as const).map((side) => (
            <View key={side} style={{ alignItems: 'center' }}>
              <View><BodyMap side={side} state={NONE} width={BW} />
                {ZONES.filter((x) => x.side === side).map((x) => { const p = act.find((y) => y.zone === x.id); return (
                  <Spot key={x.id} name={x.name} left={(x.x * BW) / 120} top={(x.y * BW) / 120} on={z === x.id} color={z === x.id ? LEVELS[(lv ?? 2) - 1].color : p ? (p.level ? LEVELS[p.level - 1].color : c.mint) : undefined} onPress={() => pick(x.id)} />); })}
              </View>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 6 }}>{side === 'face' ? 'Devant' : 'Derrière'}</Text>
            </View>))}
        </View>
      </Card>
      {!zn ? <Text style={st.hint}>Touche l'endroit qui te fait mal.</Text> : (<>
        <Card pad={15}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12, gap: 10 }}>
            <Text accessibilityRole="header" style={st.zone}>{zn.name}</Text>
            <Text style={st.small}>{known ? (days ? `Depuis ${days} jour${days > 1 ? 's' : ''}` : 'Depuis aujourd\'hui') : 'Ça fait mal comment ?'}</Text>
          </View>
          <LevelPicker value={lv} onChange={setLv} />
        </Card>
        {lv ? (
          <Animated.View entering={FadeIn.duration(240)}>
            {lv === 3 || (known && days >= DOCTOR) ? <Sharp long={lv !== 3} style={{ marginBottom: 12 }} /> : null}
            <Card pad={15} accent={c.accentSoft}>
              <Text style={st.lab}>Ce qui change dans tes séances</Text>
              {programs.length ? <ChangeList items={changes} /> : <Text style={st.text}>Tu n'as pas encore de séance type. Tes prochaines séances seront adaptées.</Text>}
              <Text style={[st.small, { marginTop: 10, lineHeight: 18 }]}>Tes séances types restent intactes. Olos reprend des nouvelles dans 3 jours, et tes exercices reviennent dès que ça va mieux.</Text>
            </Card>
            <View style={{ gap: 6, marginTop: 2 }}>
              {same ? <Button title="Ça va mieux" onPress={healed} /> : <Button title={known ? 'Mettre à jour' : 'Adapter mes séances'} onPress={save} />}
              {known && !same ? <Button title="Ça va mieux" variant="plain" onPress={healed} /> : null}
            </View>
          </Animated.View>) : null}
        <Text style={[st.small, { textAlign: 'center', marginTop: 10 }]}>Ce n'est pas un avis médical.</Text>
      </>)}
    </ScrollView>);
}

/** Un point du corps : il bat trois fois quand on le choisit, puis reste allumé. */
function Spot({ name, left, top, on, color, onPress }: { name: string; left: number; top: number; on: boolean; color?: string; onPress: () => void }) {
  const v = useSharedValue(0);
  useEffect(() => { v.value = 0; if (on) v.value = withDelay(60, withRepeat(withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }), 3, false)); }, [on]);
  const halo = useAnimatedStyle(() => ({ opacity: v.value > 0 && v.value < 1 ? 0.55 * (1 - v.value) : 0, transform: [{ scale: 0.6 + v.value * 1.3 }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={onPress} style={{ position: 'absolute', left: left - 22, top: top - 22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: color ?? c.accentSoft }, halo]} />
      <View style={on ? { width: 20, height: 20, borderRadius: 10, borderWidth: 3, borderColor: '#fff', backgroundColor: color } : { width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: color ?? '#E9DFFF', backgroundColor: color ?? 'rgba(9,8,12,0.6)' }} />
    </Pressable>);
}
const st = StyleSheet.create({
  hint: { color: c.text, fontFamily: font.regular, fontSize: 15, textAlign: 'center', marginTop: 8 },
  zone: { color: c.text, fontFamily: font.display, fontSize: 22 }, small: { color: c.mute, fontFamily: font.regular, fontSize: 12.5 },
  lab: { color: c.accentSoft, fontFamily: font.semi, fontSize: 13, marginBottom: 4 }, text: { color: c.text, fontFamily: font.regular, fontSize: 14, lineHeight: 20, marginTop: 4 },
});
