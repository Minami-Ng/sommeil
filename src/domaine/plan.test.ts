import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { cibleEnVigueur, cibleInitiale, evaluerPlan, type Decision } from './plan';
import { ajouterJours, ecartHoraire, enHeure, enMinutes } from './temps';
import type { Cible, Nuit, NuitDormie } from './types';

// Horaires fictifs.
const AUJOURDHUI = '2026-06-10';
const BUT = '23:30';
const CIBLE: Cible = { depuis: '2026-06-04', coucher: '01:00', lever: '08:45' };

const sept = (heure: string, modifs: Partial<NuitDormie> = {}) =>
  semaine(AUJOURDHUI, Array(7).fill(heure), { reveilFinal: '08:45', sortieDuLit: '08:45', ...modifs });

const evaluer = (nuits: Nuit[], cible: Partial<Cible> = {}, but = BUT): Decision =>
  evaluerPlan(nuits, { ...CIBLE, ...cible }, but, AUJOURDHUI);

describe('règle 1 : endormissement long', () => {
  test('plus de 30 min en moyenne : le coucher n’avance pas, même si la cible est tenue', () => {
    const d = evaluer(sept('01:00', { minutesEndormissement: 31 }));
    expect(d).toMatchObject({
      raison: 'endormissement-long',
      coucher: '01:00',
      attendreSomnolence: true,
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

  test('et même une fois l’heure choisie atteinte : le conseil d’attendre le sommeil reste utile', () => {
    const d = evaluer(sept('23:30', { minutesEndormissement: 50 }), { coucher: '23:30' });
    expect(d).toMatchObject({ raison: 'endormissement-long', attendreSomnolence: true, coucher: '23:30' });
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
    });
  });

  test('le passage de minuit : 00:05 devient 23:50', () => {
    expect(evaluer(sept('00:05'), { coucher: '00:05', lever: '07:45' }).coucher).toBe('23:50');
  });

  test('le lever habituel est revu en même temps', () => {
    const nuits = sept('01:00', { reveilFinal: '09:10', sortieDuLit: '09:12' });
    expect(evaluer(nuits).lever).toBe('09:10');
    expect(evaluer(nuits, { depuis: '2026-06-09' }).lever).toBe(CIBLE.lever);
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

describe('l’heure choisie', () => {
  test('on s’arrête dessus, même si elle n’est pas à un quart d’heure rond', () => {
    expect(evaluer(sept('23:40'), { coucher: '23:40' }, '23:32')).toMatchObject({ raison: 'coucher-avance', coucher: '23:32' });
  });

  test('une fois atteinte, on n’avance plus', () => {
    expect(evaluer(sept('23:30'), { coucher: '23:30' })).toMatchObject({ raison: 'but-atteint', coucher: '23:30' });
    expect(evaluer([], { coucher: '23:30' }).raison).toBe('but-atteint');
  });
});

describe('garanties, vérifiées sur des milliers de combinaisons', () => {
  test('la cible ne recule pas, ne dépasse pas l’heure choisie, et n’avance pas en cas d’endormissement long', () => {
    let cas = 0;
    for (let reel = -120; reel <= 300; reel += 30)
      for (let cible = -60; cible <= 240; cible += 25)
        for (let but = -150; but <= 200; but += 35)
          for (const endormissement of [0, 15, 30, 31, 60]) {
            cas++;
            const nuits = sept(enHeure(reel), { minutesEndormissement: endormissement, reveilFinal: '12:00', sortieDuLit: '12:00' });
            const d = evaluer(nuits, { coucher: enHeure(cible) }, enHeure(but));
            const avance = -ecartHoraire(enMinutes(d.coucher), enHeure(cible));
            expect(avance).toBeGreaterThanOrEqual(0);
            expect(avance).toBeLessThanOrEqual(Math.max(0, cible - but));
            if (endormissement > 30) expect(d.coucher).toBe(enHeure(cible));
          }
    expect(cas).toBeGreaterThan(5000);
  });

  /** Déroule le plan semaine après semaine. */
  function derouler(retardHabituel: number): { coucher: string; semaines: number } {
    let cible: Cible = { depuis: '2026-01-05', coucher: '02:00', lever: '10:00' };
    for (let semaines = 0; semaines < 60; semaines++) {
      const fin = ajouterJours(cible.depuis, 6);
      const nuits = semaine(fin, Array(7).fill(enHeure(enMinutes(cible.coucher) + retardHabituel)), { reveilFinal: '10:00', sortieDuLit: '10:00' });
      const d = evaluerPlan(nuits, cible, BUT, fin);
      if (d.coucher === cible.coucher) return { coucher: cible.coucher, semaines };
      cible = { depuis: ajouterJours(fin, 1), coucher: d.coucher, lever: d.lever };
    }
    throw new Error('Le plan ne se stabilise pas');
  }

  test('en suivant le plan, on arrive à l’heure choisie, 15 min par semaine', () => {
    expect(derouler(0)).toEqual({ coucher: '23:30', semaines: 10 });
  });

  test('avec 10 min de retard chaque soir, on y arrive aussi, plus lentement', () => {
    const { coucher, semaines } = derouler(10);
    expect(coucher).toBe('23:30');
    expect(semaines).toBeGreaterThan(20);
  });
});

describe('départ et historique du plan', () => {
  test('le plan part des horaires réels', () => {
    const nuits = semaine(AUJOURDHUI, ['01:30', '02:00', '02:30', '02:00'], { reveilFinal: '09:50', sortieDuLit: '10:00' });
    expect(cibleInitiale(nuits, BUT, AUJOURDHUI)).toEqual({
      depuis: '2026-06-11',
      coucher: '02:00',
      lever: '10:00',
    });
  });

  test('coucher réel déjà plus tôt que l’heure choisie : c’est l’heure choisie qui compte', () => {
    expect(cibleInitiale(sept('22:45'), BUT, AUJOURDHUI)!.coucher).toBe('23:30');
  });

  test('pas de départ avant 4 nuits', () => {
    expect(cibleInitiale([nuit()], BUT, AUJOURDHUI)).toBeNull();
  });

  test('chaque nuit est comparée à la cible valable ce jour-là', () => {
    const a = { ...CIBLE, depuis: '2026-06-01' };
    const b = { ...CIBLE, depuis: '2026-06-08', coucher: '00:45' };
    expect(cibleEnVigueur([b, a], '2026-05-31')).toBeNull();
    expect(cibleEnVigueur([b, a], '2026-06-07')).toBe(a);
    expect(cibleEnVigueur([b, a], '2026-06-08')).toBe(b);
  });
});
