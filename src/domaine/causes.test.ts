import { expect, test } from 'vitest';
import { famillesDeCauses, repartitionCauses } from './causes';
import { nuit, nuitBlanche } from './fabrique';

test('chaque cause rejoint la bonne famille', () => {
  expect(famillesDeCauses(['occupe'])).toEqual({ comportement: true, endormissement: false });
  expect(famillesDeCauses(['pas-sommeil'])).toEqual({ comportement: false, endormissement: true });
  expect(famillesDeCauses(['au-lit-sans-dormir'])).toEqual({ comportement: false, endormissement: true });
  expect(famillesDeCauses(['rien'])).toEqual({ comportement: false, endormissement: false });
  expect(famillesDeCauses(['autre'])).toEqual({ comportement: false, endormissement: false });
});

test('deux causes la même nuit : comptées dans les deux familles', () => {
  const r = repartitionCauses([
    nuit({ causes: ['occupe', 'au-lit-sans-dormir'] }),
    nuit({ causes: ['occupe'] }),
    nuitBlanche({ causes: ['pas-sommeil', 'au-lit-sans-dormir'] }),
    nuit({ causes: ['rien'] }),
    nuit({ causes: [] }), // pas répondu : hors du total
  ]);
  expect(r).toEqual({
    nombreNuits: 4,
    parCause: { rien: 1, occupe: 2, 'pas-sommeil': 1, 'au-lit-sans-dormir': 2, autre: 0 },
    comportement: 2,
    endormissement: 2,
    lesDeux: 1,
  });
});
