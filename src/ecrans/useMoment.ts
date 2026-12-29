import { useCallback, useEffect, useState } from 'react';
import { jourDeVie } from '../domaine/soir';
import type { DateLocale, Heure } from '../domaine/types';

export interface Moment {
  /** Date du calendrier. */
  aujourdhui: DateLocale;
  /** Date de la journée vécue : à 0 h 30, c'est encore la veille. */
  jour: DateLocale;
  heure: Heure;
}

function maintenant(): Moment {
  const d = new Date();
  const deux = (n: number) => String(n).padStart(2, '0');
  const aujourdhui = `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
  const heure = `${deux(d.getHours())}:${deux(d.getMinutes())}`;
  return { aujourdhui, heure, jour: jourDeVie(aujourdhui, heure) };
}

/**
 * Date et heure, relues quand l'app revient à l'écran : l'iPhone garde l'app ouverte
 * en arrière-plan, et sans cela elle croirait être encore la veille.
 */
export function useMoment(): [Moment, () => void] {
  const [moment, setMoment] = useState(maintenant);
  const relire = useCallback(() => setMoment(maintenant()), []);
  useEffect(() => {
    document.addEventListener('visibilitychange', relire);
    window.addEventListener('pageshow', relire);
    window.addEventListener('focus', relire);
    return () => {
      document.removeEventListener('visibilitychange', relire);
      window.removeEventListener('pageshow', relire);
      window.removeEventListener('focus', relire);
    };
  }, [relire]);
  return [moment, relire];
}
