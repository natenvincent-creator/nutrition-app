import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { today } from '../lib/nutrition';
import { Btn, Card, H, Input, T, s } from '../ui';

export default function Journal() {
  const { meals, removeMeal, slots, addSlot, removeSlot } = useStore();
  const [name, setName] = useState('');
  const todays = meals.filter((m) => m.date === today());
  return (
    <ScrollView style={s.screen}>
      {slots.map((slot) => (
        <Card key={slot.id}>
          <Pressable onLongPress={() => removeSlot(slot.id)}><H>{slot.name}</H></Pressable>
          {todays.filter((m) => m.meal === slot.id).map((m) => (
            <Pressable key={m.id} onLongPress={() => removeMeal(m.id)} style={s.row}>
              <View><T>{m.name}</T><T mute>{m.grams} g · P{m.protein} G{m.carbs} L{m.fat}</T></View>
              <T>{m.kcal} kcal</T>
            </Pressable>
          ))}
        </Card>
      ))}
      <Card>
        <H>Nouveau repas</H>
        <Input placeholder="Ex. Pré-training, Post-training" value={name} onChangeText={setName} />
        <Btn title="Créer le créneau" onPress={() => { if (name.trim()) { addSlot(name.trim()); setName(''); } }} />
        <T mute>Appui long sur un titre de repas ou une ligne pour supprimer.</T>
      </Card>
    </ScrollView>
  );
}
