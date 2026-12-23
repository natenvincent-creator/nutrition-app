import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Séance au premier plan (module « HolmosSession », à partir de l'APK qui l'embarque) : une seule notification, avec le
 * chrono de repos qui défile, et une vraie sonnerie à la fin même hors de l'app ou écran verrouillé.
 * Sur un APK plus ancien, `sessionNative` vaut false et l'app garde ses notifications planifiées.
 */
export type SessionAction = 'done' | 'skip' | 'plus' | 'end';
export interface SessionInfo { title: string; body: string; startMs: number; endMs: number; endTitle: string; endBody: string; canDone: boolean }
interface Native {
  update(title: string, body: string, startMs: number, endMs: number, endTitle: string, endBody: string, canDone: boolean): boolean;
  stop(): boolean;
  addListener(name: 'onAction', f: (e: { action: SessionAction }) => void): { remove(): void };
}
const N = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('HolmosSession') : null;

export const sessionNative = !!N;
export const updateSession = (s: SessionInfo) => { try { N?.update(s.title, s.body, s.startMs, s.endMs, s.endTitle, s.endBody, s.canDone); } catch {} };
export const stopSession = () => { try { N?.stop(); } catch {} };
export const onSessionAction = (f: (a: SessionAction) => void) => { try { N?.addListener('onAction', (e) => f(e.action)); } catch {} };
