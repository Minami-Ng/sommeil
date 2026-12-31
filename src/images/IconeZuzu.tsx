import { Etoile, Nez, NORMALES as c, Oeil, Sourire } from '../ecrans/Zuzu';

/** Le bas du bonnet, d'un bord à l'autre. */
const BORD = 'M-40 206Q256 50 552 206';

/**
 * L'icône de l'app : la tête de Zuzu en très gros plan, qui déborde du cadre.
 * Un carré plein, car l'iPhone arrondit les coins lui-même.
 */
export function IconeZuzu() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" fill={c.poil} />
      <path d="M256 266C280 172 482 150 520 306 540 440 408 500 256 500S-28 440-8 306C30 150 232 172 256 266Z" fill={c.creme} />
      <ellipse cx="74" cy="406" rx="44" ry="29" fill={c.rose} opacity=".75" />
      <ellipse cx="438" cy="406" rx="44" ry="29" fill={c.rose} opacity=".75" />
      <g transform="translate(256 300) scale(4.6)">
        <Oeil x={-25} yeux="ouverts" c={c} />
        <Oeil x={25} yeux="ouverts" c={c} />
        <Sourire c={c} />
        <Nez c={c} />
      </g>
      <path d={`${BORD}V-20H-40Z`} fill={c.bonnet} />
      <g transform="rotate(-12 68 98)">
        <Etoile x={68} y={98} r={30} c={c} />
      </g>
      <g transform="rotate(12 178 36)">
        <Etoile x={178} y={36} r={22} c={c} />
      </g>
      <Etoile x={278} y={60} r={32} c={c} />
      <path d={BORD} fill="none" stroke={c.revers} strokeWidth="60" />
      {/* Le bout du bonnet retombe devant, avec son pompon. */}
      <g>
        <path d="M300-10C360 20 400 70 408 190L476 196C500 120 500 40 440-10Z" fill="#3a4b8f" />
        <circle cx="440" cy="196" r="46" fill={c.etoile} />
      </g>
    </svg>
  );
}
