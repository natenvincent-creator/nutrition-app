import React, { useMemo, useState } from 'react';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import { useStore } from '../../store';
import { today } from '../../lib/nutrition';
import { inMode, isOn, KEYS, minText, MODE_MAX, modeOf, RemindKey, RemindMode, shifted, timeOf } from '../../lib/reminders';
import { hTap } from '../../haptics';
import { Seg } from '../../hubKit';
import { Chip, c, font } from '../../ui';
import { Button, ListGroup, SectionTitle, space, surface, type } from '../../kit';
import { Page, SwitchRow } from './Pages';

const NAME: Record<RemindKey, string> = { morning: 'Plan du matin', lunch: 'Déjeuner', pre: 'Avant la séance', gap: 'Ce qui te manque', dinner: 'Dîner', recap: 'Récap du soir' };
const MODES: { v: RemindMode; l: string }[] = [{ v: 'calm', l: 'Discret' }, { v: 'tap', l: 'En un appui' }, { v: 'guide', l: 'Guidé' }];
const ABOUT: Record<RemindMode, string> = {
  calm: 'Du texte seul. Un appui ouvre la bonne page.',
  tap: 'Ton repas habituel ou une idée calculée, à noter depuis la notification.',
  guide: 'Comme « En un appui », avec ton plan le matin et un rappel avant la séance.',
};
const WHY: Record<RemindKey, string> = {
  morning: 'Tes calories du jour, et si une séance est prévue', lunch: 'Seulement si rien n\'est noté', dinner: 'Seulement si rien n\'est noté',
  pre: '45 minutes avant ton heure habituelle', gap: 'Si tu es loin de ta cible ; après le dîner, vers 21 h 15', recap: 'S\'il reste de la place dans la journée',
};

/** Les rappels de la journée sur une ligne de temps : mode, heures apprises ou choisies, et ce qui est coupé. */
export function CompteNotifs() {
  const { settings, setSettings, meals, sessions } = useStore();
  const [open, setOpen] = useState<RemindKey | null>(null);
  const mode = modeOf(settings), day = today();
  const rows = useMemo(() => KEYS.map((k) => ({ k, ...timeOf(k, { meals, sessions, settings }, day) })).sort((a, b) => (a.minute ?? 1035) - (b.minute ?? 1035)), [meals, sessions, settings, day]);
  const save = (p: Partial<NonNullable<typeof settings.remind>>) => setSettings((s) => ({ ...s, remind: { ...s.remind, ...p } }));
  const toggle = (k: RemindKey, v: boolean) => save({ off: KEYS.filter((x) => (x === k ? !v : !isOn(x, settings))) });
  const hour = (k: RemindKey, m: number | null) => { const hours = { ...settings.remind?.hours }; if (m == null) delete hours[k]; else hours[k] = m; save({ hours }); };
  return (
    <Page>
      <Seg big value={mode} options={MODES} onChange={(v) => save({ mode: v })} />
      <Text style={[type.footnote, { marginTop: space.md, marginHorizontal: space.xs, lineHeight: 19 }]}>{ABOUT[mode]} {MODE_MAX[mode]} par jour au maximum, jamais la nuit.</Text>

      <SectionTitle title="Ta journée" />
      <View style={[surface.panel, { paddingVertical: space.sm, paddingHorizontal: space.md }]}>
        {rows.map((r, i) => {
          const avail = inMode(r.k, mode) && r.minute != null, on = avail && isOn(r.k, settings), ex = open === r.k && avail;
          const sub = !inMode(r.k, mode) ? 'Seulement en mode Guidé' : r.minute == null ? 'Lance deux séances dans l\'app pour qu\'Olos connaisse ton heure' : !on ? 'Désactivé'
            : r.from === 'set' ? 'Heure choisie par toi' : r.from === 'learned' && r.k !== 'pre' ? `Appris : tu le notes vers ${minText(r.learned!)}` : WHY[r.k];
          return (
            <View key={r.k} style={{ flexDirection: 'row' }}>
              <Text style={{ width: 58, paddingTop: 11, color: on ? c.text : '#7E7992', fontFamily: font.num, fontSize: 18 }}>{r.minute == null ? '' : `${Math.floor(r.minute / 60)}:${String(r.minute % 60).padStart(2, '0')}`}</Text>
              <View style={{ width: 18, alignItems: 'center' }}>
                {i < rows.length - 1 && <View style={{ position: 'absolute', top: 20, bottom: -20, width: 1.5, backgroundColor: 'rgba(155,123,255,0.25)' }} />}
                <View style={{ marginTop: 17, width: 9, height: 9, borderRadius: 5, backgroundColor: on ? c.accent : '#35313F' }} />
              </View>
              <View style={{ flex: 1, paddingLeft: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }}>
                  <Pressable disabled={!avail} accessibilityRole="button" accessibilityHint="Changer l'heure" accessibilityState={{ expanded: ex }} onPress={() => { hTap(); setOpen(ex ? null : r.k); }} style={{ flex: 1, paddingVertical: space.sm }}>
                    <Text style={[type.callout, { fontSize: 15, color: on ? c.text : c.mute }]}>{NAME[r.k]}</Text>
                    <Text style={type.footnote}>{sub}</Text>
                  </Pressable>
                  {avail && <Switch accessibilityLabel={NAME[r.k]} value={on} onValueChange={(v) => { hTap(); toggle(r.k, v); }} trackColor={{ false: 'rgba(255,255,255,0.12)', true: `${c.accent}99` }} thumbColor={on ? c.accentSoft : '#B8B5CC'} />}
                </View>
                {ex && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: space.md }}>
                    <Chip label="− 15 min" onPress={() => hour(r.k, shifted(r.k, r.minute!, -15))} />
                    <Chip label="+ 15 min" onPress={() => hour(r.k, shifted(r.k, r.minute!, 15))} />
                    {r.from === 'set' && <Chip label="Heure automatique" onPress={() => hour(r.k, null)} />}
                  </View>)}
              </View>
            </View>);
        })}
      </View>

      <SectionTitle title="Compléments" />
      <ListGroup>
        <SwitchRow label="À l'heure de chaque prise" value={settings.notifications.supplements} onChange={(v) => setSettings((s) => ({ ...s, notifications: { ...s.notifications, supplements: v } }))} />
      </ListGroup>
      <Text style={[type.footnote, { marginTop: space.lg, marginHorizontal: space.xs, lineHeight: 19 }]}>Si rien n'arrive, vérifie que les notifications de Holmos sont autorisées dans les réglages du téléphone.</Text>
      <Button variant="secondary" title="Ouvrir les réglages du téléphone" onPress={() => Linking.openSettings()} style={{ marginTop: space.md }} />
    </Page>);
}
