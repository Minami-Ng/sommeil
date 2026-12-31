import { Tete } from '../ecrans/Zuzu';

/** L'icône de l'app : un carré plein, car l'iPhone arrondit les coins lui-même. */
export function IconeZuzu({ endormi = false }: { endormi?: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true">
      <linearGradient id="nuit" x2="0" y2="1">
        <stop stopColor="#232b52" />
        <stop offset="1" stopColor="#12162b" />
      </linearGradient>
      <rect width="512" height="512" fill="url(#nuit)" />
      <g transform="translate(236 312) scale(2.3)">
        <Tete yeux={endormi ? 'fermes' : 'ouverts'} bouche={endormi ? 'douce' : 'sourire'} />
      </g>
    </svg>
  );
}
