// Les causes de retard, regroupées en deux familles qui n'appellent pas les mêmes conseils.

import { CAUSES, type Cause, type Nuit } from './types';

const COMPORTEMENT: readonly Cause[] = ['occupe'];
const ENDORMISSEMENT: readonly Cause[] = ['pas-sommeil', 'au-lit-sans-dormir'];

export interface Familles {
  /** J'étais occupé. */
  comportement: boolean;
  /** J'ai eu du mal à m'endormir. */
  endormissement: boolean;
}

/** Une même nuit peut appartenir aux deux familles. */
export function famillesDeCauses(causes: readonly Cause[]): Familles {
  return {
    comportement: causes.some((c) => COMPORTEMENT.includes(c)),
    endormissement: causes.some((c) => ENDORMISSEMENT.includes(c)),
  };
}

export interface RepartitionCauses {
  /** Nuits où la question a reçu une réponse. C'est la base des pourcentages. */
  nombreNuits: number;
  parCause: Record<Cause, number>;
  comportement: number;
  endormissement: number;
  /** Nuits comptées dans les deux familles : le total peut donc dépasser 100 %. */
  lesDeux: number;
}

export function repartitionCauses(nuits: readonly Nuit[]): RepartitionCauses {
  const repondues = nuits.filter((n) => n.causes.length > 0);
  const familles = repondues.map((n) => famillesDeCauses(n.causes));
  return {
    nombreNuits: repondues.length,
    parCause: Object.fromEntries(
      CAUSES.map((cause) => [cause, repondues.filter((n) => n.causes.includes(cause)).length]),
    ) as Record<Cause, number>,
    comportement: familles.filter((f) => f.comportement).length,
    endormissement: familles.filter((f) => f.endormissement).length,
    lesDeux: familles.filter((f) => f.comportement && f.endormissement).length,
  };
}
