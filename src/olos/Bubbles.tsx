import React from 'react';
import { View } from 'react-native';
import { Card, T, c } from '../ui';
import { ChatMsg } from '../services/olos';

/** Les bulles d'une conversation : mémorisées, donc taper une lettre dans le champ ne les redessine pas. */
export const ChatBubbles = React.memo(function ChatBubbles({ msgs }: { msgs: ChatMsg[] }) {
  return <>{msgs.map((m, i) => (
    <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
      <Card glow={m.role === 'olos'} style={{ maxWidth: '88%' }}><T color={m.role === 'user' ? c.accentSoft : c.text}>{m.text}</T></Card>
    </View>))}</>;
});
