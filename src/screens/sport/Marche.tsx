import { PAGE_END } from '../../lib/pageEnd';
import { EmptyState } from '../../kit';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KScroll as ScrollView } from '../../keyboard';
import { useStore } from '../../store';
import { Card, c, font, s } from '../../ui';
import { Head, Row, h } from '../../hubKit';
import { baselineSteps, extraKcal, useActivity, walkKcal, walkMinutes } from '../../lib/walk';
import { fnum, frDate } from '../../lib/suivi';

const hm = (t: number) => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
const km = (m: number) => `${fnum(m / 1000, 1)} km`;

/** Résumé de la Marche pour l'onglet Sport (pas du jour, distance, calories ajoutées). */
export function MarcheCard({ onOpen, onSetup }: { onOpen: () => void; onSetup: () => void }) {
  const { profile, settings } = useStore();
  const act = useActivity();
  const day = act?.days[act.days.length - 1];
  if (!settings.healthConnect || !day) {
    return (
      <Card pad={14}>
        <Row first title="Marche automatique" sub="Active Santé Connect pour compter tes pas" color={c.mint} onPress={onSetup} />
      </Card>);
  }
  const base = baselineSteps(profile.activity), extra = extraKcal(day.steps, profile);
  const min = day.walks.reduce((t, w) => t + walkMinutes(w), 0);
  return (
    <Card pad={14} accent={c.mint}>
      <View style={st.between}>
        <Text style={st.t}>Marche aujourd'hui</Text>
        <Text style={h.muted}>{day.walks.length ? `${day.walks.length} marche${day.walks.length > 1 ? 's' : ''}, ${min} min` : 'Aucune marche détectée'}</Text>
      </View>
      <View style={[st.between, { marginTop: 10, alignItems: 'flex-end' }]}>
        <View><Text style={st.big}>{day.steps.toLocaleString('fr-FR')}<Text style={st.u}> pas</Text></Text><Text style={h.muted}>{km(day.meters)}, base de ton profil : {base.toLocaleString('fr-FR')} pas</Text></View>
      </View>
      <View style={st.track}><View style={[st.fill, { width: `${Math.min(100, (day.steps / (base * 1.6)) * 100)}%` }]} /><View style={[st.mark, { left: `${100 / 1.6}%` }]} /></View>
      <Text style={[st.note, extra ? { color: c.mint } : null]}>{extra ? `+${extra} kcal ajoutées à ton objectif du jour` : `Au-delà de ${base.toLocaleString('fr-FR')} pas, chaque pas ajoute des calories à ton objectif.`}</Text>
      <Row title="Mes marches de la semaine" color={c.mint} onPress={onOpen} />
    </Card>);
}

/** Page Marche : la semaine de pas, chaque marche détectée et la règle de calcul. */
export default function Marche() {
  const { profile } = useStore();
  const act = useActivity();
  const days = act?.days ?? [];
  const base = baselineSteps(profile.activity);
  const max = Math.max(base * 1.3, ...days.map((d) => d.steps));
  return (
    <ScrollView overScrollMode="never" style={s.screen} fadingEdgeLength={28} contentContainerStyle={{ paddingBottom: PAGE_END }}>
      <Card pad={16}>
        <Text style={st.t}>Pas sur 7 jours</Text>
        <View style={st.chart}>
          <View style={[st.base, { bottom: 20 + (base / max) * 130 }]} />
          {days.map((d) => (
            <View key={d.date} style={st.col}>
              <Text style={st.colV}>{d.steps >= 1000 ? `${fnum(d.steps / 1000, 1)} k` : d.steps}</Text>
              <View style={[st.bar, { height: Math.max(3, (d.steps / max) * 130), backgroundColor: d.steps > base ? c.mint : 'rgba(143,217,182,0.35)' }]} />
              <Text style={st.colL}>{new Date(d.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase()}</Text>
            </View>))}
        </View>
        <Text style={h.muted}>Pointillés : {base.toLocaleString('fr-FR')} pas, la marche déjà comptée dans ton niveau d'activité.</Text>
      </Card>

      {days.slice().reverse().filter((d) => d.walks.length).map((d) => (
        <View key={d.date}>
          <Head title={frDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })} action={extraKcal(d.steps, profile) ? `+${extraKcal(d.steps, profile)} kcal` : undefined} />
          <Card pad={14}>
            {d.walks.map((w, i) => (
              <Row key={w.start} first={i === 0} title={`${hm(w.start)}, ${walkMinutes(w)} min`} sub={`${km(w.meters)}, ${w.steps.toLocaleString('fr-FR')} pas, ${Math.round(w.steps / Math.max(1, walkMinutes(w)))} pas/min`} right={`${walkKcal(w, profile.weightKg)} kcal`} />))}
          </Card>
        </View>))}
      {!days.some((d) => d.walks.length) ? <EmptyState icon="run" title="Aucune marche détectée" body="Une marche est comptée à partir de 8 minutes d'affilée. Garde ton téléphone sur toi : Santé Connect transmet tes pas à Holmos." /> : null}

      <Card pad={14}>
        <Text style={st.t}>Comment c'est calculé</Text>
        <Text style={[h.muted, { marginTop: 6, lineHeight: 19 }]}>Ton niveau d'activité inclut déjà environ {base.toLocaleString('fr-FR')} pas par jour. Seuls les pas au-delà ajoutent des calories à ton objectif (environ {fnum(0.045 * profile.weightKg, 1)} kcal pour 100 pas à ton poids), pour ne jamais les compter deux fois. Les calories affichées pour chaque marche sont données à titre indicatif.</Text>
      </Card>
    </ScrollView>);
}

const st = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  t: { color: c.text, fontFamily: font.semi, fontSize: 15 },
  big: { color: c.text, fontFamily: font.num, fontSize: 30 },
  u: { color: c.mute, fontFamily: font.regular, fontSize: 13 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', marginTop: 12, overflow: 'visible' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 3, backgroundColor: c.mint },
  mark: { position: 'absolute', top: -4, bottom: -4, width: 1.5, backgroundColor: 'rgba(255,255,255,0.6)' },
  note: { color: c.mute, fontFamily: font.regular, fontSize: 12.5, marginTop: 10, marginBottom: 4 },
  chart: { height: 180, flexDirection: 'row', alignItems: 'flex-end', marginTop: 10, marginBottom: 8 },
  base: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.35)' },
  col: { flex: 1, alignItems: 'center' },
  colV: { color: c.mute, fontFamily: font.regular, fontSize: 10, marginBottom: 4 },
  bar: { width: 18, borderRadius: 5 },
  colL: { color: c.mute, fontFamily: font.regular, fontSize: 11, marginTop: 6, height: 14 },
});
