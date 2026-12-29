// Le cadre commun des graphiques, dessinés en SVG (des formes décrites par du texte) :
// axes, dates, et lecture d'une nuit au doigt, à la souris ou au clavier.

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const MARGE = { gauche: 38, droite: 4, haut: 14, bas: 22 };
const BARRE_MAX = 24;
/** Un zéro laisse un trait, pour ne pas ressembler à une nuit oubliée. */
const TRAIT_MIN = 2;

export interface Echelle {
  /** Milieu de la colonne du jour i. */
  x: (i: number) => number;
  y: (valeur: number) => number;
  /** Largeur d'un jour, espace compris. */
  pas: number;
  /** Largeur d'une barre. */
  barre: number;
  gauche: number;
  droite: number;
}

export interface Graduation {
  valeur: number;
  texte: string;
}

export function Graphique(props: {
  nom: string;
  /** Texte sous chaque jour ; `null` = pas de texte. */
  dates: (string | null)[];
  hauteur: number;
  /** Valeurs en haut et en bas du dessin. */
  domaine: readonly [haut: number, bas: number];
  graduations: Graduation[];
  selection: number | null;
  onSelection: (i: number | null) => void;
  children: (e: Echelle) => ReactNode;
}) {
  const { dates, hauteur, domaine, graduations, selection, onSelection } = props;
  const cadre = useRef<HTMLDivElement>(null);
  const appui = useRef<{ x: number; y: number; selection: number | null } | null>(null);
  const [largeur, setLargeur] = useState(0);
  useLayoutEffect(() => {
    const mesurer = () => setLargeur(cadre.current!.clientWidth);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(cadre.current!);
    return () => observateur.disconnect();
  }, []);

  const n = dates.length;
  const droite = largeur - MARGE.droite;
  const bas = hauteur - MARGE.bas;
  const pas = Math.max(0, droite - MARGE.gauche) / n;
  const e: Echelle = {
    x: (i) => MARGE.gauche + pas * (i + 0.5),
    y: (v) => MARGE.haut + ((v - domaine[0]) / (domaine[1] - domaine[0])) * (bas - MARGE.haut),
    pas,
    barre: Math.min(BARRE_MAX, pas > 6 ? pas - 2 : pas * 0.66),
    gauche: MARGE.gauche,
    droite,
  };

  const jourVise = (clientX: number) => {
    const i = Math.floor((clientX - cadre.current!.getBoundingClientRect().left - MARGE.gauche) / pas);
    return Math.min(n - 1, Math.max(0, i));
  };
  // Au doigt, toucher la nuit déjà choisie revient aux moyennes. À la souris, il suffit de sortir du graphique.
  const toucher = (clientX: number) => {
    const i = jourVise(clientX);
    onSelection(appui.current?.selection === i ? null : i);
  };
  const bouger = (ev: PointerEvent) => {
    if (ev.pointerType === 'mouse') return onSelection(jourVise(ev.clientX));
    // Au doigt : seulement si le geste est horizontal, pour laisser défiler la page.
    const debut = appui.current;
    if (debut && Math.abs(ev.clientX - debut.x) > Math.max(6, Math.abs(ev.clientY - debut.y))) onSelection(jourVise(ev.clientX));
  };
  const clavier = (ev: KeyboardEvent) => {
    const sens = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (sens) {
      ev.preventDefault();
      onSelection(selection === null ? n - 1 : Math.min(n - 1, Math.max(0, selection + sens)));
    } else if (ev.key === 'Escape') onSelection(null);
  };

  return (
    <div
      ref={cadre}
      className="graphique"
      tabIndex={0}
      role="group"
      aria-label={`${props.nom}. Flèches gauche et droite pour lire chaque nuit.`}
      style={{ height: hauteur }}
      onClick={(ev) => toucher(ev.clientX)}
      onPointerDown={(ev) => {
        appui.current = { x: ev.clientX, y: ev.clientY, selection: ev.pointerType === 'mouse' ? null : selection };
      }}
      onPointerMove={bouger}
      onPointerLeave={(ev) => ev.pointerType === 'mouse' && onSelection(null)}
      onKeyDown={clavier}
    >
      {largeur > 0 && (
        <svg width={largeur} height={hauteur} aria-hidden="true">
          {graduations.map((g) => (
            <g key={g.valeur}>
              <line className="grille" x1={e.gauche} x2={droite} y1={e.y(g.valeur)} y2={e.y(g.valeur)} />
              <text x={e.gauche - 6} y={e.y(g.valeur) + 4} textAnchor="end">
                {g.texte}
              </text>
            </g>
          ))}
          {selection !== null && (
            <line className="curseur" x1={e.x(selection)} x2={e.x(selection)} y1={MARGE.haut} y2={bas} />
          )}
          {props.children(e)}
          {dates.map(
            (texte, i) =>
              texte && (
                <text
                  key={i}
                  x={n > 7 && i === 0 ? e.gauche : n > 7 && i === n - 1 ? droite : e.x(i)}
                  y={hauteur - 5}
                  textAnchor={n > 7 && i === 0 ? 'start' : n > 7 && i === n - 1 ? 'end' : 'middle'}
                >
                  {texte}
                </text>
              ),
          )}
        </svg>
      )}
    </div>
  );
}

/** Barre droite du côté de la base, arrondie du côté de la valeur. */
export function Barre(props: { e: Echelle; i: number; de: number; a: number; classe: string; choisie: boolean }) {
  const { e, i, classe, choisie } = props;
  const y0 = e.y(props.de);
  const y1 = Math.abs(e.y(props.a) - y0) < TRAIT_MIN ? y0 - TRAIT_MIN : e.y(props.a);
  const l = e.barre;
  const x = e.x(i) - l / 2;
  const r = Math.min(4, l / 2, Math.abs(y1 - y0));
  const sens = y1 < y0 ? 1 : -1;
  return (
    <path
      className={choisie ? `${classe} choisie` : classe}
      d={`M${x} ${y0}V${y1 + sens * r}Q${x} ${y1} ${x + r} ${y1}H${x + l - r}Q${x + l} ${y1} ${x + l} ${y1 + sens * r}V${y0}Z`}
    />
  );
}

/** Ligne qui s'interrompt quand la valeur manque : on ne relie jamais deux points à travers un trou. */
export function Ligne({ e, valeurs, classe }: { e: Echelle; valeurs: (number | null)[]; classe: string }) {
  const d = valeurs
    .map((v, i) => {
      if (v === null) return '';
      const debut = i === 0 || valeurs[i - 1] == null;
      return `${debut ? 'M' : 'L'}${e.x(i)} ${e.y(v)}${debut ? 'h0' : ''}`;
    })
    .join('');
  return <path className={classe} d={d} />;
}

/** Repère en escalier : la cible change d'un jour à l'autre, sans pente entre les deux. */
export function Escalier({ e, valeurs }: { e: Echelle; valeurs: (number | null)[] }) {
  const d = valeurs
    .map((v, i) => {
      if (v === null) return '';
      const debut = i === 0 || valeurs[i - 1] == null;
      return `${debut ? `M${e.x(i) - e.pas / 2} ${e.y(v)}` : `V${e.y(v)}`}H${e.x(i) + e.pas / 2}`;
    })
    .join('');
  return <path className="repere" d={d} />;
}
