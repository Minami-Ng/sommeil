import { ajouterJours } from '../domaine/temps';
import type { DateLocale, Heure } from '../domaine/types';
import { t } from '../textes';

// Met en forme les durées, les heures et les dates. Les mots viennent de src/textes/.
// Espaces insécables : « 7 h 05 » ne doit jamais être coupé en fin de ligne.

/** 425 -> '7 h 05' ; 45 -> '45 min' */
export function duree(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return t.formats.minutes(total);
  return t.formats.heures(Math.floor(total / 60), String(total % 60).padStart(2, '0'));
}

/** '07:30' -> '7 h 30' */
export function heure(h: Heure): string {
  return t.formats.heures(Number(h.slice(0, 2)), h.slice(3));
}

/** 91.6 -> '92 %' */
export function pourcent(v: number): string {
  return t.formats.pourcent(Math.round(v));
}

function formater(date: DateLocale, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(t.langue, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

/** 'Mardi 29 décembre' */
export function dateDuJour(date: DateLocale): string {
  const texte = formater(date, { weekday: 'long', day: 'numeric', month: 'long' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** 'mar.' */
export function jourCourt(date: DateLocale): string {
  return formater(date, { weekday: 'short' });
}

/** '29 déc.' */
export function dateCourte(date: DateLocale): string {
  return formater(date, { day: 'numeric', month: 'short' });
}

/** 'Mar. 29 déc.' */
export function jourEtDate(date: DateLocale): string {
  const texte = formater(date, { weekday: 'short', day: 'numeric', month: 'short' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export function dateLongue(date: DateLocale): string {
  return formater(date, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Date du réveil -> { jours: 'Nuit de dimanche à lundi', dates: '27 déc. → 28 déc. 2026' } */
export function nomDeLaNuit(dateReveil: DateLocale): { jours: string; dates: string } {
  const veille = ajouterJours(dateReveil, -1);
  return {
    jours: t.formats.nuitDe(formater(veille, { weekday: 'long' }), formater(dateReveil, { weekday: 'long' })),
    dates: `${formater(veille, { day: 'numeric', month: 'short' })} → ${formater(dateReveil, { day: 'numeric', month: 'short', year: 'numeric' })}`,
  };
}
