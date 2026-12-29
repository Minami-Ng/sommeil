import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche } from './fabrique';
import { FACTEURS_VIDES, type Nuit, type NuitDormie } from './types';
import { estEnregistrable, verifierNuit } from './verification';

const AUJOURDHUI = '2026-06-10';
const champs = (n: Nuit) => verifierNuit(n, AUJOURDHUI).map((p) => `${p.gravite}:${p.champ}`);

describe('saisies acceptées', () => {
  test.each<[string, Nuit]>([
    ['nuit simple', nuit()],
    ['coucher à 4 h', nuit({ miseAuLit: '04:00', essaiDormir: '04:00', reveilFinal: '12:00', sortieDuLit: '12:30' })],
    ['deux heures de téléphone au lit', nuit({ miseAuLit: '23:00', essaiDormir: '01:00' })],
    ['nuit blanche', nuitBlanche({ avantLit: ['jeux', 'travail'], etats: ['pas-sommeil', 'pensees'] })],
  ])('%s', (_, n) => {
    expect(champs(n)).toEqual([]);
  });
});

describe('saisies incohérentes', () => {
  test.each<[string, Partial<NuitDormie>, string]>([
    ['essai avant la mise au lit', { miseAuLit: '23:30', essaiDormir: '23:00' }, 'essaiDormir'],
    ["réveil avant l'essai", { miseAuLit: '08:30', essaiDormir: '08:30', reveilFinal: '07:00' }, 'reveilFinal'],
    ['sortie du lit avant le réveil', { reveilFinal: '07:30', sortieDuLit: '07:00' }, 'sortieDuLit'],
    ['endormissement plus long que la nuit', { minutesEndormissement: 480 }, 'minutesEndormissement'],
    ['durée de réveils sans réveil', { nombreReveils: 0, minutesReveils: 20 }, 'nombreReveils'],
    ['minutes négatives', { minutesEndormissement: -5 }, 'minutesEndormissement'],
    ['champ vide lu comme NaN', { minutesReveils: NaN }, 'minutesReveils'],
    ['heure impossible', { reveilFinal: '25:00' }, 'reveilFinal'],
    ['date future', { dateReveil: '2026-06-11' }, 'dateReveil'],
    ['date impossible', { dateReveil: '2026-02-30' }, 'dateReveil'],
    ['qualité hors échelle', { qualite: 6 }, 'qualite'],
    ['« rien » avec une activité, avant le lit', { avantLit: ['rien', 'videos'] }, 'avantLit'],
    ['« rien » avec une activité, au lit', { auLit: ['videos', 'rien'] }, 'auLit'],
    ['« rien » avec une activité, au réveil', { apresReveil: ['rien', 'reseaux'] }, 'apresReveil'],
    ['sommeil et pas sommeil', { etats: ['sommeil', 'pas-sommeil'] }, 'etats'],
    ['ancienne question du soir', { causes: ['rien', 'occupe'] }, 'causes'],
    ['ancienne question du matin', { raisonsLever: ['rien', 'reseaux'] }, 'raisonsLever'],
    ['heure de café invalide', { facteurs: { ...FACTEURS_VIDES, dernierCafe: '16h' } }, 'dernierCafe'],
    ['fuseau inconnu', { fuseau: 'Europe/Nulle-Part' }, 'fuseau'],
  ])('%s', (_, modifs, champ) => {
    const problemes = verifierNuit(nuit(modifs), AUJOURDHUI);
    expect(problemes.map((p) => p.champ)).toEqual([champ]);
    expect(estEnregistrable(problemes)).toBe(false);
  });

  test('nuit très longue : question posée, mais enregistrement possible', () => {
    const problemes = verifierNuit(
      nuit({ miseAuLit: '20:00', essaiDormir: '20:00', reveilFinal: '11:00', sortieDuLit: '11:00' }),
      AUJOURDHUI,
    );
    expect(problemes.map((p) => p.gravite)).toEqual(['a-verifier']);
    expect(estEnregistrable(problemes)).toBe(true);
  });
});
