import { expect, it } from 'vitest';
import { nightAdvice, reminderIn } from '../src/lib/night';

it('le conseil suit la nuit et la séance du jour', () => {
  expect(nightAdvice(5, 8, true)).toContain('baisse les charges'); expect(nightAdvice(5, 8, false)).toContain('repos');
  expect(nightAdvice(7, 8, false)).toContain('1 h 00'); expect(nightAdvice(7.8, 8, true)).toContain('garde les charges');
});
it('le rappel tombe 30 min avant le coucher, même après minuit, jamais le lendemain', () => {
  const at = (h: number, m = 0) => new Date(2026, 11, 23, h, m, 0);
  expect(reminderIn(1390, at(13))).toBe((22 * 60 + 40 - 13 * 60) * 60);
  expect(reminderIn(15, at(22))).toBe(105 * 60); // coucher 0 h 15, rappel 23 h 45
  expect(reminderIn(1390, at(23))).toBeNull();
});
