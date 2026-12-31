import { describe, expect, test } from 'vitest';
import {
  activitesApresReveil,
  activitesAuLit,
  basculer,
  basculerEtat,
  compter,
  ecranAuLit,
  ecranAvantLit,
  ecranLeSoir,
  retardeParUnEcran,
} from './activites';
import { nuit, nuitBlanche } from './fabrique';
import { AVANT_LIT, FACTEURS_VIDES, type ApresReveil } from './types';

const AU_LIT_LONGTEMPS = { miseAuLit: '23:00', essaiDormir: '23:40' };

describe('temps au lit sans dormir', () => {
  test('lumière éteinte aussitôt, debout aussitôt : la réponse est « rien », sans poser la question', () => {
    expect(activitesAuLit(nuit())).toEqual(['rien']);
    expect(activitesApresReveil(nuit())).toEqual(['rien']);
  });

  test('sinon, c’est la réponse donnée, ou « pas répondu »', () => {
    const n = nuit({ ...AU_LIT_LONGTEMPS, auLit: ['reseaux'], reveilFinal: '07:00', sortieDuLit: '07:30' });
    expect(activitesAuLit(n)).toEqual(['reseaux']);
    expect(activitesApresReveil(n)).toEqual([]);
  });

  test('« debout tout de suite » : répondu ou déduit des heures, c’est la même réponse dans les stats', () => {
    const repondu = nuit({ reveilFinal: '07:00', sortieDuLit: '07:10', apresReveil: ['rien'] });
    expect(compter([repondu, nuit()].map(activitesApresReveil))).toEqual({ nombreNuits: 2, parReponse: { rien: 2 } });
    expect(basculer<ApresReveil>(['alarme-repoussee', 'reseaux'], 'rien')).toEqual(['rien']);
    expect(basculer<ApresReveil>(['rien'], 'alarme-repoussee')).toEqual(['alarme-repoussee']);
  });
});

describe('écran le soir', () => {
  test('ni un livre, ni une soirée entre amis ; le travail reste inconnu, donc non compté', () => {
    expect(AVANT_LIT.filter((a) => ecranAvantLit(nuit({ avantLit: [a] })))).toEqual(['videos', 'reseaux', 'jeux', 'messages', 'creation']);
    expect(ecranAvantLit(nuit({ avantLit: ['lecture', 'videos'] }))).toBe(true);
    expect(ecranAvantLit(nuit())).toBeNull();
  });

  test('avant le lit et au lit sont deux réponses séparées', () => {
    const n = nuit({ ...AU_LIT_LONGTEMPS, avantLit: ['proches'], auLit: ['reseaux'] });
    expect([ecranAvantLit(n), ecranAuLit(n), ecranLeSoir(n)]).toEqual([false, true, true]);
  });

  test('« non » seulement si les deux moments ont une réponse', () => {
    expect(ecranLeSoir(nuit({ avantLit: ['lecture'] }))).toBe(false);
    expect(ecranLeSoir(nuit({ ...AU_LIT_LONGTEMPS, avantLit: ['lecture'] }))).toBeNull();
    expect(ecranLeSoir(nuitBlanche({ avantLit: ['jeux'] }))).toBe(true);
  });

  test('anciennes nuits : la réponse directe de l’époque', () => {
    expect(ecranLeSoir(nuit({ facteurs: { ...FACTEURS_VIDES, ecranDerniereHeure: true } }))).toBe(true);
    expect(ecranLeSoir(nuit({ facteurs: { ...FACTEURS_VIDES, ecranDerniereHeure: false } }))).toBe(false);
  });
});

test('un écran ne compte comme un retard que si la lumière s’est éteinte plus tard que voulu', () => {
  expect(retardeParUnEcran(nuit({ avantLit: ['videos'] }))).toBe(false);
  expect(retardeParUnEcran(nuit({ avantLit: ['videos'], plusTard: false }))).toBe(false);
  expect(retardeParUnEcran(nuit({ avantLit: ['videos'], plusTard: true }))).toBe(true);
  expect(retardeParUnEcran(nuit({ avantLit: ['lecture'], plusTard: true }))).toBe(false);
  // Anciennes nuits : la raison du retard était demandée directement.
  expect(retardeParUnEcran(nuit({ causes: ['occupe'] }))).toBe(true);
  expect(retardeParUnEcran(nuit({ causes: ['lecture', 'proches'] }))).toBe(false);
});

describe('réponses à choix multiple', () => {
  test('un second appui retire, « rien » exclut les autres', () => {
    expect(basculer(['videos'], 'lecture')).toEqual(['videos', 'lecture']);
    expect(basculer(['videos', 'autre'], 'videos')).toEqual(['autre']);
    expect(basculer(['videos', 'autre'], 'rien')).toEqual(['rien']);
    expect(basculer(['rien'], 'videos')).toEqual(['videos']);
    expect(basculer(['rien'], 'rien')).toEqual([]);
  });

  test('avoir sommeil et pas sommeil s’excluent, le stress se cumule', () => {
    expect(basculerEtat(['sommeil', 'pensees'], 'pas-sommeil')).toEqual(['pensees', 'pas-sommeil']);
    expect(basculerEtat(['pas-sommeil'], 'sommeil')).toEqual(['sommeil']);
    expect(basculerEtat(['sommeil'], 'pensees')).toEqual(['sommeil', 'pensees']);
    expect(basculerEtat(['sommeil'], 'sommeil')).toEqual([]);
  });

  test('le compte ignore les nuits sans réponse', () => {
    expect(compter([['videos', 'reseaux'], ['videos'], ['rien'], []])).toEqual({
      nombreNuits: 3,
      parReponse: { videos: 2, reseaux: 1, rien: 1 },
    });
  });
});
