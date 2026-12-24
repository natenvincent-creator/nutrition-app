import React, { useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { c } from '../ui';

/** Petit curseur de volume (0 à 1). */
export function VolumeSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [w, setW] = useState(0);
  const wRef = useRef(0), cb = useRef(onChange); cb.current = onChange;
  const at = (x: number) => cb.current(Math.round(Math.max(0, Math.min(1, x / (wRef.current || 1))) * 20) / 20);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => at(e.nativeEvent.locationX), onPanResponderMove: (e) => at(e.nativeEvent.locationX),
  })).current;
  return (
    <View {...pan.panHandlers} onLayout={(e) => { wRef.current = e.nativeEvent.layout.width; setW(e.nativeEvent.layout.width); }} style={{ height: 34, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)' }}>
        <View style={{ width: w * value, height: 4, borderRadius: 2, backgroundColor: c.accent }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, w * value - 9), width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' }} />
    </View>
  );
}
