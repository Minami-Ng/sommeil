// L'exemple a sa propre base, avec un autre nom. Rien ici ne touche à la base `sommeil`.

import { Dexie } from 'dexie';
import { inventerExemple } from '../domaine/exemple';
import type { DateLocale } from '../domaine/types';
import { BaseSommeil, lireTout, restaurer } from './base';
import type { Contenu } from './sauvegarde';

export const NOM_BASE_EXEMPLE = 'sommeil-exemple';

export async function ouvrirExemple(jour: DateLocale): Promise<Contenu> {
  const b = new BaseSommeil(NOM_BASE_EXEMPLE);
  try {
    await restaurer(inventerExemple(jour), b);
    return await lireTout(b);
  } finally {
    b.close();
  }
}

export async function effacerExemple(): Promise<void> {
  await Dexie.delete(NOM_BASE_EXEMPLE);
}
