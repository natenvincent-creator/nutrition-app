import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
import { humanError } from '../src/lib/errors';
describe('messages d’erreur humains', () => {
  it('quota du serveur', () => { const p = humanError(Object.assign(new Error('Limite de 5 photos par jour atteinte, reviens demain.'), { status: 429 })); expect(p.kind).toBe('quota'); expect(p.body).toMatch(/minuit/); });
  it('hors-ligne', () => expect(humanError(new Error('Network request failed')).kind).toBe('offline'));
  it('connexion', () => expect(humanError(Object.assign(new Error('x'), { status: 401 })).kind).toBe('auth'));
  it('serveur', () => expect(humanError(Object.assign(new Error('Erreur IA (502).'), { status: 502 })).kind).toBe('server'));
  it('message technique masqué', () => expect(humanError(new TypeError("Cannot read properties of undefined (reading 'x')")).body).toMatch(/inattendue/));
  it('message français gardé', () => expect(humanError(new Error('Impossible de garder la photo sur le téléphone (espace insuffisant ?).')).body).toMatch(/espace/));
});
