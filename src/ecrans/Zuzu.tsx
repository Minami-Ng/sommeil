// Zuzu, le loir. Quand il montre quoi : src/domaine/zuzu.ts.

import type { Humeur, Parole } from '../domaine/zuzu';
import { t } from '../textes';
import { duree } from './format';
import './zuzu.css';

export const NORMALES = {
  poil: '#a9754f',
  ombre: '#8c5d3c',
  queue: '#b9845c',
  creme: '#f1dfc4',
  rose: '#e0a08a',
  noir: '#1b1420',
  reflet: '#ffffff',
  bouche: '#7a3b3f',
  langue: '#e58f86',
  bonnet: '#465aa6',
  revers: '#7388d6',
  etoile: '#f6d98b',
  tasse: '#7388d6',
};
/** Pour l'écran de nuit : la même silhouette, presque éteinte. */
const SOMBRES: typeof NORMALES = {
  poil: '#2a1f16',
  ombre: '#1d150e',
  queue: '#31251a',
  creme: '#3a2d20',
  rose: '#33241b',
  noir: '#0a0705',
  reflet: '#3a2d20',
  bouche: '#1d150e',
  langue: '#33241b',
  bonnet: '#1d1c26',
  revers: '#292836',
  etoile: '#40351f',
  tasse: '#292836',
};
type Teintes = typeof NORMALES;

const trait = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function Etoile({ x, y, r, c }: { x: number; y: number; r: number; c: Teintes }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const rayon = i % 2 ? r * 0.5 : r;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    return `${(x + rayon * Math.cos(angle)).toFixed(1)},${(y + rayon * Math.sin(angle)).toFixed(1)}`;
  });
  return <polygon points={points.join(' ')} fill={c.etoile} stroke={c.etoile} strokeWidth={r * 0.35} strokeLinejoin="round" />;
}

function Bonnet({ c }: { c: Teintes }) {
  return (
    <>
      <path d="M-54-38C-54-80-22-106 16-102 60-98 92-72 97-30 84-50 70-56 54-38 30-58-30-58-54-38Z" fill={c.bonnet} />
      <Etoile x={-22} y={-74} r={7} c={c} />
      <Etoile x={14} y={-86} r={5} c={c} />
      <Etoile x={34} y={-68} r={7} c={c} />
      <Etoile x={70} y={-64} r={5} c={c} />
      <path d="M-54-36Q0-72 54-36" {...trait} stroke={c.revers} strokeWidth={17} />
      <circle cx="97" cy="-24" r="12" fill={c.etoile} />
    </>
  );
}

type Yeux = 'ouverts' | 'mi-clos' | 'lourds' | 'fermes';
type Bouche = 'sourire' | 'douce' | 'grande' | 'baille';

export function Oeil({ x, yeux, c }: { x: number; yeux: Yeux; c: Teintes }) {
  if (yeux === 'fermes') return <path d={`M${x - 13} 4q13 12 26 0`} {...trait} stroke={c.noir} strokeWidth={5} />;
  // Des paupières bien rondes, à peine plus basses vers l'extérieur. Penchées vers l'intérieur, il a l'air fâché.
  const cote = Math.sign(x);
  const chute = yeux === 'lourds' ? 5 : 0;
  const paupiere = `M${x - 16 * cote} ${chute - 2}Q${x - 2 * cote} ${chute - 13} ${x + 16 * cote} ${chute + 1.5}`;
  const bas = yeux === 'ouverts' ? 0 : chute + 3;
  return (
    <>
      <circle cx={x} cy="4" r="16" fill={c.noir} />
      <circle cx={x - 5} cy={-2 + bas} r={yeux === 'ouverts' ? 5 : 4} fill={c.reflet} />
      <circle cx={x + 5} cy="10" r="2.5" fill={c.reflet} />
      {yeux !== 'ouverts' && (
        <>
          <path d={`${paupiere}L${x + 19 * cote} -16H${x - 19 * cote}Z`} fill={c.creme} />
          <path d={paupiere} {...trait} stroke={c.poil} strokeWidth={3.5} />
        </>
      )}
    </>
  );
}

export function Sourire({ c }: { c: Teintes }) {
  return <path d="M-11 28q5.500 8 11 0 5.500 8 11 0" {...trait} stroke={c.bouche} strokeWidth="4" />;
}

export function Nez({ c }: { c: Teintes }) {
  return <path d="M-7 15Q0 11 7 15 6 22 0 24-6 22-7 15Z" fill={c.bouche} stroke={c.bouche} strokeWidth="3" strokeLinejoin="round" />;
}

/** Tête centrée sur 0, 0. */
export function Tete({ yeux, bouche, c = NORMALES, bonnetDeTravers = false }: { yeux: Yeux; bouche: Bouche; c?: Teintes; bonnetDeTravers?: boolean }) {
  return (
    <>
      {[-1, 1].map((cote) => (
        <g key={cote} transform={`translate(${64 * cote} -34)`}>
          <circle r="23" fill={c.poil} />
          <circle r="13" cx={cote} cy="1" fill={c.rose} />
        </g>
      ))}
      <path
        d="M0-62C44-62 78-34 78 4 78 12 77 18 75 23L86 30 72 34 78 45 62 44C46 56 24 61 0 61S-46 56-62 44L-78 45-72 34-86 30-75 23C-77 18-78 12-78 4-78-34-44-62 0-62Z"
        fill={c.poil}
        stroke={c.poil}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M0-8C8-32 58-34 66 4 70 38 40 57 0 57S-70 38-66 4C-58-34-8-32 0-8Z" fill={c.creme} />
      <ellipse cx="-52" cy="27" rx="12" ry="8" fill={c.rose} opacity=".75" />
      <ellipse cx="52" cy="27" rx="12" ry="8" fill={c.rose} opacity=".75" />
      <Oeil x={-33} yeux={yeux} c={c} />
      <Oeil x={33} yeux={yeux} c={c} />
      {bouche === 'grande' && <path d="M-15 29Q0 35 15 29 14 49 0 49T-15 29Z" fill={c.bouche} stroke={c.bouche} strokeWidth="3" strokeLinejoin="round" />}
      {bouche === 'grande' && <path d="M-8 43Q0 36 8 43 4 48 0 48T-8 43Z" fill={c.langue} />}
      {bouche === 'baille' && (
        <g className="zuzu-baille">
          <ellipse cx="0" cy="40" rx="14" ry="16" fill={c.bouche} />
          <ellipse cx="0" cy="49" rx="9" ry="6" fill={c.langue} />
        </g>
      )}
      {bouche === 'sourire' && <Sourire c={c} />}
      {bouche === 'douce' && <path d="M-10 30q10 9 20 0" {...trait} stroke={c.bouche} strokeWidth="4" />}
      <Nez c={c} />
      {bonnetDeTravers ? (
        <>
          <path d="M-46-44L-58-72-38-60-36-86-20-64-8-84 2-58Z" fill={c.poil} stroke={c.poil} strokeWidth="6" strokeLinejoin="round" />
          <g transform="translate(20 4) rotate(20)">
            <Bonnet c={c} />
          </g>
        </>
      ) : (
        <Bonnet c={c} />
      )}
    </>
  );
}

function Corps({ c }: { c: Teintes }) {
  return (
    <>
      <ellipse cx="120" cy="178" rx="66" ry="50" fill={c.poil} />
      <ellipse cx="120" cy="188" rx="42" ry="36" fill={c.creme} />
      <ellipse cx="88" cy="224" rx="21" ry="10" fill={c.ombre} />
      <ellipse cx="152" cy="224" rx="21" ry="10" fill={c.ombre} />
    </>
  );
}

type Point = readonly [number, number];

/** Une queue touffue : des boules de poils le long d'une courbe, de plus en plus grosses, la fin en crème. */
function Queue({ courbe, c, rayon = 20, posee = false }: { courbe: readonly [Point, Point, Point, Point]; c: Teintes; rayon?: number; posee?: boolean }) {
  const N = 13;
  const boules = Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N;
    const poids = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3];
    const sur = (axe: 0 | 1) => courbe.reduce((total, point, k) => total + point[axe] * poids[k]!, 0);
    return { x: sur(0), y: sur(1), r: rayon * (0.8 + 0.3 * Math.sin(Math.PI * Math.min(1, s * 1.1)) + (i % 2 ? 0.1 : 0)), bout: s > 0.7 };
  });
  return (
    <>
      {/* Posée sur lui, elle fait un peu d'ombre : sinon le bout crème se confond avec le menton. */}
      {posee && boules.map(({ x, y, r }, i) => <circle key={`ombre-${i}`} cx={x.toFixed(1)} cy={(y - 2).toFixed(1)} r={(r + 3).toFixed(1)} fill={c.ombre} />)}
      {boules.map(({ x, y, r, bout }, i) => (
        <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(1)} fill={bout ? c.creme : c.queue} />
      ))}
    </>
  );
}

const LEVEE = [[160, 208], [226, 214], [240, 160], [206, 96]] as const;
const POSEE = [[156, 208], [206, 220], [236, 196], [210, 154]] as const;
const COUVERTURE = [[214, 160], [236, 214], [150, 216], [70, 204]] as const;

function Patte({ d, c }: { d: string; c: Teintes }) {
  return <path d={d} {...trait} stroke={c.ombre} strokeWidth="20" />;
}

function Endormi({ c }: { c: Teintes }) {
  return (
    <g className="zuzu-respire">
      <ellipse cx="136" cy="172" rx="88" ry="58" fill={c.poil} />
      <g transform="translate(94 138) rotate(-8)">
        <Tete yeux="fermes" bouche="douce" c={c} />
      </g>
      {/* La queue lui sert de couverture. */}
      <Queue courbe={COUVERTURE} c={c} rayon={23} posee />
    </g>
  );
}

function Debout({ humeur, c }: { humeur: Exclude<Humeur, 'endormi'>; c: Teintes }) {
  const enForme = humeur === 'en-forme';
  const tete = {
    'en-forme': <Tete yeux="ouverts" bouche="grande" c={c} />,
    calme: <Tete yeux="mi-clos" bouche="sourire" c={c} />,
    decoiffe: <Tete yeux="lourds" bouche="douce" c={c} bonnetDeTravers />,
    baille: <Tete yeux="fermes" bouche="baille" c={c} />,
  }[humeur];
  return (
    <g className={enForme ? 'zuzu-etire' : undefined}>
      <Queue courbe={enForme ? LEVEE : POSEE} c={c} />
      <Corps c={c} />
      <g transform="translate(120 112)">{tete}</g>
      {enForme && <Patte d="M70 178Q40 160 26 122" c={c} />}
      {enForme && <Patte d="M170 178Q200 160 214 122" c={c} />}
      {humeur === 'calme' && <Patte d="M98 190L106 196" c={c} />}
      {humeur === 'calme' && <Patte d="M142 190L134 196" c={c} />}
      {humeur === 'baille' && <Patte d="M172 190Q170 174 146 162" c={c} />}
      {humeur === 'baille' && <Patte d="M98 192L106 198" c={c} />}
      {humeur === 'decoiffe' && (
        <>
          <g className="zuzu-vapeur">
            <path d="M112 178q-6-6 0-12t0-12M128 178q-6-6 0-12t0-12" {...trait} stroke={c.reflet} strokeWidth="4" opacity=".6" />
          </g>
          <path d="M142 192h6a9 9 0 0 1 0 18h-6" {...trait} stroke={c.tasse} strokeWidth="6" />
          <path d="M98 184h44v24a12 12 0 0 1-12 12h-20a12 12 0 0 1-12-12Z" fill={c.tasse} />
          <Patte d="M88 196L98 200" c={c} />
          <Patte d="M152 200L142 202" c={c} />
        </>
      )}
    </g>
  );
}

interface Props {
  humeur: Humeur;
  /** Presque éteint et immobile, pour l'écran de nuit. */
  sombre?: boolean;
}

/**
 * Ce que dit Zuzu. Jamais un conseil de santé : ils sont dans conseils.ts, avec leurs sources.
 * La pointe de la bulle va vers lui : en dessous d'elle à l'accueil, au-dessus dans Ma nuit.
 */
export function Bulle({ parole, ecart, pointe }: { parole: Parole | null; ecart: number | null; pointe: 'bas' | 'haut' }) {
  if (parole === null) return null;
  return (
    <div className={`bulle pointe-${pointe}`}>
      <p className="phrase">{t.zuzu[parole]}</p>
      {ecart !== null && <p className="discret">{t.formats.ecart(duree(Math.abs(ecart)), ecart > 0)}</p>}
    </div>
  );
}

/** Décoratif : le texte à côté dit la même chose. */
export function Zuzu({ humeur, sombre = false }: Props) {
  const c = sombre ? SOMBRES : NORMALES;
  return (
    <svg className={sombre ? 'zuzu zuzu-sombre' : 'zuzu'} viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">
      {humeur === 'endormi' ? <Endormi c={c} /> : <Debout humeur={humeur} c={c} />}
    </svg>
  );
}
