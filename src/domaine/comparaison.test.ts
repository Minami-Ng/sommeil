import { describe, expect, test } from 'vitest';
import { comparerFacteurs } from './comparaison';
import { inventerExemple } from './exemple';
import { nuit, nuitBlanche } from './fabrique';
import { FACTEURS_VIDES, type Facteurs, type Nuit, type NuitDormie } from './types';

/** Une nuit par valeur d'endormissement, toutes avec les mêmes facteurs. 23:00 -> 07:00 = 480 min. */
const groupe = (facteurs: Partial<Facteurs>, endormissements: number[]): Nuit[] =>
  endormissements.map((minutesEndormissement) =>
    nuit({ minutesEndormissement, facteurs: { ...FACTEURS_VIDES, ...facteurs } }),
  );
/** 10 valeurs : la moyenne vaut `centre`, l'écart-type 10,5. */
const autour = (centre: number) => Array.from({ length: 10 }, (_, i) => centre + (i % 2 ? 10 : -10));
const lire = (nuits: Nuit[], id: string) => comparerFacteurs(nuits, []).find((c) => c.id === id)!;

describe('10 nuits avec ET 10 nuits sans', () => {
  test('9 d’un côté, même avec beaucoup de l’autre : aucun chiffre, seulement le compte', () => {
    const vingt = [...autour(20), ...autour(20)];
    for (const [avec, sans] of [[9, 20], [20, 9]] as const) {
      const nuits = [...groupe({ alcool: true }, vingt.slice(0, avec)), ...groupe({ alcool: false }, vingt.slice(0, sans))];
      expect(lire(nuits, 'alcool')).toEqual({ id: 'alcool', nuitsAvec: avec, nuitsSans: sans, mesures: null });
    }
  });

  test('10 et 10 : les deux moyennes', () => {
    const nuits = [...groupe({ alcool: true }, autour(40)), ...groupe({ alcool: false }, autour(20))];
    expect(lire(nuits, 'alcool')).toEqual({
      id: 'alcool',
      nuitsAvec: 10,
      nuitsSans: 10,
      mesures: { sommeil: { avec: 440, sans: 460, net: true }, endormissement: { avec: 40, sans: 20, net: true } },
    });
  });

  test('« pas répondu » et les nuits blanches ne comptent dans aucun groupe', () => {
    const facteurs = { ...FACTEURS_VIDES, alcool: true };
    const nuits = [...groupe({ alcool: true }, [20]), ...groupe({}, autour(20)), nuitBlanche({ facteurs })];
    expect(lire(nuits, 'alcool')).toMatchObject({ nuitsAvec: 1, nuitsSans: 0 });
  });

  test('une nuit « pas comme d’habitude » ne compte dans aucun groupe', () => {
    const nuits = [...groupe({ alcool: true, inhabituel: true }, [90]), ...groupe({ alcool: true, inhabituel: false }, [20])];
    expect(lire(nuits, 'alcool')).toMatchObject({ nuitsAvec: 1, nuitsSans: 0 });
  });
});

test('un petit écart n’est pas présenté comme net', () => {
  // Erreur type : √(10,54² / 10 + 10,54² / 10) = 4,71. Il en faut 3, donc plus de 14,1 minutes d'écart.
  const ecartDe = (minutes: number) =>
    lire([...groupe({ sport: '18:00' }, autour(20 + minutes)), ...groupe({ sport: 'aucun' }, autour(20))], 'sport').mesures!
      .endormissement.net;
  expect([0, 14, 15, -14, -15].map(ecartDe)).toEqual([false, false, true, false, true]);
});

test('facteur rare : 10 nuits très semblables ne suffisent pas à conclure', () => {
  // Les 70 nuits sans vont de 0 à 40 minutes : 10 minutes d'écart n'ont rien d'étonnant.
  const avec = groupe({ alcool: true }, Array.from({ length: 10 }, (_, i) => (i % 2 ? 28 : 32)));
  const sans = groupe({ alcool: false }, Array.from({ length: 70 }, (_, i) => (i % 2 ? 0 : 40)));
  expect(lire([...avec, ...sans], 'alcool').mesures!.endormissement).toEqual({ avec: 30, sans: 20, net: false });
});

test('la soirée : chaque facteur lit la bonne réponse', () => {
  const soiree = (modifs: Partial<NuitDormie>) => nuit({ miseAuLit: '22:30', ...modifs });
  const nuits = [
    soiree({ avantLit: ['videos'], auLit: ['lecture'], etats: ['pensees'] }),
    soiree({ avantLit: ['proches'], auLit: ['reseaux'], etats: ['sommeil'] }),
    nuit({ avantLit: ['jeux'] }), // Lumière éteinte aussitôt : pas d'écran au lit. État : pas répondu.
    soiree({}),
  ];
  const compte = (id: string) => [lire(nuits, id).nuitsAvec, lire(nuits, id).nuitsSans];
  expect(compte('ecran-avant-lit')).toEqual([2, 1]);
  expect(compte('ecran-au-lit')).toEqual([1, 2]);
  expect(compte('pensees')).toEqual([1, 1]);
});

test('la journée : chaque facteur lit la bonne réponse', () => {
  const oui = { dernierCafe: '15:00', alcool: true, sport: '18:00', siesteMinutes: 20, personnalises: { p: true, q: true } };
  const non = { dernierCafe: 'aucun', alcool: false, sport: 'aucun', siesteMinutes: 0, personnalises: { p: false } };
  const facteurs = [
    { id: 'p', nom: 'Lecture', actif: true },
    { id: 'q', nom: 'Retiré', actif: false },
  ];
  const nuits = [...groupe(oui, [10, 10]), ...groupe(non, [10])];
  const journee = comparerFacteurs(nuits, facteurs).slice(3);
  expect(journee.map((c) => [c.id, c.nuitsAvec, c.nuitsSans])).toEqual(
    ['cafe', 'alcool', 'sport', 'sieste', 'p'].map((id) => [id, 2, 1]),
  );
});

test('l’exemple inventé montre les trois cas : écart net, pas net, pas assez de nuits', () => {
  const { nuits, reglages } = inventerExemple('2026-06-10');
  const mesures = comparerFacteurs(nuits, reglages.facteursPersonnalises).map((c) => c.mesures);
  expect(mesures.some((m) => m?.endormissement.net)).toBe(true);
  expect(mesures.some((m) => m && !m.sommeil.net && !m.endormissement.net)).toBe(true);
  expect(mesures).toContain(null);
});
