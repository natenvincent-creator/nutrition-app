'use no memo';
import React from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget, requestWidgetUpdate, WidgetTaskHandlerProps } from 'react-native-android-widget';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WidgetSnapshot } from './snapshot';

/**
 * Cinq widgets Android : tendance de poids + IMC, calories/eau/macros, photo, séance rapide, lanceur.
 * Les clics ouvrent l'app par lien profond (holmos://...). Aucune logique React (pas de hooks) dans ce fichier.
 */
export const WIDGET_NAMES = ['HolmosPoids', 'HolmosJour', 'HolmosPhoto', 'HolmosSeance', 'HolmosLanceur'] as const;

const BG = { from: '#17102B' as const, to: '#0A0716' as const, orientation: 'TL_BR' as const };
const VIOLET = '#A78BFA', WHITE = '#F4F1FF', MUTE = '#8E87A8';
const MOOD: Record<string, string> = { ok: '#A78BFA', late: '#FB923C', angry: '#F87171' };
const open = (path: string) => ({ clickAction: 'OPEN_URI' as const, clickActionData: { uri: `holmos://${path}` } });

const ICONS: Record<string, string[]> = {
  camera: ['M3.5 8.5h3.2l1.8-2.8h7l1.8 2.8h3.2v11.5h-17z', 'M12 17.2a3.4 3.4 0 100-6.8 3.4 3.4 0 000 6.8z'],
  dumbbell: ['M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12'],
  plus: ['M12 5v14M5 12h14'],
  barcode: ['M4 5v14M7 5v14M11 5v14M14 5v14M18 5v14M20 5v14'],
  mic: ['M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3z', 'M6 11a6 6 0 0012 0M12 17v4'],
};
/** Icône LED : trait fin blanc sur halo violet. */
const icon = (name: string, size: number, color = WHITE) => {
  const d = ICONS[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">`
    + d.map((p) => `<path d="${p}" stroke="${VIOLET}" stroke-opacity="0.45" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
    + d.map((p) => `<path d="${p}" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('') + '</svg>';
};
const ring = (size: number, pct: number, color: string) => {
  const r = size / 2 - 7, C = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#2A2145" stroke-width="7" fill="none"/>`
    + `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="7" stroke-linecap="round" fill="none" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
};
const bar = (w: number, pct: number, color: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="6" viewBox="0 0 ${w} 6"><rect width="${w}" height="6" rx="3" fill="#2A2145"/><rect width="${Math.max(6, w * Math.min(1, Math.max(0, pct)))}" height="6" rx="3" fill="${color}"/></svg>`;
const curve = (w: number, h: number, v: number[], target?: number) => {
  if (v.length < 2) return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="${w / 2}" y="${h / 2}" fill="${MUTE}" font-size="13" text-anchor="middle">Pèse-toi pour voir la courbe</text></svg>`;
  const lo = Math.min(...v, target ?? 1e9) - 0.4, hi = Math.max(...v, target ?? -1e9) + 0.4, pad = 8;
  const X = (i: number) => pad + (i * (w - 2 * pad)) / (v.length - 1), Y = (x: number) => h - pad - ((x - lo) / (hi - lo)) * (h - 2 * pad);
  const pts = v.map((x, i) => `${X(i).toFixed(1)},${Y(x).toFixed(1)}`), line = 'M' + pts.join('L');
  const last = v.length - 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + (target != null ? `<line x1="${pad}" x2="${w - pad}" y1="${Y(target)}" y2="${Y(target)}" stroke="${MUTE}" stroke-width="1" stroke-dasharray="3 4"/>` : '')
    + `<path d="${line}L${X(last)},${h - pad}L${X(0)},${h - pad}Z" fill="${VIOLET}" fill-opacity="0.12"/>`
    + `<path d="${line}" stroke="${VIOLET}" stroke-opacity="0.4" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<path d="${line}" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<circle cx="${X(last)}" cy="${Y(v[last])}" r="4" fill="${WHITE}" stroke="${VIOLET}" stroke-width="2"/></svg>`;
};

const text = (t: string, size: number, color = WHITE, bold = false) => <TextWidget text={t} style={{ fontSize: size, color: color as any, fontWeight: bold ? 'bold' : 'normal' }} />;

const empty = (): WidgetSnapshot => ({ date: '', kcalEaten: 0, kcalLeft: 0, kcalTarget: 0, protein: 0, proteinTarget: 0, carbs: 0, carbsTarget: 0, fat: 0, fatTarget: 0, waterMl: 0, waterGoal: 3000, progress: 0, mood: 'ok', weights: [], weightKg: null, targetKg: 0, heightCm: 0, bmi: null, ratePerWeek: null });
async function readSnap(): Promise<WidgetSnapshot> {
  try {
    const raw = await AsyncStorage.getItem('widget_snapshot'); if (!raw) return empty();
    const s = { ...empty(), ...JSON.parse(raw) } as WidgetSnapshot;
    // Nouveau jour sans ouverture de l'app : on remet à zéro ce qui est journalier.
    if (s.date !== new Date().toISOString().slice(0, 10)) { s.kcalLeft = s.kcalTarget; s.kcalEaten = 0; s.protein = s.carbs = s.fat = 0; s.waterMl = 0; s.progress = 0; }
    return s;
  } catch { return empty(); }
}

const shell = (children: React.ReactNode, uri?: string, pad = 14) => (
  <FlexWidget style={{ height: 'match_parent', width: 'match_parent', borderRadius: 26, backgroundGradient: BG, borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.28)', padding: pad }} {...(uri ? open(uri) : { clickAction: 'OPEN_APP' })}>{children}</FlexWidget>
);

function Poids({ s, w }: { s: WidgetSnapshot; w: number }) {
  const cw = Math.max(120, w - 28);
  const delta = s.weights.length > 1 ? s.weights[s.weights.length - 1] - s.weights[0] : null;
  return shell(
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'column' }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <FlexWidget style={{ flexDirection: 'column' }}>
          {text('POIDS · TENDANCE', 10, MUTE, true)}
          {text(s.weightKg != null ? `${s.weightKg.toFixed(1)} kg` : '— kg', 24, WHITE, true)}
        </FlexWidget>
        <FlexWidget style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
          {text('IMC', 10, MUTE, true)}
          {text(s.bmi != null ? String(s.bmi.toFixed(1)) : '—', 20, VIOLET, true)}
        </FlexWidget>
      </FlexWidget>
      <SvgWidget svg={curve(cw, 64, s.weights, s.targetKg || undefined)} style={{ width: cw, height: 64 }} />
      {text(`${delta != null ? (delta > 0 ? '+' : '') + delta.toFixed(1) + ' kg sur la période' : 'Aucune pesée récente'}${s.targetKg ? ` · objectif ${s.targetKg} kg` : ''}`, 11, MUTE)}
    </FlexWidget>, 'progres');
}

function Jour({ s }: { s: WidgetSnapshot }) {
  const col = MOOD[s.mood] ?? VIOLET;
  const row = (label: string, v: number, t: number, color: string) => (
    <FlexWidget style={{ flexDirection: 'column', marginBottom: 5 }}>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>{text(label, 10, MUTE, true)}{text(`${v}/${t || '—'}`, 10, WHITE)}</FlexWidget>
      <SvgWidget svg={bar(150, t ? v / t : 0, color)} style={{ width: 150, height: 6 }} />
    </FlexWidget>);
  return shell(
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
      <OverlapWidget style={{ width: 92, height: 92 }}>
        <SvgWidget svg={ring(92, s.kcalTarget ? s.kcalEaten / s.kcalTarget : 0, col)} style={{ width: 92, height: 92 }} />
        <FlexWidget style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>{text(String(s.kcalLeft), 18, WHITE, true)}{text('kcal restantes', 8, MUTE)}</FlexWidget>
      </OverlapWidget>
      <FlexWidget style={{ flexDirection: 'column', marginLeft: 14, flex: 1 }}>
        {row('PROTÉINES g', s.protein, s.proteinTarget, '#60A5FA')}
        {row('GLUCIDES g', s.carbs, s.carbsTarget, '#FBBF24')}
        {row('LIPIDES g', s.fat, s.fatTarget, '#F472B6')}
        {row(`EAU ml`, s.waterMl, s.waterGoal, '#22D3EE')}
      </FlexWidget>
    </FlexWidget>, 'accueil');
}

const tile = (label: string, ic: string, uri: string, size = 56) => (
  <FlexWidget style={{ flex: 1, height: 'match_parent', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }} {...open(uri)}>
    <SvgWidget svg={icon(ic, size)} style={{ width: size, height: size }} />
    {text(label, 11, WHITE, true)}
  </FlexWidget>);

function Photo() { return shell(tile('Photo repas', 'camera', 'photo', 52), 'photo'); }
function Seance() { return shell(tile('Séance', 'dumbbell', 'seance', 52), 'seance'); }
function Lanceur() {
  return shell(
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
      {tile('Photo', 'camera', 'photo', 34)}{tile('Aliment', 'plus', 'ajouter', 34)}{tile('Scan', 'barcode', 'scan', 34)}{tile('Voix', 'mic', 'dictee', 34)}{tile('Séance', 'dumbbell', 'seance', 34)}
    </FlexWidget>, undefined, 8);
}

async function draw(name: string, width: number) {
  const s = await readSnap();
  switch (name) {
    case 'HolmosPoids': return <Poids s={s} w={width} />;
    case 'HolmosJour': return <Jour s={s} />;
    case 'HolmosPhoto': return <Photo />;
    case 'HolmosSeance': return <Seance />;
    default: return <Lanceur />;
  }
}

/** Gestionnaire appelé par le système quand un widget est ajouté, redimensionné ou rafraîchi. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === 'WIDGET_DELETED') return;
  props.renderWidget(await draw(props.widgetInfo.widgetName, props.widgetInfo.width));
}

/** Redessine tous les widgets posés sur l'écran d'accueil (appelé quand les données changent). */
export async function refreshWidgets(_snap?: WidgetSnapshot) {
  await Promise.all(WIDGET_NAMES.map((widgetName) => requestWidgetUpdate({ widgetName, renderWidget: async (info) => await draw(widgetName, info.width) }).catch(() => {})));
}
