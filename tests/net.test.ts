import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchT, isOfflineError, isOnline, OfflineError, probe } from '../src/services/net';

afterEach(() => vi.unstubAllGlobals());
describe('réseau', () => {
  it('reconnaît les erreurs réseau', () => {
    expect(isOfflineError(new OfflineError())).toBe(true);
    expect(isOfflineError(new TypeError('Network request failed'))).toBe(true);
    expect(isOfflineError(new Error('Quota atteint'))).toBe(false);
  });
  it('fetchT convertit un échec en OfflineError', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('Network request failed'); });
    await expect(fetchT('https://x.test')).rejects.toBeInstanceOf(OfflineError);
  });
  it('le sondage bascule hors-ligne puis en ligne', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('Network request failed'); });
    expect(await probe()).toBe(false); expect(isOnline()).toBe(false);
    vi.stubGlobal('fetch', async () => ({ ok: true }));
    expect(await probe()).toBe(true);
  });
});
