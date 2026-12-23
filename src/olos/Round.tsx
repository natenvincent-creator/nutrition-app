import React from 'react';
import { Pressable } from 'react-native';
import { hTap } from '../haptics';
import { Icon, IconName } from '../icons';
import { c } from '../ui';

/** Bouton rond du champ de saisie d'Olos (envoyer, dicter). */
export const Round = ({ icon, label, on, off, onPress }: { icon: IconName; label: string; on?: boolean; off?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => { hTap(); onPress(); }} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.light : 'rgba(255,255,255,0.08)', opacity: off ? 0.45 : 1 }}>
    <Icon name={icon} size={21} color={on ? c.ink : c.text} stroke={1.9} />
  </Pressable>);
