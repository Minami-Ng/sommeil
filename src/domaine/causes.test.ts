import { expect, test } from 'vitest';
import { basculerRaison, famillesDeCauses, repartitionCauses, repartitionLever, retardeParUnEcran } from './causes';
import { nuit, nuitBlanche } from './fabrique';
import { ACTIVITES, CAUSES } from './types';

test('chaque cause rejoint la bonne famille', () => {
  for (const activite of ACTIVITES) {
    expect(famillesDeCauses([activite])).toEqual({ comportement: true, endormissement: false });
  }
  expect(famillesDeCauses(['pas-sommeil'])).toEqual({ comportement: false, endormissement: true });
  expect(famillesDeCauses(['au-lit-sans-dormir'])).toEqual({ comportement: false, endormissement: true });
  expect(famillesDeCauses(['rien'])).toEqual({ comportement: false, endormissement: false });
  expect(famillesDeCauses(['autre'])).toEqual({ comportement: false, endormissement: false });
});

test('écrans : ni un livre, ni une soirée, mais oui pour les anciennes nuits sans précision', () => {
  expect(CAUSES.filter((c) => retardeParUnEcran([c]))).toEqual(['videos', 'reseaux', 'jeux', 'messages', 'occupe']);
  expect(retardeParUnEcran(['lecture', 'videos'])).toBe(true);
  expect(retardeParUnEcran([])).toBe(false);
});

test('plusieurs choix possibles, un second appui retire, « rien » exclut les autres', () => {
  expect(basculerRaison(['videos'], 'au-lit-sans-dormir')).toEqual(['videos', 'au-lit-sans-dormir']);
  expect(basculerRaison(['videos', 'autre'], 'videos')).toEqual(['autre']);
  expect(basculerRaison(['videos', 'autre'], 'rien')).toEqual(['rien']);
  expect(basculerRaison(['rien'], 'pas-sommeil')).toEqual(['pas-sommeil']);
  expect(basculerRaison(['rien'], 'rien')).toEqual([]);
});

test('deux causes la même nuit : comptées dans les deux familles', () => {
  const r = repartitionCauses([
    nuit({ causes: ['videos', 'reseaux', 'au-lit-sans-dormir'] }),
    nuit({ causes: ['occupe'] }),
    nuitBlanche({ causes: ['pas-sommeil', 'au-lit-sans-dormir'] }),
    nuit({ causes: ['rien'] }),
    nuit({ causes: [] }), // pas répondu : hors du total
  ]);
  expect(r).toMatchObject({
    nombreNuits: 4,
    parRaison: { rien: 1, videos: 1, reseaux: 1, jeux: 0, occupe: 1, 'pas-sommeil': 1, 'au-lit-sans-dormir': 2, autre: 0 },
    comportement: 2,
    endormissement: 2,
    lesDeux: 1,
  });
});

test('raisons du lever : sans les nuits blanches ni les matins sans réponse', () => {
  const r = repartitionLever([
    nuit({ raisonsLever: ['reseaux', 'bien-au-lit'] }),
    nuit({ raisonsLever: ['reseaux'] }),
    nuit({ raisonsLever: ['rien'] }),
    nuit(),
    nuitBlanche({ causes: ['reseaux'] }),
  ]);
  expect(r.nombreNuits).toBe(3);
  expect(r.parRaison).toMatchObject({ rien: 1, reseaux: 2, 'bien-au-lit': 1, videos: 0 });
});
