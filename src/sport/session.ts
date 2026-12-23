import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Séance au premier plan (module « HolmosSession », à partir de l'APK qui l'embarque) : une seule notification, avec le
 * chrono de repos qui défile, et une vraie sonnerie à la fin même hors de l'app ou écran verrouillé.
 * Sur un APK plus ancien, `sessionNative` vaut false et l'app garde ses notifications planifiées.
 */
export type SessionAction = 'done' | 'skip' | 'plus' | 'end';
export interface SessionInfo { title: string; body: string; startMs: number; endMs: number; endTitle: string; endBody: string; canDone: boolean }
/** Carte dessinée de la notification (APK récent) : série à faire, dernière fois, avancement. */
export interface SessionCard { restLabel: string; set: string; aim: string; name: string; last: string; foot: string; eta: string; progress: number[] }
interface Native {
  update(title: string, body: string, startMs: number, endMs: number, endTitle: string, endBody: string, canDone: boolean): boolean;
  updateCard?(json: string): boolean;
  stop(): boolean;
  addListener(name: 'onAction', f: (e: { action: SessionAction }) => void): { remove(): void };
}
const N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('HolmosSession') : null;

export const sessionNative = !!N;
export const updateSession = (s: SessionInfo & Partial<SessionCard>) => { try { if (typeof N?.updateCard === 'function' && N.updateCard(JSON.stringify(s))) return; N?.update(s.title, s.body, s.startMs, s.endMs, s.endTitle, s.endBody, s.canDone); } catch {} };
export const stopSession = () => { try { N?.stop(); } catch {} };
export const onSessionAction = (f: (a: SessionAction) => void) => { try { N?.addListener('onAction', (e) => f(e.action)); } catch {} };
