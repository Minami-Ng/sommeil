import { expect, test } from 'vitest';
import { nommerFacteur } from './facteurs';

const LECTURE = { id: 'a', nom: 'Lecture', actif: true };
const BAIN = { id: 'b', nom: 'Bain', actif: true };

test('ajouter, corriger, retirer puis reprendre un facteur garde le lien avec ses réponses', () => {
  let f = nommerFacteur([], null, ' Lectur ', 'a');
  expect(f).toEqual([{ id: 'a', nom: 'Lectur', actif: true }]);
  f = nommerFacteur(f, 'a', 'Lecture', 'x');
  expect(f).toEqual([LECTURE]);
  f = nommerFacteur(f, 'a', '', 'x');
  expect(f).toEqual([{ ...LECTURE, actif: false }]);
  expect(nommerFacteur(f, null, 'Bain', 'b')).toEqual([{ ...LECTURE, actif: false }, BAIN]);
  expect(nommerFacteur(f, null, 'lecture', 'c')).toEqual([LECTURE]);
});

test('jamais plus de 2 facteurs actifs, et un nom vide n’ajoute rien', () => {
  expect(nommerFacteur([LECTURE, BAIN], null, 'Bruit', 'c')).toEqual([LECTURE, BAIN]);
  expect(nommerFacteur([LECTURE], null, '  ', 'c')).toEqual([LECTURE]);
});
