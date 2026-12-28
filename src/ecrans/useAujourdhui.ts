import { useEffect, useState } from 'react';
import type { DateLocale } from '../domaine/types';

function dateDuJour(): DateLocale {
  const d = new Date();
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

/**
 * Date du jour, relue quand l'app revient à l'écran : l'iPhone garde l'app ouverte
 * en arrière-plan, et sans cela elle croirait être encore la veille.
 */
export function useAujourdhui(): DateLocale {
  const [date, setDate] = useState(dateDuJour);
  useEffect(() => {
    const relire = () => setDate(dateDuJour());
    document.addEventListener('visibilitychange', relire);
    window.addEventListener('pageshow', relire);
    window.addEventListener('focus', relire);
    return () => {
      document.removeEventListener('visibilitychange', relire);
      window.removeEventListener('pageshow', relire);
      window.removeEventListener('focus', relire);
    };
  }, []);
  return date;
}
