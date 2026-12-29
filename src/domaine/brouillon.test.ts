import { describe, expect, test } from 'vitest';
import {
  brouillonDepuis,
  champsManquants,
  changerHeure,
  enNuit,
  nouveauBrouillon,
  tempsAuLitSansDormir,
} from './brouillon';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { heuresHabituelles } from './habitudes';

const PARIS = 'Europe/Paris';
const HABITUDES = {
  miseAuLit: '23:45',
  essaiDormir: '00:30',
  reveilFinal: '08:00',
  sortieDuLit: '08:20',
  cafe: '14:00',
  sport: '18:00',
};

describe('heures habituelles', () => {
  test('sans historique : valeurs neutres', () => {
    expect(heuresHabituelles([], '2026-06-10')).toMatchObject({ miseAuLit: '23:30', reveilFinal: '07:30' });
  });

  test('une nuit exceptionnelle ne déplace pas les habitudes, même autour de minuit', () => {
    const nuits = semaine('2026-06-10', ['23:50', '00:10', '23:50', '00:10', '04:00']);
    expect(heuresHabituelles(nuits, '2026-06-11').miseAuLit).toBe('00:10');
    expect(heuresHabituelles(nuits.slice(0, 4), '2026-06-11').miseAuLit).toBe('00:00');
  });

  test('seules les nuits précédentes comptent', () => {
    const nuits = semaine('2026-06-10', ['23:00', '03:00']);
    expect(heuresHabituelles(nuits, '2026-06-10').miseAuLit).toBe('23:00');
  });

  test('café : dernière heure répondue, « aucun » est ignoré', () => {
    const [a, b] = semaine('2026-06-10', ['23:00', '23:00']);
    a!.facteurs = { ...a!.facteurs, dernierCafe: '16:30' };
    b!.facteurs = { ...b!.facteurs, dernierCafe: 'aucun' };
    expect(heuresHabituelles([a!, b!], '2026-06-11').cafe).toBe('16:30');
  });
});

describe('heures liées', () => {
  test("changer la mise au lit décale l'heure d'essai du même écart, à travers minuit", () => {
    const b = changerHeure(nouveauBrouillon(HABITUDES), 'miseAuLit', '01:30');
    expect(b.heures).toMatchObject({ miseAuLit: '01:30', essaiDormir: '02:15' });
  });

  test("une heure d'essai réglée à la main ne bouge plus", () => {
    let b = changerHeure(nouveauBrouillon(HABITUDES), 'essaiDormir', '01:00');
    b = changerHeure(b, 'miseAuLit', '00:10');
    expect(b.heures).toMatchObject({ miseAuLit: '00:10', essaiDormir: '01:00' });
  });

  test('un champ vidé un instant ne casse pas le lien', () => {
    let b = changerHeure(nouveauBrouillon(HABITUDES), 'reveilFinal', '');
    expect(b.heures.sortieDuLit).toBe('08:20');
    b = changerHeure(b, 'reveilFinal', '09:00');
    expect(b.heures.sortieDuLit).toBe('09:20');
  });

  test("en corrigeant une nuit enregistrée, rien ne bouge tout seul", () => {
    const b = changerHeure(brouillonDepuis(nuit(), HABITUDES), 'miseAuLit', '22:00');
    expect(b.heures.essaiDormir).toBe('23:00');
  });
});

describe('enregistrement', () => {
  const vide = nouveauBrouillon(HABITUDES);

  test('les réponses indispensables ne sont jamais préremplies', () => {
    expect(champsManquants(vide)).toEqual(['minutesEndormissement', 'nombreReveils']);
    expect(enNuit(vide, '2026-06-10', PARIS, null)).toBeNull();
  });

  test('la durée des réveils n’est demandée que s’il y en a eu', () => {
    const sans = { ...vide, minutesEndormissement: 20, nombreReveils: 0, minutesReveils: 30 };
    expect(enNuit(sans, '2026-06-10', PARIS, null)).toMatchObject({ nombreReveils: 0, minutesReveils: 0 });
    expect(champsManquants({ ...sans, nombreReveils: 2, minutesReveils: null })).toEqual(['minutesReveils']);
  });

  test('nuit blanche : aucune heure demandée ni enregistrée', () => {
    const b = { ...vide, pasDormi: true, avantLit: ['jeux' as const], auLit: ['reseaux' as const], plusTard: true };
    expect(enNuit(b, '2026-06-10', PARIS, '2026-06-10')).toEqual(nuitBlanche({ avantLit: ['jeux'], noteeLe: '2026-06-10' }));
  });

  test('une question cachée ne garde pas la réponse donnée avant de corriger l’heure', () => {
    const rempli = { ...vide, minutesEndormissement: 20, nombreReveils: 0, auLit: ['videos' as const], apresReveil: ['reseaux' as const] };
    expect(tempsAuLitSansDormir(rempli)).toEqual({ soir: true, matin: true });
    expect(enNuit(rempli, '2026-06-10', PARIS, null)).toMatchObject({ auLit: ['videos'], apresReveil: ['reseaux'] });

    const eteint = changerHeure(changerHeure(rempli, 'essaiDormir', '23:45'), 'sortieDuLit', '08:00');
    expect(tempsAuLitSansDormir(eteint)).toEqual({ soir: false, matin: false });
    expect(enNuit(eteint, '2026-06-10', PARIS, null)).toMatchObject({ auLit: [], apresReveil: [] });
  });

  test('ouvrir puis réenregistrer une nuit ne la change pas', () => {
    const complete = nuit({
      noteeLe: '2026-06-12',
      miseAuLit: '22:30',
      sortieDuLit: '07:20',
      avantLit: ['videos', 'travail'],
      auLit: ['reseaux'],
      etats: ['pas-sommeil', 'pensees'],
      plusTard: true,
      apresReveil: ['alarme-repoussee'],
      obligation: false,
      qualite: 3,
      note: 'bruit',
    });
    const ancienne = nuit({ causes: ['videos'], raisonsLever: ['reseaux'] });
    for (const n of [complete, ancienne, nuitBlanche({ qualite: 1, etats: ['gene'], obligation: true })]) {
      expect(enNuit(brouillonDepuis(n, HABITUDES), n.dateReveil, n.fuseau, n.noteeLe)).toEqual(n);
    }
  });
});
