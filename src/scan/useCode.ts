import { useCallback, useRef } from 'react';

/** Un code n'est retenu qu'après deux lectures identiques de suite : évite d'ouvrir une fiche sur une lecture ratée. */
export function useCode(on: (code: string) => void) {
  const seen = useRef({ code: '', at: 0 }), cb = useRef(on); cb.current = on;
  return useCallback((code: string) => {
    const now = Date.now(), again = seen.current.code === code && now - seen.current.at < 1500;
    seen.current = { code, at: now };
    if (again) cb.current(code);
  }, []);
}
