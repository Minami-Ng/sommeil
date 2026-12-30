import { describe, expect, test } from 'vitest';
import { nouveauBrouillon } from '../domaine/brouillon';
import { heuresHabituelles } from '../domaine/habitudes';
import { garderBrouillon, lireBrouillon, oublierBrouillon, oublierTousLesBrouillons } from './brouillons';

const vide = nouveauBrouillon(heuresHabituelles([], '2026-06-10'));
const enCours = { ...vide, minutesEndormissement: 20, avantLit: ['videos' as const], note: 'à finir' };

/** Imite la mémoire du navigateur. */
function memoire() {
  const contenu = new Map<string, string>();
  return {
    contenu,
    getItem: (cle: string) => contenu.get(cle) ?? null,
    setItem: (cle: string, valeur: string) => void contenu.set(cle, valeur),
    removeItem: (cle: string) => void contenu.delete(cle),
  };
}

describe('réponses en cours', () => {
  test('reviennent à l’identique, chaque nuit ayant les siennes', () => {
    const s = memoire();
    garderBrouillon('2026-06-10', enCours, s);
    garderBrouillon('2026-06-09', vide, s);
    expect(lireBrouillon('2026-06-10', s)).toEqual(enCours);
    expect(lireBrouillon('2026-06-09', s)).toEqual(vide);
    expect(lireBrouillon('2026-06-08', s)).toBeNull();
  });

  test('oublier une nuit laisse les autres, et rien ne traîne une fois tout oublié', () => {
    const s = memoire();
    garderBrouillon('2026-06-10', enCours, s);
    garderBrouillon('2026-06-09', vide, s);
    oublierBrouillon('2026-06-10', s);
    expect([lireBrouillon('2026-06-10', s), lireBrouillon('2026-06-09', s)]).toEqual([null, vide]);
    oublierTousLesBrouillons(s);
    expect(s.contenu.size).toBe(0);
  });

  test('contenu abîmé ou d’une autre version : ignoré, sans erreur', () => {
    for (const texte of ['{cassé', 'null', '{"version":0,"brouillons":{"2026-06-10":{}}}']) {
      const s = memoire();
      s.setItem('sommeil-brouillons', texte);
      expect(lireBrouillon('2026-06-10', s)).toBeNull();
      garderBrouillon('2026-06-10', enCours, s);
      expect(lireBrouillon('2026-06-10', s)).toEqual(enCours);
    }
  });

  test('mémoire refusée par le navigateur : la saisie continue', () => {
    const refus = () => {
      throw new Error('refusé');
    };
    const s = { getItem: refus, setItem: refus, removeItem: refus };
    expect(() => garderBrouillon('2026-06-10', enCours, s)).not.toThrow();
    expect(lireBrouillon('2026-06-10', s)).toBeNull();
  });
});
