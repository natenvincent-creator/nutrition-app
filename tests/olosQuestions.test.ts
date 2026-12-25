import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../src/lib/olosQuestions';
import { DEFAULT_SETTINGS } from '../src/types';

const base = { ...DEFAULT_SETTINGS, onboardedOn: '2026-12-25' };
describe('questions d\'Olos', () => {
  it('rien le jour du premier lancement, ni chez ceux qui l\'ont déjà fini', () => {
    expect(nextQuestion(base, '2026-12-25', 0)).toBeNull();
    expect(nextQuestion({ ...DEFAULT_SETTINGS }, '2026-12-26', 0)).toBeNull();
  });
  it('une seule par jour, sans séance les questions de sport attendent', () => {
    expect(nextQuestion(base, '2026-12-26', 0)?.id).toBe('sleep');
    expect(nextQuestion(base, '2026-12-26', 1)?.id).toBe('level');
    expect(nextQuestion({ ...base, askedOn: '2026-12-26' }, '2026-12-26', 1)).toBeNull();
  });
  it('une question passée ou répondue ne revient pas', () => {
    const s = { ...base, asked: { level: 'skip' as const, sessions: 'done' as const, sleep: 'done' as const } };
    expect(nextQuestion(s, '2026-12-27', 3)?.id).toBe('diet');
  });
});
