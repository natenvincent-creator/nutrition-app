import React, { useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import { c, font } from '../ui';

/** Champ de compte : libellé toujours visible au-dessus, simple trait dessous. `secret` ajoute « Afficher », qui remplace la double saisie du mot de passe. */
export function Field({ label, secret, ...p }: TextInputProps & { label: string; secret?: boolean }) {
  const [on, setOn] = useState(false), [show, setShow] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ color: on ? c.accentSoft : c.mute, fontFamily: font.medium, fontSize: 13 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderColor: on ? c.accentSoft : '#4A4657' }}>
        <TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} selectionColor={c.accentSoft} {...p} secureTextEntry={!!secret && !show}
          onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }}
          style={[{ flex: 1, height: 46, padding: 0, color: c.text, fontFamily: font.regular, fontSize: 17 }, { outlineStyle: 'none' } as any]} />
        {secret && <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onPress={() => setShow(!show)} style={{ height: 46, justifyContent: 'center', paddingLeft: 14 }}>
          <Text style={{ color: c.accentSoft, fontFamily: font.semi, fontSize: 14 }}>{show ? 'Masquer' : 'Afficher'}</Text></Pressable>}
      </View>
    </View>);
}
