import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../icons';
import { c, font } from '../ui';
import { hSuccess, hTap } from '../haptics';
import { MusicId, MusicQueue, NowPlaying, appName, musicCommand, openMusicApp, playQueueItem, playSearch, readQueue } from '../services/music';
import { IconBtn } from './kit';
import { fmt } from './live';
import { useKeyboardOpen } from '../keyboard';

/**
 * Musique sans quitter la séance : titre en cours, titres à venir, recherche. Chaque lecteur choisit ce qu'il accepte :
 * ce qu'il refuse n'est pas affiché, et le bouton qui l'ouvre reste toujours là.
 */
export function MusicPanel({ np, pref, onClose }: { np: NowPlaying; pref: MusicId; onClose: () => void }) {
  const ins = useSafeAreaInsets(), typing = useKeyboardOpen();
  const [q, setQ] = useState<MusicQueue>(readQueue);
  const [ask, setAsk] = useState('');
  const [msg, setMsg] = useState('');
  const name = appName(np.app) || 'ton lecteur';
  const title = useRef(np.title); title.current = np.title;
  // Demande en attente : si le titre ne change pas en 6 s, le lecteur l'a ignorée et on le dit.
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { setQ(readQueue()); if (wait.current) { clearTimeout(wait.current); wait.current = null; setMsg(''); } }, [np.title, np.artist]);
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => { b.remove(); if (wait.current) clearTimeout(wait.current); };
  }, []);
  const follow = (ok: boolean) => {
    if (wait.current) clearTimeout(wait.current);
    if (!ok) { setMsg(`${name} n’a pas accepté la demande.`); return; }
    const before = title.current; hSuccess(); setMsg('Demande envoyée…');
    wait.current = setTimeout(() => { wait.current = null; setMsg(title.current === before ? `${name} n’a pas répondu. Ouvre-le pour choisir ton titre.` : ''); }, 6000);
  };
  const search = () => { const t = ask.trim(); if (!t) return; Keyboard.dismiss(); follow(playSearch(t)); };
  const p = np.durationMs ? Math.min(1, (np.positionMs ?? 0) / np.durationMs) : 0;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable accessibilityLabel="Fermer la musique" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,3,8,0.6)' }]} />
      <View style={[m.sheet, { paddingBottom: typing ? 12 : Math.max(ins.bottom, 12) + 84 }]}>
        <View style={m.grab} />
        <View style={m.row}><Text style={[m.h, { flex: 1 }]}>Musique</Text><IconBtn name="close" size={36} onPress={onClose} label="Fermer" /></View>
        <View style={{ gap: 14, paddingTop: 12 }}>
          <View style={[m.row, { gap: 14 }]}>
            <View style={m.art}>{np.artwork ? <Image source={{ uri: np.artwork }} style={{ width: 84, height: 84 }} /> : <Icon name="music" size={30} color={c.accentSoft} />}</View>
            <View style={{ flex: 1 }}><Text style={m.t} numberOfLines={2}>{np.title ?? 'Aucune musique'}</Text><Text style={m.s} numberOfLines={1}>{np.artist ?? 'Lance un titre dans ton appli, il apparaîtra ici.'}</Text></View>
          </View>
          {!!np.durationMs && (
            <View><View style={m.bar}><View style={[m.fill, { width: `${p * 100}%` }]} /></View>
              <View style={[m.row, { justifyContent: 'space-between', marginTop: 5 }]}><Text style={m.s}>{fmt((np.positionMs ?? 0) / 1000)}</Text><Text style={m.s}>{fmt(np.durationMs / 1000)}</Text></View></View>)}
          <View style={[m.row, { justifyContent: 'center', gap: 22 }]}>
            <IconBtn name="prev" size={52} onPress={() => musicCommand('previous')} label="Titre précédent" />
            <Pressable accessibilityLabel={np.playing ? 'Pause' : 'Lecture'} onPress={() => { hTap(); musicCommand('toggle'); }} style={m.play}><Icon name={np.playing ? 'pause' : 'play'} size={28} color={c.ink} stroke={2.2} /></Pressable>
            <IconBtn name="next" size={52} onPress={() => musicCommand('next')} label="Titre suivant" />
          </View>
        </View>
        <ScrollView overScrollMode="never" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingTop: 14 }}>
          {q.canSearch && (
            <View style={m.ask}>
              <Icon name="search" size={18} color={c.accentSoft} />
              <TextInput value={ask} onChangeText={setAsk} onSubmitEditing={search} returnKeyType="search" placeholder="Artiste, titre ou playlist" placeholderTextColor={c.mute} style={m.input} />
              {!!ask.trim() && <Pressable hitSlop={8} onPress={() => { hTap(); search(); }}><Text style={m.link}>Lancer</Text></Pressable>}
            </View>)}
          {!!msg && <Text accessibilityLiveRegion="polite" style={[m.s, { textAlign: 'center' }]}>{msg}</Text>}
          {q.items.length > 0 && (
            <View>
              <View style={[m.row, { justifyContent: 'space-between', marginBottom: 6 }]}><Text style={m.sec}>À suivre</Text>{q.canSkip && <Text style={m.s}>touche pour lancer</Text>}</View>
              {q.items.map((x) => (
                <Pressable key={x.id} disabled={!q.canSkip} onPress={() => { hTap(); follow(playQueueItem(x.id)); }} style={m.item}>
                  <View style={m.mini}>{x.artwork ? <Image source={{ uri: x.artwork }} style={{ width: 42, height: 42 }} /> : <Icon name="music" size={17} color={c.accentSoft} />}</View>
                  <View style={{ flex: 1 }}><Text style={m.it} numberOfLines={1}>{x.title}</Text>{!!x.artist && <Text style={m.s} numberOfLines={1}>{x.artist}</Text>}</View>
                  {q.canSkip && <Icon name="play" size={16} color={c.mute} />}
                </Pressable>))}
            </View>)}
          <Pressable onPress={() => { hTap(); openMusicApp(pref); }} style={m.open}><Text style={m.openT}>Ouvrir {np.app ? name : 'l’appli de musique'}</Text></Pressable>
        </ScrollView>
      </View>
    </View>);
}

const m = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '86%', paddingHorizontal: 18, paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: c.border, backgroundColor: '#0E0C14' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  h: { color: c.text, fontFamily: font.display, fontSize: 24 },
  art: { width: 84, height: 84, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.16)' },
  t: { color: c.text, fontFamily: font.semi, fontSize: 18, lineHeight: 23 },
  s: { color: c.mute, fontFamily: font.regular, fontSize: 13, marginTop: 1 },
  bar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: c.light },
  play: { width: 66, height: 66, borderRadius: 33, backgroundColor: c.light, alignItems: 'center', justifyContent: 'center' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201,184,255,0.35)', backgroundColor: 'rgba(255,255,255,0.03)' },
  input: { flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15, padding: 0 },
  link: { color: c.accentSoft, fontFamily: font.semi, fontSize: 14 },
  sec: { color: c.text, fontFamily: font.semi, fontSize: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  mini: { width: 42, height: 42, borderRadius: 11, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(155,123,255,0.14)' },
  it: { color: c.text, fontFamily: font.medium, fontSize: 14.5 },
  open: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.04)' },
  openT: { color: c.text, fontFamily: font.semi, fontSize: 15 },
});
