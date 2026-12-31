import type { ReactNode } from 'react';

/** Le nid de Zuzu. Il grandit avec le nombre de nuits notées, jamais avec leur qualité. */
export type Palier = 'aucun' | 'feuille' | 'hamac' | 'cabane' | 'palais';

const BOIS = '#6d4c3d';
const BOIS_CLAIR = '#8a6350';
const FEUILLE = '#4f8068';
const FEUILLE_CLAIRE = '#6ba083';
const FEUILLE_SOMBRE = '#335a50';
const TOILE = '#7388d6';
const TOILE_SOMBRE = '#40539c';
const LUMIERE = '#f6d98b';
const NUIT = '#262e54';
const TUILE = '#74476a';
const TUILE_CLAIRE = '#a06a8f';

const trait = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Un bouquet de feuilles : des ronds qui se chevauchent. */
function Feuillage({ x, y, taille = 1, clair = false }: { x: number; y: number; taille?: number; clair?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${taille})`} fill={clair ? FEUILLE : FEUILLE_SOMBRE}>
      <circle cx="-26" cy="6" r="22" />
      <circle cx="0" cy="-10" r="28" />
      <circle cx="28" cy="4" r="23" />
      <circle cx="2" cy="14" r="22" />
    </g>
  );
}

function Lanterne({ x, y, fil = 14 }: { x: number; y: number; fil?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0V${fil}`} {...trait} stroke={BOIS_CLAIR} strokeWidth="2.5" />
      <circle cy={fil + 9} r="17" fill={LUMIERE} opacity=".16" />
      <circle cy={fil + 9} r="8.5" fill={LUMIERE} />
    </g>
  );
}

/** Chaque nid : ce qui passe derrière Zuzu, où il s'installe, et ce qui passe devant lui. */
const NIDS: Record<Palier, { derriere: ReactNode; place: string; devant: ReactNode }> = {
  aucun: { derriere: null, place: 'translate(70 36) scale(.75)', devant: null },
  feuille: {
    derriere: <path d="M22 176C54 128 246 118 306 158 262 224 76 232 22 176Z" fill={FEUILLE} />,
    place: 'translate(76 20) scale(.7)',
    devant: (
      <>
        <path d="M22 176C80 196 250 196 306 158 268 226 76 236 22 176Z" fill={FEUILLE_CLAIRE} />
        <path d="M24 176C4 173 3 162 12 153" {...trait} stroke={FEUILLE_CLAIRE} strokeWidth="7" />
        <path d="M60 192C130 210 220 206 278 178M116 201L104 214M160 204L154 219M204 200L208 214" {...trait} stroke={FEUILLE} strokeWidth="4" />
      </>
    ),
  },
  hamac: {
    derriere: (
      <>
        <path d="M30 260V70M290 260V70" {...trait} stroke={BOIS} strokeWidth="18" />
        <path d="M30 104L58 84M290 104L262 84" {...trait} stroke={BOIS} strokeWidth="9" />
        <Feuillage x={52} y={52} />
        <Feuillage x={266} y={52} />
        <path d="M30 106L68 126M30 106L78 146M290 106L252 126M290 106L242 146" {...trait} stroke={BOIS_CLAIR} strokeWidth="4" />
        <path d="M66 126C110 160 210 160 254 126" {...trait} stroke={TOILE_SOMBRE} strokeWidth="12" />
      </>
    ),
    place: 'translate(83 14) scale(.64)',
    devant: (
      <>
        <path d="M62 124C92 150 126 156 160 156S228 150 258 124C258 190 216 218 160 218S62 190 62 124Z" fill={TOILE} stroke={TOILE} strokeWidth="6" strokeLinejoin="round" />
        <path d="M66 152C92 180 126 186 160 186S228 180 254 152" {...trait} stroke={LUMIERE} strokeWidth="6" />
        <path d="M74 172C98 196 128 202 160 202S222 196 246 172" {...trait} stroke={TOILE_SOMBRE} strokeWidth="6" />
      </>
    ),
  },
  cabane: {
    derriere: (
      <>
        <path d="M160 270V200" {...trait} stroke={BOIS} strokeWidth="44" />
        <Feuillage x={62} y={104} taille={1.2} />
        <Feuillage x={258} y={104} taille={1.2} />
        <path d="M64 88H256V206H64Z" fill={BOIS} />
        <path d="M64 118H256M64 148H256M64 178H256" {...trait} stroke="#5b3e33" strokeWidth="3" />
        <path d="M96 206V120A64 58 0 0 1 224 120V206Z" fill={NUIT} />
        <path d="M34 96L160 8 286 96Z" fill={FEUILLE} stroke={FEUILLE} strokeWidth="14" strokeLinejoin="round" />
        <path d="M34 96L160 8 286 96" {...trait} stroke={FEUILLE_CLAIRE} strokeWidth="9" />
      </>
    ),
    place: 'translate(91 66) scale(.575)',
    devant: (
      <>
        <path d="M30 208H290" {...trait} stroke={BOIS_CLAIR} strokeWidth="16" />
        <path d="M112 222L136 240M208 222L184 240" {...trait} stroke={BOIS_CLAIR} strokeWidth="9" />
        <Lanterne x={56} y={104} />
        <Lanterne x={264} y={104} />
      </>
    ),
  },
  palais: {
    derriere: (
      <>
        <path d="M96 260V200M224 260V200" {...trait} stroke={BOIS} strokeWidth="30" />
        <Feuillage x={56} y={150} taille={1.1} />
        <Feuillage x={261} y={150} taille={1.1} />
        <Feuillage x={112} y={46} taille={1.1} />
        <Feuillage x={208} y={46} taille={1.1} />
        {[52, 268].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M-26 92H26V206H-26Z" fill={BOIS} />
            <path d="M-36 94L0 30 36 94Z" fill={TUILE} stroke={TUILE} strokeWidth="8" strokeLinejoin="round" />
            <path d="M-36 95H36" {...trait} stroke={TUILE_CLAIRE} strokeWidth="8" />
            <path d="M-9 140V122A9 9 0 0 1 9 122V140Z" fill={LUMIERE} />
            <path d="M0 28V12" {...trait} stroke={BOIS_CLAIR} strokeWidth="4" />
            <path d="M2 10L20 16 2 23Z" fill={LUMIERE} />
          </g>
        ))}
        <path d="M84 84H236V206H84Z" fill={BOIS_CLAIR} />
        <path d="M100 206V124A60 56 0 0 1 220 124V206Z" fill={NUIT} />
        <path d="M76 84C96 70 128 52 160 8 192 52 224 70 244 84Z" fill={TUILE} stroke={TUILE} strokeWidth="8" strokeLinejoin="round" />
        <path d="M76 86H244" {...trait} stroke={TUILE_CLAIRE} strokeWidth="9" />
        <circle cx="160" cy="56" r="10" fill={LUMIERE} />
      </>
    ),
    place: 'translate(93 70) scale(.56)',
    devant: (
      <>
        <path d="M20 208H300" {...trait} stroke={BOIS} strokeWidth="16" />
        <Feuillage x={38} y={214} taille={0.7} clair />
        <Feuillage x={284} y={214} taille={0.7} clair />
        <Lanterne x={92} y={92} fil={10} />
        <Lanterne x={228} y={92} fil={10} />
      </>
    ),
  },
};

/** Zuzu, dessiné dans son nid. */
export function Nid({ palier, children }: { palier: Palier; children: ReactNode }) {
  const { derriere, place, devant } = NIDS[palier];
  return (
    <svg className="nid" viewBox="0 0 320 240" aria-hidden="true">
      {derriere}
      <g transform={place}>{children}</g>
      {devant}
    </svg>
  );
}
