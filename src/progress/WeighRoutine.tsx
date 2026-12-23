import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import { DAYS_FR } from '../lib/weeklyReview';
import { WEIGH_CONDS, WEIGH_WHY, condOf, nextWeigh, routineHour, routineOn, weighWeeks } from '../lib/weighRoutine';
import { Card, Chip, c, font } from '../ui';
import { Icon } from '../icons';
import { BigBtn, SectionHead, Stepper } from '../sport/kit';
import { Sub, k } from './kit';

/** Rendez-vous de pesée : un moment fixe, un rappel, et quatre pastilles pour la régularité. */
export function WeighRoutineCard() {
  const { settings, setSettings, weighIns } = useStore();
  const on = routineOn(settings), cond = condOf(settings);
  const next = on ? nextWeigh(settings) : null, weeks = weighWeeks(weighIns, today());
  const when = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <>
      <SectionHead title="Rendez-vous de pesée" />
      <Card glow={on} accent={c.mint}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(143,217,182,0.14)', borderWidth: 1, borderColor: 'rgba(143,217,182,0.4)' }}>
            <Icon name="scale" size={24} color={c.mint} stroke={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            {on ? (<>
              <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 22 }}>{DAYS_FR[settings.weighDay!]} · {routineHour(settings)} h</Text>
              <Text style={{ color: c.mint, fontFamily: font.medium, fontSize: 13.5, marginTop: 2 }}>{cond.label}</Text>
            </>) : (<>
              <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 18 }}>Pas de rendez-vous fixé</Text>
              <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 2 }}>Même jour, même heure, mêmes conditions.</Text>
            </>)}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'flex-start' }}>
          <Icon name="info" size={16} color={c.accentSoft} />
          <Text style={{ flex: 1, color: c.mute, fontFamily: font.regular, fontSize: 12.5, lineHeight: 18 }}>{WEIGH_WHY}</Text>
        </View>

        {on ? (<>
          <View style={{ height: 16 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{WEIGH_CONDS.map((x) => <Chip key={x.id} label={x.label} on={cond.id === x.id} onPress={() => setSettings({ ...settings, weighCond: x.id })} />)}</View>
          <Sub>{cond.hint}</Sub>
          <View style={{ height: 14 }} />
          <Stepper label="Jour" value={settings.weighDay!} step={1} min={0} max={6} format={(v) => DAYS_FR[v]} onChange={(v) => setSettings({ ...settings, weighDay: v })} />
          <View style={{ height: 12 }} />
          <Stepper label="Heure" value={routineHour(settings)} step={1} min={0} max={23} format={(v) => `${v} h`} onChange={(v) => setSettings({ ...settings, weighHour: v })} />

          <View style={{ height: 16 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 14.5 }}>Rendez-vous tenus</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {weeks.map((ok, i) => (
                <View key={i} accessibilityLabel={ok ? 'Pesée tenue' : 'Pas de pesée'} style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? 'rgba(143,217,182,0.2)' : 'transparent', borderWidth: 1.2, borderColor: ok ? c.mint : 'rgba(255,255,255,0.18)' }}>
                  {ok ? <Icon name="check" size={13} color={c.mint} stroke={2.2} /> : null}
                </View>))}
            </View>
          </View>
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, marginTop: 4 }}>Les 4 dernières semaines, la plus récente à droite.</Text>

          <View style={[k.deltaRow, { justifyContent: 'space-between', marginTop: 8 }]}>
            <Text style={k.deltaLabel}>Rappel à l'heure dite</Text>
            <Chip label={settings.weighNotif !== false ? 'Activé' : 'Coupé'} on={settings.weighNotif !== false} onPress={() => setSettings({ ...settings, weighNotif: settings.weighNotif === false })} />
          </View>
          {next ? <View style={[k.deltaRow, { justifyContent: 'space-between' }]}><Text style={k.deltaLabel}>Prochain</Text><Text style={k.deltaNow}>{when(next)}</Text></View> : null}
          <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, lineHeight: 17, marginTop: 6 }}>Une pesée prise à un autre moment reste dans l'historique, mais ne compte pas dans la tendance. Tes pesées d'avant ce réglage restent comptées.</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setSettings({ ...settings, weighDay: undefined })} style={{ alignSelf: 'flex-start', marginTop: 12 }}><Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>Retirer le rendez-vous</Text></Pressable>
        </>) : (<>
          <View style={{ height: 14 }} />
          <BigBtn icon="check" title="Fixer le vendredi à 21 h" onPress={() => setSettings({ ...settings, weighDay: 5, weighHour: 21, weighCond: 'avantRepas', weighNotif: true })} />
          <Sub>Tu pourras changer le jour, l'heure et les conditions juste après.</Sub>
        </>)}
      </Card>
    </>);
}
