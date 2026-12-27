import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Counted, c, font } from '../ui';
import { Icon } from '../icons';
import { hTap } from '../haptics';
import { Tuft } from '../plants';
import { Fade, Liquid, Stand } from '../progress/decors';
import { SAP, SOFT } from '../progress/scenes';

/**
 * Les décors en volume des sous-pages de Sport : un grand objet de verre et d'acier par page, pré-rendu
 * (scripts/sport/render.cjs). Seules les valeurs sont posées par-dessus, dans le même repère de 390 de large.
 */
const VIO = ['#CDBCFF', '#8E6BFF', '#4C2FB4'] as const;

/** Récupération : une éprouvette graduée de 0 à 100. Un seul niveau : la forme du jour, lue sur l'échelle. */
export function FioleScene({ score, headline, sub, empty }: { score: number; headline: string; sub: string; empty?: boolean }) {
  const p = empty ? 0 : Math.max(0, Math.min(100, score)) / 100;
  return (
    <Stand img="eprouvette" label={empty ? `Forme du jour : pas encore de score. ${headline}` : `Forme du jour : ${score} sur 100. ${headline}`}
      plants={(v, k) => <><Tuft v={v} kind="a" cx={14 * k} h={86 * k} /><Tuft v={v} kind="c" cx={372 * k} h={100 * k} flip /></>}
      under={(v, k) => (<>
        <View pointerEvents="none" style={{ position: 'absolute', left: 42 * k, top: 30 * k, width: 56 * k, height: 228 * k, backgroundColor: 'rgba(12,10,20,0.78)' }} />
        <Liquid v={v} k={k} x={70} w={56} bottom={258} max={228} lvl={228 * p} r={0} colors={VIO} />
      </>)}
      over={(v, k) => (
        <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
          {[[0, 258], [50, 144], [100, 30]].map(([n, y]) => <Text key={n} allowFontScaling={false} style={{ position: 'absolute', left: 126 * k, top: (y - 8) * k, color: SOFT, fontFamily: font.regular, fontSize: 12 * k }}>{n}</Text>)}
          <View style={{ position: 'absolute', left: 168 * k, width: 206 * k, top: 40 * k }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              {empty ? <Text allowFontScaling={false} style={[st.lit, { fontSize: 84 * k, lineHeight: 92 * k }]}>–</Text> : <Counted value={score} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.lit, { fontSize: 84 * k, lineHeight: 92 * k }]}>{n}</Text>}</Counted>}
              {empty ? null : <Text allowFontScaling={false} style={[st.soft, { fontSize: 15 * k, marginLeft: 8 }]}>sur 100</Text>}
            </View>
            <Text allowFontScaling={false} style={[st.soft, { fontSize: 13 * k, marginTop: 2 }]}>forme du jour</Text>
            <Text style={[st.strong, { fontSize: 16 * k, marginTop: 22 * k }]}>{headline}</Text>
            <Text style={[st.soft, { fontSize: 13 * k, lineHeight: 18 * k, marginTop: 6 }]} numberOfLines={4}>{sub}</Text>
          </View>
        </Fade>)} />);
}

export type WeekDay = { letter: string; title?: string; planned: boolean; today: boolean; past: boolean };
/** Ma semaine : sept alvéoles, une par jour. Une lumière dans l'alvéole quand une séance a eu lieu, un anneau pointillé quand elle est prévue. */
export function BoardScene({ days, n, goal, streak }: { days: WeekDay[]; n: number; goal: number; streak: number }) {
  return (
    <Stand img="tableau" label={`${n} séances sur ${goal} cette semaine`}
      plants={(v, k) => <><Tuft v={v} kind="b" cx={372 * k} h={84 * k} flip /><Tuft v={v} kind="c" cx={16 * k} h={78 * k} /></>}
      head={() => (
        <View style={{ paddingHorizontal: 20, paddingTop: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={st.soft}>Cette semaine</Text>
          <Text style={st.soft}>{streak > 1 ? `Série : ${streak} semaines` : `Objectif ${goal} séances`}</Text>
        </View>)}
      over={(v, k) => (
        <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
          {days.map((d, i) => {
            const x = (45 + 50 * i) * k, on = !!d.title;
            return (
              <View key={i} style={{ position: 'absolute', left: x - 26 * k, top: 56 * k, width: 52 * k, alignItems: 'center' }}>
                <View style={{ width: 52 * k, height: 52 * k, alignItems: 'center', justifyContent: 'center' }}>
                  <Svg width={52 * k} height={52 * k} viewBox="0 0 52 52" style={StyleSheet.absoluteFill}>
                    {on ? <><Circle cx={26} cy={26} r={19} fill={SAP} /><Circle cx={26} cy={26} r={19} fill="none" stroke="#E6DCFF" strokeWidth={1.4} /><Circle cx={20} cy={19} r={5} fill="#fff" opacity={0.35} /></> : null}
                    {!on && d.planned && !d.past ? <Circle cx={26} cy={26} r={18} fill="none" stroke="#C9B8FF" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="3 4" /> : null}
                    {d.today && !on ? <Circle cx={26} cy={26} r={19} fill="none" stroke="#E6DCFF" strokeWidth={1.6} /> : null}
                  </Svg>
                  {on ? <Text allowFontScaling={false} style={{ color: '#120A2E', fontFamily: font.semi, fontSize: 14 * k }}>{d.title!.trim().charAt(0).toUpperCase()}</Text> : null}
                </View>
              </View>);
          })}
          {days.map((d, i) => <Text key={i} allowFontScaling={false} style={{ position: 'absolute', left: (45 + 50 * i - 20) * k, width: 40 * k, top: 138 * k, textAlign: 'center', color: d.today ? c.text : SOFT, fontFamily: d.today ? font.semi : font.regular, fontSize: 13 * k }}>{d.letter}</Text>)}
        </Fade>)} />);
}

/** Créer une séance : la console, un gros bouton de verre qui démarre une séance libre. */
export function ConsoleScene({ running, onPress }: { running: boolean; onPress: () => void }) {
  return (
    <Stand img="console" label={running ? 'Reprendre la séance en cours' : 'Démarrer une séance libre'}
      plants={(v, k) => <><Tuft v={v} kind="a" cx={14 * k} h={70 * k} /><Tuft v={v} kind="b" cx={378 * k} h={76 * k} flip /></>}
      over={(v, k) => (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable accessibilityRole="button" accessibilityLabel={running ? 'Reprendre la séance en cours' : 'Démarrer une séance libre'} onPress={() => { hTap(); onPress(); }}
            style={({ pressed }) => ({ position: 'absolute', left: 143 * k, top: 66 * k, width: 104 * k, height: 70 * k, borderRadius: 35 * k, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Icon name={running ? 'play' : 'plus'} size={34 * k} color="#fff" stroke={2} />
          </Pressable>
          <Fade v={v} from={0.15} style={StyleSheet.absoluteFill}>
            <Text allowFontScaling={false} style={{ position: 'absolute', left: 0, right: 0, top: 152 * k, textAlign: 'center', color: c.text, fontFamily: font.semi, fontSize: 13 * k }}>{running ? 'Reprendre la séance en cours' : 'Séance libre'}</Text>
          </Fade>
        </View>)} />);
}
export type Tag = { id: string; name: string; sub: string; min: string; color: string };
/** Mes séances : un rail d'acier, une étiquette de verre par séance type. Les places libres invitent à en créer une. */
export function RailScene({ tags, onOpen, onNew }: { tags: Tag[]; onOpen: (id: string) => void; onNew: () => void }) {
  return (
    <Stand img="rail" label={tags.length ? `${tags.length} séances types enregistrées` : 'Aucune séance type enregistrée'}
      plants={(v, k) => <Tuft v={v} kind="c" cx={378 * k} h={64 * k} flip />}
      over={(v, k) => (
        <View style={StyleSheet.absoluteFill}>
          {Array.from({ length: 4 }, (_, i) => {
            const t = tags[i], left = (16 + 92 * i) * k;
            return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={t ? t.name : 'Créer une séance type'} onPress={() => { hTap(); t ? onOpen(t.id) : onNew(); }}
                style={({ pressed }) => ({ position: 'absolute', left: left + 3 * k, top: 73 * k, width: 76 * k, height: 110 * k, paddingHorizontal: 7 * k, paddingTop: 12 * k, opacity: pressed ? 0.7 : 1 })}>
                {t ? (<>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ width: 18 * k, height: 3, borderRadius: 2, backgroundColor: t.color }} /><Text allowFontScaling={false} numberOfLines={1} style={{ color: c.accentSoft, fontFamily: font.medium, fontSize: 11.5 * k }}>{t.min}</Text></View>
                  <Text allowFontScaling={false} numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 13 * k, lineHeight: 16 * k, marginTop: 8 * k }}>{t.name}</Text>
                  <Text allowFontScaling={false} numberOfLines={2} style={{ color: SOFT, fontFamily: font.regular, fontSize: 11.5 * k, lineHeight: 15 * k, marginTop: 5 * k }}>{t.sub}</Text>
                </>) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}>
                    <Icon name="plus" size={22} color={c.mute} />
                    {i === tags.length ? <Text allowFontScaling={false} style={{ color: c.mute, fontFamily: font.regular, fontSize: 11 * k, marginTop: 6 }}>Créer</Text> : null}
                  </View>)}
              </Pressable>);
          })}
        </View>)} />);
}

/** Séance : quatre fenêtres de verre sur un pupitre, les chiffres de la séance y sont allumés. */
export function PupitreScene({ stats, label }: { stats: { v: number | string; l: string }[]; label: string }) {
  return (
    <Stand img="pupitre" label={label}
      plants={(v, k) => <><Tuft v={v} kind="b" cx={380 * k} h={70 * k} flip /><Tuft v={v} kind="a" cx={8 * k} h={64 * k} /></>}
      over={(v, k) => (
        <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
          {stats.slice(0, 4).map((x, i) => (
            <View key={x.l} style={{ position: 'absolute', left: (18 + 90.5 * i) * k, width: 82 * k, top: 38 * k, alignItems: 'center' }}>
              {typeof x.v === 'number' ? <Counted value={x.v} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.lit, { fontSize: 36 * k, lineHeight: 42 * k }]}>{n}</Text>}</Counted>
                : <Text allowFontScaling={false} style={[st.lit, { fontSize: 36 * k, lineHeight: 42 * k }]}>{x.v}</Text>}
              <Text allowFontScaling={false} numberOfLines={1} style={[st.soft, { fontSize: 12 * k, marginTop: 4 }]}>{x.l}</Text>
            </View>))}
        </Fade>)} />);
}

/** Exercices : le râtelier d'haltères, avec le nombre d'exercices allumé au-dessus. */
export function RackScene({ count, label }: { count: number; label: string }) {
  return (
    <Stand img="halteres" label={`${count} ${label}`}
      plants={(v, k) => <><Tuft v={v} kind="c" cx={372 * k} h={92 * k} flip /><Tuft v={v} kind="a" cx={22 * k} h={86 * k} /></>}
      over={(v, k) => (
        <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
          <View style={{ position: 'absolute', left: 24 * k, top: 8 * k, flexDirection: 'row', alignItems: 'baseline' }}>
            <Counted value={count} v={v} from={0.2}>{(n) => <Text allowFontScaling={false} style={[st.lit, { fontSize: 56 * k, lineHeight: 64 * k }]}>{n}</Text>}</Counted>
            <Text allowFontScaling={false} style={[st.soft, { fontSize: 15 * k, marginLeft: 8 }]}>{label}</Text>
          </View>
        </Fade>)} />);
}

export type Bay = { name: string; sub: string };
/** Nouvelle séance : un établi à huit alvéoles. Chaque exercice ajouté allume une alvéole ; les vides invitent à en ajouter. */
export function BenchScene({ bays, sets, minutes, onAdd }: { bays: Bay[]; sets: number; minutes: number; onAdd: () => void }) {
  return (
    <Stand img="casier" label={bays.length ? `${bays.length} exercices, ${sets} séries, environ ${minutes} minutes` : 'Aucun exercice pour le moment'}
      plants={(v, k) => <><Tuft v={v} kind="b" cx={382 * k} h={64 * k} flip /><Tuft v={v} kind="a" cx={8 * k} h={60 * k} /></>}
      over={(v, k) => (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {Array.from({ length: 8 }, (_, n) => {
            const i = n % 4, j = Math.floor(n / 4), b = bays[n], on = !!b;
            return (
              <Pressable key={n} disabled={on} accessibilityRole={on ? undefined : 'button'} accessibilityLabel={on ? b.name : 'Ajouter des exercices'} onPress={() => { hTap(); onAdd(); }}
                style={{ position: 'absolute', left: (20 + 92 * i) * k, top: (30 + 56 * j) * k, width: 74 * k, height: 48 * k, paddingHorizontal: 6 * k, justifyContent: 'center', alignItems: on ? 'flex-start' : 'center' }}>
                {on ? (<>
                  <View style={{ position: 'absolute', left: 6 * k, top: 6 * k, width: 6 * k, height: 6 * k, borderRadius: 3 * k, backgroundColor: SAP }} />
                  <Text allowFontScaling={false} numberOfLines={2} style={{ color: c.text, fontFamily: font.semi, fontSize: 11 * k, lineHeight: 13 * k, marginTop: 8 * k }}>{b.name}</Text>
                  <Text allowFontScaling={false} numberOfLines={1} style={{ color: SOFT, fontFamily: font.regular, fontSize: 10.5 * k }}>{b.sub}</Text>
                </>) : <Icon name="plus" size={16} color="rgba(185,180,200,0.45)" />}
              </Pressable>);
          })}
          <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
            <Text allowFontScaling={false} style={{ position: 'absolute', left: 24 * k, right: 24 * k, top: 148 * k, textAlign: 'center', color: SOFT, fontFamily: font.medium, fontSize: 12.5 * k }}>{bays.length ? `${bays.length} exercices, ${sets} séries, environ ${minutes} min` : 'Ajoute un exercice : il s\'allume ici'}</Text>
          </Fade>
        </View>)} />);
}

export type Card = { id: string; zone: string; sub: string };
/** Séances prêtes : une étagère de cartes, une par séance de la liste. Toucher une carte l'ouvre. */
export function ShelfScene({ cards, total, onOpen }: { cards: Card[]; total: number; onOpen: (id: string) => void }) {
  return (
    <Stand img="cartes" label={`${total} séances prêtes`}
      plants={(v, k) => <><Tuft v={v} kind="c" cx={384 * k} h={74 * k} flip /><Tuft v={v} kind="a" cx={6 * k} h={66 * k} /></>}
      over={(v, k) => (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {cards.slice(0, 5).map((cd, i) => (
            <Pressable key={cd.id} accessibilityRole="button" accessibilityLabel={`${cd.zone}, ${cd.sub}`} onPress={() => { hTap(); onOpen(cd.id); }}
              style={{ position: 'absolute', left: (6 + 78 * i) * k + 3, top: 31 * k, width: 61 * k, height: 91 * k, paddingHorizontal: 5 * k, paddingTop: 12 * k }}>
              <Text allowFontScaling={false} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: c.text, fontFamily: font.semi, fontSize: 10 * k, lineHeight: 14 * k }}>{cd.zone}</Text>
              <Text allowFontScaling={false} numberOfLines={2} style={{ position: 'absolute', left: 5 * k, right: 4 * k, bottom: 8 * k, color: SOFT, fontFamily: font.regular, fontSize: 10.5 * k, lineHeight: 13 * k }}>{cd.sub}</Text>
            </Pressable>))}
          <Fade v={v} from={0.2} style={StyleSheet.absoluteFill}>
            <Text allowFontScaling={false} style={{ position: 'absolute', left: 8 * k, top: 4 * k, color: SOFT, fontFamily: font.regular, fontSize: 13 * k }}>{total} séances</Text>
          </Fade>
        </View>)} />);
}

/** Prolonge la feuille jusqu'en bas de l'écran quand la page est courte : plus de bande noire sous le contenu. */
export function Floor({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, backgroundColor: '#15131B' }} />
      {children}
    </View>);
}

const st = StyleSheet.create({
  soft: { color: SOFT, fontFamily: font.regular, fontSize: 13 },
  strong: { color: c.text, fontFamily: font.medium, fontSize: 13.5, marginTop: 9 },
  lit: { color: '#F4F0FF', fontFamily: font.num, textShadowColor: 'rgba(142,107,255,0.9)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
});
