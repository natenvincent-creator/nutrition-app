import { describe, expect, it } from 'vitest';
import { hasContent, syncPlan } from '../src/lib/syncPlan';

const full = { meals: [{}] }, fresh = { profile: {}, weighIns: [{}] };
describe('données après une connexion', () => {
  it('ne demande rien quand un seul côté contient des données', () => {
    expect(syncPlan(null, 'a', full, {})).toBe('push');
    expect(syncPlan(null, 'a', full, null)).toBe('push');
    expect(syncPlan(null, 'a', fresh, full)).toBe('pull');
    expect(syncPlan(null, 'a', full, fresh)).toBe('push');
  });
  it('ne remplace jamais des données sans demander', () => {
    expect(syncPlan(null, 'a', full, full)).toBe('ask');
    expect(syncPlan('b', 'a', full, full)).toBe('ask');
    expect(syncPlan('?', 'a', full, full)).toBe('ask');
  });
  it('reprend la synchro habituelle sur le même compte', () => { expect(syncPlan('a', 'a', full, full)).toBe('sync'); });
  it('ignore ce que l\'inscription remplit seule', () => { expect(hasContent(fresh)).toBe(false); expect(hasContent({ weighIns: [{}, {}] })).toBe(true); });
});
