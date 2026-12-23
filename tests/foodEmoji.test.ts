import { expect, it } from 'vitest';
import { foodEmoji } from '../src/lib/foodEmoji';

it('légumes, semoule et céréales n\'ont plus le dessin des spaghettis', () => {
  expect(['Légumes pour couscous, cuits', 'Semoule cuite', 'Quinoa cuit', 'Couscous royal', 'Spaghetti bolognaise', 'Soupe de légumes', 'Semoule au lait'].map(foodEmoji)).toEqual(['🥕', '🌾', '🌾', '🍲', '🍝', '🍲', '🥣']);
  expect(foodEmoji('Légumes secs, lentilles')).not.toBe('🥕'); expect(foodEmoji('Farine de sarrasin')).toBe('🌾'); expect(foodEmoji('Galette de sarrasin')).toBe('🥞');
});
