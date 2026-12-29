import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { actionDuSoir, ciblesAJour, cocher, heuresRoutine, jourDeVie, nommerCase, nuitEnCours, planDuSoir, renommerCases } from './soir';
import { ajouterJours, ecartHoraire, enMinutes } from './temps';
import { REGLAGES_PAR_DEFAUT, type Cible, type Nuit, type NuitDormie, type Reglages } from './types';

const JOUR = '2026-06-10';
const DEMAIN = '2026-06-11';
type R = Pick<Reglages, 'objectif' | 'cibles' | 'reponseLever'>;
const reglages = (modifs: Partial<R> = {}): R => ({
  objectif: { dureeVisee: 450, leverSouhaite: '07:00' },
  cibles: [],
  reponseLever: null,
  ...modifs,
});
const cible = (depuis: string, coucher: string, lever: string): Cible => ({ depuis, coucher, lever });
const sept = (h: string, modifs = {}) => semaine(JOUR, Array(7).fill(h), modifs);
/** Lit la cible de ce soir, ou échoue si le plan n'est pas prêt. */
const pret = (nuits: Nuit[], r: R, jour = JOUR) => {
  const plan = planDuSoir(nuits, r, jour);
  if (plan.etat !== 'pret') throw new Error(plan.etat);
  return plan;
};

describe('la soirée va de 5 h à 5 h', () => {
  test.each([
    ['23:50', '2026-06-10'],
    ['00:30', '2026-06-09'],
    ['04:59', '2026-06-09'],
    ['05:00', '2026-06-10'],
  ])('%s le 10 juin -> journée du %s', (heure, attendu) => {
    expect(jourDeVie(JOUR, heure)).toBe(attendu);
  });

  test.each<[string, [string, string] | null, boolean, boolean]>([
    ['23:29', ['23:30', '07:30'], true, false],
    ['23:30', ['23:30', '07:30'], true, true],
    ['02:00', ['23:30', '07:30'], true, true],
    ['23:50', ['00:30', '08:50'], true, false],
    ['00:40', ['00:30', '08:50'], true, true],
    ['05:30', ['00:30', '08:50'], false, true],
    ['05:30', ['00:30', '08:50'], true, false],
    ['08:50', ['00:30', '08:50'], false, false],
    ['23:59', null, false, false],
    ['00:00', null, true, true],
    ['05:00', null, false, false],
  ])('à %s, plan %j, nuit saisie = %s : nuit en cours = %s', (heure, plan, saisie, attendu) => {
    expect(nuitEnCours(heure, plan && { coucher: plan[0], lever: plan[1] }, saisie)).toBe(attendu);
  });
});

describe('plan de ce soir', () => {
  test('sans objectif, puis sans assez de nuits', () => {
    expect(planDuSoir(sept('00:30'), reglages({ objectif: null }), JOUR)).toEqual({ etat: 'sans-objectif' });
    const trois = [...semaine(JOUR, ['00:30', '00:30', '00:30']), nuitBlanche({ dateReveil: '2026-06-05' })];
    expect(planDuSoir(trois, reglages(), JOUR)).toEqual({ etat: 'trop-peu-de-nuits', nuitsManquantes: 1 });
  });

  test('premier soir : on part des horaires réels', () => {
    const nuits = sept('00:30', { reveilFinal: '08:40', sortieDuLit: '08:50' });
    expect(ciblesAJour(nuits, reglages(), JOUR)).toEqual([cible(DEMAIN, '00:30', '08:50')]);
  });

  test('recalculer ne change plus rien, et corriger la dernière nuit corrige la cible', () => {
    const nuits = sept('00:30');
    const r = reglages();
    r.cibles = ciblesAJour(nuits, r, JOUR)!;
    expect(ciblesAJour(nuits, r, JOUR)).toBeNull();

    const corrigees = [...nuits.slice(0, 6), nuit({ essaiDormir: '23:55', miseAuLit: '23:55' })];
    expect(ciblesAJour(corrigees, r, JOUR)).toEqual([cible(DEMAIN, '00:25', '07:00')]);
    // Nuits effacées : la cible posée le jour même disparaît aussi.
    expect(ciblesAJour(nuits.slice(0, 2), r, JOUR)).toEqual([]);
  });

  test('après 7 nuits tenues, le coucher avance et la raison reste la même toute la journée', () => {
    const r = reglages({ cibles: [cible('2026-06-04', '00:30', '08:30')] });
    const nuits = sept('00:30', { reveilFinal: '08:30', sortieDuLit: '08:30' });
    r.cibles = ciblesAJour(nuits, r, JOUR)!;
    expect(r.cibles).toEqual([cible('2026-06-04', '00:30', '08:30'), cible(DEMAIN, '00:15', '08:30')]);
    expect(pret(nuits, r).decision?.raison).toBe('coucher-avance');
    expect(ciblesAJour(nuits, r, JOUR)).toBeNull();
    // Le lendemain, un nouveau palier commence.
    expect(pret(nuits, r, DEMAIN).decision?.raison).toBe('palier-en-cours');
  });

  test('objectif repoussé plus tard : le lever suit, le coucher ne recule pas', () => {
    const r = reglages({
      objectif: { dureeVisee: 450, leverSouhaite: '09:00' },
      cibles: [cible('2026-06-08', '23:30', '08:00')],
    });
    expect(pret(sept('23:30'), r).cible).toEqual(cible(DEMAIN, '23:30', '09:00'));
  });
});

describe('avancer le lever : l’utilisateur décide', () => {
  // Coucher 23:00, lever cible 08:30 : il y a largement la place pour 7 h 30.
  const nuits = sept('23:00', { reveilFinal: '08:20', sortieDuLit: '08:30' });
  const cibles = [cible('2026-06-04', '23:00', '08:30')];

  test('sans réponse, le lever est proposé mais ne change pas', () => {
    const plan = pret(nuits, reglages({ cibles }));
    expect(plan.leverPropose).toBe('08:15');
    expect(plan.cible.lever).toBe('08:30');
  });

  test('accepté : le lever avance dès demain, et annuler revient en arrière', () => {
    const r = reglages({ cibles, reponseLever: { jour: JOUR, accepte: true } });
    const plan = pret(nuits, r);
    expect([plan.cible.depuis, plan.cible.lever, plan.leverPropose, plan.leverAccepte]).toEqual([DEMAIN, '08:15', null, true]);
    r.cibles = ciblesAJour(nuits, r, JOUR)!;
    const annule = { ...r, cibles: r.cibles, reponseLever: null };
    expect(ciblesAJour(nuits, annule, JOUR)?.find((c) => c.depuis === DEMAIN)?.lever ?? '08:30').toBe('08:30');
  });

  test('refusé : rien ne change, et la question revient 7 jours plus tard', () => {
    const refus = (jour: string) => pret(nuits, reglages({ cibles, reponseLever: { jour, accepte: false } }));
    expect(refus(JOUR).leverPropose).toBeNull();
    expect(refus(JOUR).cible.lever).toBe('08:30');
    expect(refus(ajouterJours(JOUR, -6)).leverPropose).toBeNull();
    expect(refus(ajouterJours(JOUR, -7)).leverPropose).toBe('08:15');
  });
});

// Avec 10 min de retard chaque soir, le lever s'arrête avant de rogner la durée visée.
test.each([
  [0, '07:00'],
  [10, '07:15'],
])('un an avec %i min de retard : le coucher ne recule jamais, la durée visée tient toujours', (retard, leverFinal) => {
  const r = reglages();
  const nuits: Nuit[] = [];
  let jour = JOUR;
  for (let i = 0; i < 365; i++) {
    // L'utilisateur suit la cible, avec ce retard, et accepte chaque proposition.
    const enCours = r.cibles.at(-1);
    const position = enCours ? enMinutes(enCours.coucher) + retard : 75;
    const coucher = `${String(Math.floor(((position + 1440) % 1440) / 60)).padStart(2, '0')}:${String(position % 60).padStart(2, '0')}`;
    const lever = enCours?.lever ?? '09:00';
    nuits.push(nuit({ dateReveil: jour, miseAuLit: coucher, essaiDormir: coucher, reveilFinal: lever, sortieDuLit: lever }));
    r.reponseLever = { jour, accepte: true };
    r.cibles = ciblesAJour(nuits.slice(-7), r, jour) ?? r.cibles;
    expect(ciblesAJour(nuits.slice(-7), r, jour)).toBeNull();
    jour = ajouterJours(jour, 1);
  }
  expect(r.cibles.length).toBeGreaterThan(5);
  r.cibles.slice(1).forEach((c, i) => {
    const avant = r.cibles[i]!;
    expect(ecartHoraire(enMinutes(c.coucher), avant.coucher)).toBeLessThanOrEqual(0);
    expect((enMinutes(c.lever) - enMinutes(c.coucher) + 1440) % 1440).toBeGreaterThanOrEqual(450);
  });
  expect(r.cibles.at(-1)!.lever).toBe(leverFinal);
});

describe('routine et cases', () => {
  test('les heures passent minuit sans erreur', () => {
    expect(heuresRoutine('00:30', { finActivites: 60, preparation: 30 })).toEqual({
      finActivites: '23:30',
      preparation: '00:00',
      lit: '00:30',
    });
  });

  test('cocher, décocher, et repartir à zéro la soirée suivante', () => {
    const lundi = cocher(cocher(null, JOUR, 'A', true), JOUR, 'B', true);
    expect(lundi).toEqual({ jour: JOUR, cases: ['A', 'B'] });
    expect(cocher(lundi, JOUR, 'A', false)).toEqual({ jour: JOUR, cases: ['B'] });
    expect(cocher(lundi, DEMAIN, 'A', true)).toEqual({ jour: DEMAIN, cases: ['A'] });
  });

  test('renommer, ajouter, retirer, sans doublon ni quatrième case', () => {
    expect(nommerCase(['A', 'B'], 1, ' C ')).toEqual(['A', 'C']);
    expect(nommerCase(['A', 'B'], 2, 'C')).toEqual(['A', 'B', 'C']);
    expect(nommerCase(['A', 'B'], 0, ' ')).toEqual(['B']);
    expect(nommerCase(['A', 'B'], 1, 'A')).toEqual(['A']);
    expect(nommerCase(['A', 'B', 'C'], 3, 'D')).toEqual(['A', 'B', 'C']);
  });
});

describe('une seule action pour ce soir', () => {
  const r = reglages({ cibles: [cible('2026-06-08', '00:30', '08:30')] });
  const action = (nuits: Nuit[], regl = r) => actionDuSoir(nuits, planDuSoir(nuits, regl, JOUR), JOUR);
  const stable = { reveilFinal: '08:30', sortieDuLit: '08:30' };
  const retard: Partial<NuitDormie> = { avantLit: ['videos'], plusTard: true };
  const irreguliers = ['06:00', '10:00', '06:00', '10:00', '06:00', '10:00', '06:00'];

  test('sans données : le lever régulier', () => {
    expect(action([], reglages({ objectif: null }))).toBe('lever-regulier');
    expect(action([])).toBe('heure-du-coucher');
  });

  test('l’endormissement long passe avant tout', () => {
    const nuits = sept('00:30', { ...stable, minutesEndormissement: 50, ...retard });
    expect(action(nuits)).toBe('attendre-sommeil');
  });

  test('puis le lever irrégulier, avant les habitudes du soir', () => {
    const nuits = sept('00:30', retard).map((n, i) => ({
      ...n,
      reveilFinal: irreguliers[i]!,
      sortieDuLit: irreguliers[i]!,
    }));
    expect(action(nuits)).toBe('lever-regulier');
  });

  test('puis le téléphone au lit, puis les activités, puis l’heure du coucher', () => {
    expect(action(sept('00:30', { ...stable, ...retard, miseAuLit: '23:50' }))).toBe('telephone-hors-du-lit');
    expect(action(sept('00:30', { ...stable, ...retard }))).toBe('fin-des-activites');
    expect(action(sept('00:30', { ...stable, causes: ['occupe'] }))).toBe('fin-des-activites'); // Anciennes nuits.
    // « Éteins tes écrans » n'aiderait pas quelqu'un qui voit ses amis, ou qui éteint à l'heure voulue.
    expect(action(sept('00:30', { ...stable, avantLit: ['proches'], plusTard: true }))).toBe('heure-du-coucher');
    expect(action(sept('00:30', { ...stable, avantLit: ['videos'], plusTard: false }))).toBe('heure-du-coucher');
    expect(action(sept('00:30', stable))).toBe('heure-du-coucher');
  });

  test('longtemps au lit avec un livre : pas de conseil sur le téléphone', () => {
    const auLit = { ...stable, miseAuLit: '23:50' };
    expect(action(sept('00:30', { ...auLit, auLit: ['lecture'] }))).toBe('heure-du-coucher');
    expect(action(sept('00:30', { ...auLit, auLit: ['lecture', 'reseaux'] }))).toBe('telephone-hors-du-lit');
    expect(action(sept('00:30', auLit))).toBe('telephone-hors-du-lit'); // Pas répondu.
  });
});

describe('noms des cases du soir', () => {
  const lire = (casesDuSoir: string[], cases: string[]) =>
    renommerCases({ ...REGLAGES_PAR_DEFAUT, casesDuSoir, casesFaites: { jour: '2026-06-10', cases } });

  test('remplace les anciens noms de départ, même cochés', () => {
    const r = lire(['Jeu ou retouche arrêtés', 'Lumières baissées', 'Téléphone hors du lit'], ['Lumières baissées']);
    expect(r.casesDuSoir).toEqual(REGLAGES_PAR_DEFAUT.casesDuSoir);
    expect(r.casesFaites).toEqual({ jour: '2026-06-10', cases: ['Baisser les lumières'] });
  });

  test("ne touche pas à ce que l'utilisateur a écrit", () => {
    const r = lire(['Volets fermés', 'Lumières baissées'], ['Volets fermés']);
    expect(r.casesDuSoir).toEqual(['Volets fermés', 'Baisser les lumières']);
    expect(r.casesFaites!.cases).toEqual(['Volets fermés']);
  });

  test('laisse tout le reste identique', () => {
    expect(renommerCases(REGLAGES_PAR_DEFAUT)).toEqual(REGLAGES_PAR_DEFAUT);
  });
});
