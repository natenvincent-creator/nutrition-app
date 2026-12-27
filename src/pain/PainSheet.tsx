import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useStore } from '../store';
import { ZONES, activePains, setPain, zone } from '../lib/pain';
import { PainZone } from '../types';
import { Live, live } from '../sport/live';
import { adaptLive } from '../sport/painLive';
import { OlosArt } from '../orb/OlosArt';
import { hSuccess, hTap } from '../haptics';
import { Button, surface } from '../kit';
import { c, font } from '../ui';
import { ChangeList, LevelPicker, Sharp } from './parts';

/** Pendant la séance : où ça tire, combien, et la suite s'adapte tout de suite. */
export function PainSheet({ l, bottom, onClose, onDone }: { l: Live; bottom: number; onClose: () => void; onDone: (text: string) => void }) {
  const { settings, setSettings, sessions } = useStore();
  const [z, setZ] = useState<PainZone | null>(null), [lv, setLv] = useState<1 | 2 | 3 | null>(null), [step, setStep] = useState(0);
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }); }, []);
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; }); return () => s.remove(); }, []);
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 60 }] }));
  const r = useMemo(() => (z && lv ? adaptLive(l, activePains({ pains: setPain(settings.pains, z, lv) }), sessions, z) : null), [z, lv, l.items, sessions, settings.pains]);
  const go = () => { if (!z || !lv || !r) return; live.set(r.live); setSettings((p) => ({ ...p, pains: setPain(p.pains, z, lv) })); hSuccess(); onDone(r.changes.length ? `Séance adaptée pour ${zone(z).the}.` : 'C\'est noté. La suite ne force pas dessus.'); };
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]}>
      <Pressable accessibilityLabel="Fermer" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,3,8,0.66)' }]} />
      <Animated.View accessibilityViewIsModal style={[st.sheet, { paddingBottom: Math.max(bottom, 12) + 84 }, a]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <View style={{ marginTop: -44, marginLeft: -10 }}><OlosArt size={88} bandana /></View>
          <Text accessibilityRole="header" style={st.t}>{step && z ? (lv !== 3 ? `On ménage ${zone(z).the}` : `${zone(z).name} au repos`) : 'Pose la charge. Où ça tire\u00a0?'}</Text>
        </View>
        {step === 0 ? (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ZONES.map((x) => <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ checked: z === x.id }} onPress={() => { hTap(); setZ(x.id); }} style={[st.z, z === x.id && st.zOn]}><Text style={{ color: c.text, fontFamily: font.medium, fontSize: 14.5 }}>{x.name}</Text></Pressable>)}
            </View>
            <LevelPicker value={lv} onChange={setLv} />
            <Button title="Voir la solution" disabled={!z || !lv} onPress={() => setStep(1)} />
          </View>
        ) : r && z ? (
          <View style={{ gap: 12 }}>
            {lv === 3 ? <Sharp /> : null}
            <ScrollView overScrollMode="never" style={{ maxHeight: 190 }} showsVerticalScrollIndicator={false}>
              {r.changes.length ? <ChangeList items={r.changes} /> : <Text style={st.s}>La suite de ta séance ne force pas sur cette zone : tu peux continuer comme prévu.</Text>}
            </ScrollView>
            <Text style={st.s}>Tes séries déjà faites sont gardées. Tes prochaines séances seront adaptées aussi. Ce n'est pas un avis médical.</Text>
            <Button title="Continuer la séance" onPress={go} />
            <Button title="Changer ma réponse" variant="plain" onPress={() => setStep(0)} />
          </View>) : null}
      </Animated.View>
    </View>);
}
const st = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: surface.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: 'rgba(240,138,108,0.5)', paddingHorizontal: 16, paddingTop: 14 },
  t: { flex: 1, color: c.text, fontFamily: font.display, fontSize: 20, lineHeight: 25 }, s: { color: c.mute, fontFamily: font.regular, fontSize: 13, lineHeight: 18.5 },
  z: { height: 46, borderRadius: 15, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' }, zOn: { borderColor: '#F08A6C', backgroundColor: 'rgba(240,138,108,0.16)' },
});
