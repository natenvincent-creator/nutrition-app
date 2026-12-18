import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../keyboard';
import { useStore, uid } from '../store';
import { today } from '../lib/nutrition';
import { cancel, dailyAt } from '../services/notify';
import { SUPPL_CATALOG } from '../data/supplements';
import { useOffers } from '../services/offers';
import { Ring } from '../Ring';
import { AskOlos } from '../AskOlos';
import { hSuccess, hTap } from '../haptics';
import { Icon } from '../icons';
import { BigBtn, IconBtn, Pill, SectionHead } from '../sport/kit';
import { Kicker, Sub, Title } from '../progress/kit';
import { Card, Chip, Input, c, font, s } from '../ui';
import { Supplement } from '../types';

const dosesOf = (x: Supplement) => Math.max(1, x.doses ?? 1);
const fdate = (d?: string) => { if (!d) return ''; const t = new Date(d); return isNaN(+t) ? '' : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };

/** Page Compléments (onglet Sport) : cercles de prises du jour, rappels, promos de marques, Olos commerçant. */
export default function Supplements({ navigation }: any) {
  const { supplements, setSupplements, suppLogs, setSuppLogs, settings } = useStore();
  const offers = useOffers();
  const [sn, setSn] = useState(''), [sd, setSd] = useState(''), [sh, setSh] = useState(''), [sc, setSc] = useState('1');
  const count = (id: string) => suppLogs.filter((l) => l.supplementId === id && l.date === today()).length;
  const take = (x: Supplement) => {
    const n = count(x.id), max = dosesOf(x);
    if (n >= max) { setSuppLogs((p) => p.filter((l) => !(l.supplementId === x.id && l.date === today()))); hTap(); return; }
    setSuppLogs((p) => [...p, { id: uid(), date: today(), supplementId: x.id }]);
    if (n + 1 >= max) hSuccess(); else hTap();
  };
  const add = async (name: string, dose: string, time: string, doses: number, key?: string) => {
    if (!name.trim()) return; const ok = /^\d{1,2}:\d{2}$/.test(time);
    const id = ok && settings.notifications.supplements ? await dailyAt('Holmos', `${name.trim()} : c'est l'heure.`, +time.split(':')[0], +time.split(':')[1]) : null;
    setSupplements((p) => [...p, { id: id ?? uid(), name: name.trim(), dose, reminderTime: ok ? time : undefined, doses }]);
    void key;
  };
  const have = (n: string) => supplements.some((x) => x.name.toLowerCase() === n.toLowerCase());
  const done = supplements.filter((x) => count(x.id) >= dosesOf(x)).length;
  const keys = new Set(supplements.map((x) => SUPPL_CATALOG.find((k) => k.name === x.name)?.key).filter(Boolean));
  const shown = offers.offers.slice().sort((a, b) => Number(keys.has(b.supplement)) - Number(keys.has(a.supplement)));

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
      <Kicker>MUSCULATION</Kicker><Title>Compléments</Title>

      <Card glow pad={16}>
        <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 11, letterSpacing: 1.2 }}>AUJOURD'HUI</Text>
        <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 20, marginTop: 2 }}>{supplements.length ? `${done}/${supplements.length} compléments complets` : 'Aucun complément suivi'}</Text>
        {supplements.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 }}>
            {supplements.map((x) => {
              const n = count(x.id), max = dosesOf(x), full = n >= max;
              return (
                <Pressable key={x.id} onPress={() => take(x)} accessibilityLabel={`${x.name}, ${n} sur ${max}`} style={{ width: 92, alignItems: 'center' }}>
                  <Ring value={n} target={max} size={84} stroke={6} color={full ? c.mint : c.accentSoft} label={full ? '✓' : `${n}/${max}`} intensity={full ? 1 : 0.6} />
                  <Text numberOfLines={2} style={{ color: c.text, fontFamily: font.medium, fontSize: 12, textAlign: 'center', marginTop: 6 }}>{x.name}</Text>
                  <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}>{x.dose}</Text>
                </Pressable>);
            })}
          </View>)}
        {supplements.length > 0 && <Sub>Touche un cercle à chaque prise. Un nouvel appui quand il est plein le remet à zéro.</Sub>}
      </Card>

      <AskOlos label="Demander au marchand Olos" onPress={() => navigation.navigate('Olos', { topic: 'suppl' })} />

      <SectionHead title="Mes compléments" />
      {supplements.map((x) => (
        <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.border, marginBottom: 8, backgroundColor: 'rgba(255,255,255,0.03)' }}>
          <Icon name="pill" size={20} color={c.mint} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{x.name}</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{[x.dose, `${dosesOf(x)}×/jour`, x.reminderTime && `rappel ${x.reminderTime}`].filter(Boolean).join(' · ')}</Text>
          </View>
          <IconBtn name="trash" size={34} label={`Supprimer ${x.name}`} onPress={() => { cancel(x.id); setSupplements((p) => p.filter((y) => y.id !== x.id)); }} />
        </View>))}
      {supplements.length === 0 && <Sub>Ajoute les tiens ci-dessous, avec leur dose et un rappel.</Sub>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
        {SUPPL_CATALOG.filter((k) => !have(k.name)).map((k) => <Chip key={k.key} label={`+ ${k.name}`} color={c.mint} onPress={() => add(k.name, k.dose, k.time, k.doses, k.key)} />)}
      </View>
      <Card>
        <Input placeholder="Autre complément (ex. Zinc)" value={sn} onChangeText={setSn} />
        <Input placeholder="Dose (ex. 15 mg)" value={sd} onChangeText={setSd} />
        <Input placeholder="Prises par jour (1 à 4)" value={sc} onChangeText={setSc} keyboardType="number-pad" />
        <Input placeholder="Rappel quotidien HH:MM (optionnel)" value={sh} onChangeText={setSh} keyboardType="numbers-and-punctuation" />
        <BigBtn style={{ marginTop: 6 }} icon="plus" title="Ajouter" onPress={async () => { await add(sn, sd, sh, Math.min(4, Math.max(1, Math.round(+sc) || 1))); setSn(''); setSd(''); setSh(''); setSc('1'); }} />
      </Card>

      <SectionHead title="Bonnes affaires" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {SUPPL_CATALOG.map((k) => <Chip key={k.key} label={`Promos ${k.name.split(' ')[0].toLowerCase()}`} color={c.amber} onPress={() => Linking.openURL(`https://www.dealabs.com/search?q=${encodeURIComponent(k.key === 'creatine' ? 'creatine' : k.key === 'whey' ? 'whey' : k.name.split(' ')[0])}`).catch(() => {})} />)}
      </View>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11.5, marginBottom: 10 }}>Dealabs : promos vérifiées par la communauté, mises à jour en continu.</Text>
      <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginBottom: 10 }}>
        {offers.live ? `Prix relevés chez des marques reconnues${offers.updatedAt ? ` · mis à jour le ${fdate(offers.updatedAt)}` : ''}. Vérifie le prix sur le site avant d'acheter.` : 'Marques reconnues. Les prix et promos s’afficheront ici dès que le flux des marques sera branché : aucun prix n’est inventé.'}
      </Text>
      {shown.map((o) => (
        <Pressable key={o.id} onPress={() => { hTap(); Linking.openURL(o.url).catch(() => {}); }} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: keys.has(o.supplement) ? 'rgba(52,211,153,0.4)' : c.border, marginBottom: 8, backgroundColor: 'rgba(255,255,255,0.03)' }, pressed && { opacity: 0.7 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: font.semi, fontSize: 15 }}>{o.product}</Text>
            <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12.5 }}>{o.brand}{o.checkedAt ? ` · relevé le ${fdate(o.checkedAt)}` : ''}</Text>
            {o.promo ? <View style={{ flexDirection: 'row', marginTop: 6 }}><Pill text={o.promo} color={c.amber} /></View> : null}
          </View>
          {o.price != null ? (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: c.text, fontFamily: font.bold, fontSize: 17 }}>{o.price.toFixed(2).replace('.', ',')} €</Text>
              {o.oldPrice ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 12, textDecorationLine: 'line-through' }}>{o.oldPrice.toFixed(2).replace('.', ',')} €</Text> : o.unit ? <Text style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 }}>{o.unit}</Text> : null}
            </View>) : <Icon name="chevron" size={18} color={c.accentSoft} />}
        </Pressable>))}
    </ScrollView>
  );
}
