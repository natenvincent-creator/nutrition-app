const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** « 14/07 », « 14-7 » ou « 1407 » devient « 07-14 ». */
export function birthOf(t: string): string | undefined {
  const m = t.trim().match(/^(\d{1,2})[/\-. ](\d{1,2})$/) ?? t.trim().match(/^(\d{2})(\d{2})$/); if (!m) return undefined;
  const d = +m[1], mo = +m[2]; return mo >= 1 && mo <= 12 && d >= 1 && d <= DAYS[mo - 1] ? `${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : undefined;
}
export const birthText = (b?: string) => (b ? b.split('-').reverse().join('/') : '');
