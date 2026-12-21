import AsyncStorage from '@react-native-async-storage/async-storage';
import { Food } from '../types';
export interface SavedLine { food: Food; grams: number; unit?: { label: string; plural: string; grams: number } }
export interface MonPlat { id: string; name: string; lines: SavedLine[] }
const KEY = 'holmos.mesplats.v1';
export async function loadPlats(): Promise<MonPlat[]> { try { return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]'); } catch { return []; } }
export async function savePlat(name: string, lines: SavedLine[]): Promise<MonPlat[]> {
  const all = await loadPlats();
  const next = [{ id: `p${Date.now()}`, name: name.trim() || 'Mon plat', lines }, ...all.filter((p) => p.name.toLowerCase() !== name.trim().toLowerCase())].slice(0, 30);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)); return next;
}
export async function deletePlat(id: string): Promise<MonPlat[]> { const next = (await loadPlats()).filter((p) => p.id !== id); await AsyncStorage.setItem(KEY, JSON.stringify(next)); return next; }
