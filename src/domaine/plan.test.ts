import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { cibleEnVigueur, cibleInitiale, evaluerPlan, type Decision } from './plan';
import { ajouterJours, ecartHoraire, enHeure, enMinutes } from './temps';
import type { Cible, Nuit, NuitDormie, Objectif } from './types';

// Horaires fictifs. Avec 15 min d'endormissement et 7 h 30 visées, il faut 7 h 45 au lit.
const AUJOURDHUI = '2026-06-10';
const OBJECTIF: Objectif = { dureeVisee: 450, leverSouhaite: '07:30' };
const CIBLE: Cible = { depuis: '2026-06-04', coucher: '01:00', lever: '08:45' };

const sept = (heure: string, modifs: Partial<NuitDormie> = {}) =>
  semaine(AUJOURDHUI, Array(7).fill(heure), { reveilFinal: '08:45', sortieDuLit: '08:45', ...modifs });

const evaluer = (nuits: Nuit[], cible: Partial<Cible> = {}, objectif: Partial<Objectif> = {}): Decision =>
  evaluerPlan(nuits, { ...CIBLE, ...cible }, { ...OBJECTIF, ...objectif }, AUJOURDHUI);

describe('règle 1 : endormissement long', () => {
  test('plus de 30 min en moyenne : le coucher n’avance pas, même si la cible est tenue', () => {
    const d = evaluer(sept('01:00', { minutesEndormissement: 31 }));
    expect(d).toMatchObject({
      raison: 'endormissement-long',
      coucher: '01:00',
      attendreSomnolence: true,
      leverPropose: null,
    });
  });

  test('30 min pile : la règle 1 ne s’applique pas', () => {
    expect(evaluer(sept('01:00', { minutesEndormissement: 30 })).raison).not.toBe('endormissement-long');
  });

  test('deux causes en même temps (occupé ET du mal à m’endormir) : la règle 1 passe avant', () => {
    const nuits = sept('02:30', { minutesEndormissement: 45, causes: ['occupe', 'au-lit-sans-dormir'] });
    expect(evaluer(nuits).raison).toBe('endormissement-long');
  });

  test('elle s’applique sans attendre la fin du palier', () => {
    const d = evaluer(sept('01:00', { minutesEndormissement: 50 }), { depuis: '2026-06-09' });
    expect(d.raison).toBe('endormissement-long');
  });
});

describe('règle 2 : avancer de 15 minutes', () => {
  test('cible tenue 7 nuits : 01:00 devient 00:45', () => {
    const d = evaluer(sept('01:00'));
    expect(d).toMatchObject({ raison: 'coucher-avance', coucher: '00:45', attendreSomnolence: false });
    expect(d.bilan).toEqual({
      nuitsDormies: 7,
      nuitsProches: 7,
      coucherMoyen: '01:00',
      endormissementMoyen: 15,
      reveilsMoyens: 0,
    });
  });

  test('le passage de minuit : 00:05 devient 23:50', () => {
    expect(evaluer(sept('00:05'), { coucher: '00:05', lever: '07:45' }).coucher).toBe('23:50');
  });

  test('4 nuits proches sur 7 suffisent, 30 min d’écart compris', () => {
    const nuits = semaine(AUJOURDHUI, ['00:30', '00:30', '01:30', '01:00', '00:25', '00:25', '00:20']);
    const d = evaluer(nuits);
    expect(d.bilan.nuitsProches).toBe(4);
    expect(d.raison).toBe('coucher-avance');
  });

  test('la cible ne recule jamais : coucher moyen à 01:20, on reste à 01:00 et pas 01:05', () => {
    expect(evaluer(sept('01:20'))).toMatchObject({ raison: 'coucher-moyen-trop-tard', coucher: '01:00' });
  });

  test('c’est l’heure d’essai qui compte, pas la mise au lit', () => {
    const d = evaluer(sept('01:00', { miseAuLit: '01:00', essaiDormir: '02:30' }));
    expect(d).toMatchObject({ raison: 'cible-pas-tenue', coucher: '01:00' });
  });
});

describe('règle 3 et cas sans conclusion', () => {
  test('3 nuits proches sur 7 : même cible', () => {
    const nuits = semaine(AUJOURDHUI, ['01:00', '01:00', '01:00', '02:00', '02:30', '03:00', '04:00']);
    expect(evaluer(nuits)).toMatchObject({ raison: 'cible-pas-tenue', coucher: '01:00' });
  });

  test('nuits manquantes : 4 nuits suffisent, 3 non', () => {
    expect(evaluer(sept('01:00').slice(0, 4)).raison).toBe('coucher-avance');
    expect(evaluer(sept('01:00').slice(0, 3)).raison).toBe('pas-assez-de-nuits');
    expect(evaluer([])).toMatchObject({ raison: 'pas-assez-de-nuits', coucher: '01:00' });
  });

  test('nuits blanches : sans heure de coucher, elles ne comptent pas parmi les 4', () => {
    const blanches = ['2026-06-07', '2026-06-08', '2026-06-09', '2026-06-10'].map((dateReveil) =>
      nuitBlanche({ dateReveil }),
    );
    expect(evaluer([...sept('01:00').slice(0, 3), ...blanches]).raison).toBe('pas-assez-de-nuits');
    expect(evaluer([...sept('01:00').slice(0, 6), blanches[3]!])).toMatchObject({
      raison: 'coucher-avance',
      bilan: { nuitsDormies: 6, endormissementMoyen: 15 },
    });
  });

  test('palier : pas de changement avant la septième nuit', () => {
    expect(evaluer(sept('01:00'), { depuis: '2026-06-05' }).raison).toBe('palier-en-cours');
    expect(evaluer(sept('01:00'), { depuis: '2026-06-04' }).raison).toBe('coucher-avance');
  });
});

describe('limite du coucher', () => {
  test('objectif atteint : 23:45 pour un lever à 07:30, on n’avance plus', () => {
    const d = evaluer(sept('23:45'), { coucher: '23:45', lever: '07:30' });
    expect(d).toMatchObject({ raison: 'limite-atteinte', coucher: '23:45', leverPropose: null });
  });

  test('le coucher ne prend pas trop d’avance sur le lever', () => {
    // Lever à 09:30 : se coucher à 01:45 suffit. À 01:00, c'est au lever d'avancer.
    const d = evaluer(sept('01:00'), { lever: '09:30' });
    expect(d).toMatchObject({ raison: 'limite-atteinte', coucher: '01:00', leverPropose: '09:15' });
  });
});

describe('lever proposé', () => {
  test('proposé si 7 h 30 tiennent encore, au quart d’heure près', () => {
    // 01:00 + 7 h 45 = 08:45 : un lever à 09:00 passe à 08:45, un lever à 08:55 n'avance pas.
    expect(evaluer(sept('01:00'), { lever: '09:00' }).leverPropose).toBe('08:45');
    expect(evaluer(sept('01:00'), { lever: '08:55' }).leverPropose).toBeNull();
  });

  test('les réveils nocturnes comptent dans le temps nécessaire', () => {
    const nuits = sept('01:00', { nombreReveils: 1, minutesReveils: 10 });
    expect(evaluer(nuits, { lever: '09:00' }).leverPropose).toBeNull();
  });

  test('jamais plus tôt que le lever souhaité', () => {
    const nuits = sept('23:00');
    expect(evaluer(nuits, { coucher: '23:00', lever: '07:40' }).leverPropose).toBe('07:30');
    expect(evaluer(nuits, { coucher: '23:00', lever: '07:30' }).leverPropose).toBeNull();
  });
});

describe('garanties, vérifiées sur des milliers de combinaisons', () => {
  test('la cible ne recule pas, n’avance pas en cas d’endormissement long, et le sommeil n’est pas réduit', () => {
    let cas = 0;
    for (let reel = -120; reel <= 300; reel += 30)
      for (let cible = -60; cible <= 240; cible += 25)
        for (let lever = 420; lever <= 690; lever += 45)
          for (const [endormissement, dureeVisee] of [[0, 420], [0, 510], [15, 450], [30, 450], [30, 510], [31, 450], [60, 420]] as const) {
            cas++;
            const nuits = sept(enHeure(reel), {
              minutesEndormissement: endormissement,
              reveilFinal: '12:00',
              sortieDuLit: '12:00',
            });
            const d = evaluer(nuits, { coucher: enHeure(cible), lever: enHeure(lever) }, { dureeVisee });
            const avance = -ecartHoraire(enMinutes(d.coucher), enHeure(cible));
            expect(avance).toBeGreaterThanOrEqual(0);
            if (endormissement > 30) {
              expect(d.coucher).toBe(enHeure(cible));
              expect(d.leverPropose).toBeNull();
            }
            if (d.leverPropose !== null) {
              const sommeilPossible = enMinutes(d.leverPropose) - reel - endormissement;
              expect(sommeilPossible).toBeGreaterThanOrEqual(dureeVisee);
            }
          }
    expect(cas).toBeGreaterThan(5000);
  });

  /** Déroule le plan semaine après semaine, en acceptant chaque lever proposé. */
  function derouler(retardHabituel: number): { cible: Cible; semaines: number } {
    let cible: Cible = { depuis: '2026-01-05', coucher: '02:00', lever: '10:00' };
    for (let semaines = 0; semaines < 60; semaines++) {
      const fin = ajouterJours(cible.depuis, 6);
      const heure = enHeure(enMinutes(cible.coucher) + retardHabituel);
      const nuits = semaine(fin, Array(7).fill(heure), { reveilFinal: cible.lever, sortieDuLit: cible.lever });
      const d = evaluerPlan(nuits, cible, OBJECTIF, fin);
      const suivante = { depuis: ajouterJours(fin, 1), coucher: d.coucher, lever: d.leverPropose ?? cible.lever };
      if (suivante.coucher === cible.coucher && suivante.lever === cible.lever) return { cible, semaines };
      cible = suivante;
    }
    throw new Error('Le plan ne se stabilise pas');
  }

  test('en suivant le plan, on arrive à l’objectif sans rester bloqué', () => {
    const { cible, semaines } = derouler(0);
    expect(cible).toMatchObject({ coucher: '23:45', lever: '07:30' });
    expect(semaines).toBeLessThanOrEqual(12);
  });

  test('avec 10 min de retard chaque soir, le lever s’arrête avant de rogner les 7 h 30', () => {
    // Coucher réel à 23:55 : il faut se lever à 07:40 au plus tôt.
    expect(derouler(10).cible).toMatchObject({ coucher: '23:45', lever: '07:45' });
  });
});

describe('départ et historique du plan', () => {
  test('le plan part des horaires réels', () => {
    const nuits = semaine(AUJOURDHUI, ['01:30', '02:00', '02:30', '02:00'], { reveilFinal: '09:50', sortieDuLit: '10:00' });
    expect(cibleInitiale(nuits, OBJECTIF, AUJOURDHUI)).toEqual({
      depuis: '2026-06-11',
      coucher: '02:00',
      lever: '10:00',
    });
  });

  test('lever réel déjà plus tôt que souhaité : on vise directement le lever souhaité', () => {
    const nuits = sept('00:00', { reveilFinal: '06:30', sortieDuLit: '06:30' });
    expect(cibleInitiale(nuits, OBJECTIF, AUJOURDHUI)!.lever).toBe('07:30');
  });

  test('pas de départ avant 4 nuits', () => {
    expect(cibleInitiale([nuit()], OBJECTIF, AUJOURDHUI)).toBeNull();
  });

  test('chaque nuit est comparée à la cible valable ce jour-là', () => {
    const a = { ...CIBLE, depuis: '2026-06-01' };
    const b = { ...CIBLE, depuis: '2026-06-08', coucher: '00:45' };
    expect(cibleEnVigueur([b, a], '2026-05-31')).toBeNull();
    expect(cibleEnVigueur([b, a], '2026-06-07')).toBe(a);
    expect(cibleEnVigueur([b, a], '2026-06-08')).toBe(b);
  });
});
