// Les briques du formulaire : de gros boutons, un appui par réponse.

import { useId, useState, type ReactNode } from 'react';
import type { Source } from '../domaine/conseils';
import type { Heure } from '../domaine/types';
import { t } from '../textes';

/** Un texte où **deux étoiles** mettent en gras. */
export function Riche({ children }: { children: string }) {
  return children.split('**').map((morceau, i) => (i % 2 ? <b key={i}>{morceau}</b> : morceau));
}

/** Le slogan. Loin des nuits notées : « Wake up proud » tomberait mal après une mauvaise nuit. */
export function Slogan({ avecNom = false }: { avecNom?: boolean }) {
  return (
    <p className="slogan">
      {avecNom && <b>{t.app.nom} </b>}
      <span lang="en">{t.app.slogan}</span>
    </p>
  );
}

export function Puce(props: { active: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button type="button" className="puce" aria-pressed={props.active} aria-label={props.label} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

export function Groupe(props: {
  titre: string;
  id?: string;
  /** Précision courte sous la question. */
  aide?: string;
  /** Disposition des réponses. */
  classe?: string;
  erreur?: string | undefined;
  children: ReactNode;
}) {
  const idTitre = useId();
  return (
    <div className="groupe" id={props.id} role="group" aria-labelledby={idTitre}>
      <h3 id={idTitre}>{props.titre}</h3>
      {props.aide && <p className="aide">{props.aide}</p>}
      <div className={props.classe ?? 'puces'}>{props.children}</div>
      {props.erreur && <p className="erreur">{props.erreur}</p>}
    </div>
  );
}

export function LigneHeure(props: {
  titre: string;
  /** Précision courte, seulement si le titre peut prêter à confusion. */
  aide?: string;
  valeur: Heure;
  onChange: (h: Heure) => void;
  erreur?: string | undefined;
}) {
  return (
    <div>
      <label className="ligne">
        <span>
          {props.titre}
          {props.aide && <small>{props.aide}</small>}
        </span>
        <input type="time" value={props.valeur} onChange={(e) => props.onChange(e.target.value.slice(0, 5))} />
      </label>
      {props.erreur && <p className="erreur">{props.erreur}</p>}
    </div>
  );
}

export function ListeDeSources({ sources }: { sources: readonly Source[] }) {
  return (
    <p className="discret">
      {sources.length > 1 ? t.commun.sources : t.commun.source}
      {sources.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' ; '}
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.titre}
          </a>
          , {s.organisme}
        </span>
      ))}
      .
    </p>
  );
}

/** Un champ de texte enregistré quand on le quitte. */
export function ChampTexte(props: { titre: string; valeur: string; exemple: string; onChange: (v: string) => void }) {
  return (
    <label className="note">
      <span>{props.titre}</span>
      <input
        type="text"
        maxLength={40}
        defaultValue={props.valeur}
        placeholder={props.exemple}
        onBlur={(e) => {
          if (e.target.value.trim() !== props.valeur) props.onChange(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
    </label>
  );
}

/** Quelques valeurs en un appui, plus « Autre » pour un nombre précis. */
export function ChoixNombre(props: {
  titre: string;
  aide?: string;
  id: string;
  valeurs: readonly number[];
  unite: string;
  valeur: number | null;
  onChange: (n: number | null) => void;
  erreur?: string | undefined;
}) {
  const { valeurs, valeur, onChange, unite } = props;
  const [saisieLibre, setSaisieLibre] = useState(valeur !== null && !valeurs.includes(valeur));
  return (
    <Groupe titre={props.titre} id={props.id} {...(props.aide && { aide: props.aide })} erreur={props.erreur}>
      {valeurs.map((v) => (
        <Puce
          key={v}
          active={!saisieLibre && valeur === v}
          label={`${v} ${unite}`}
          onClick={() => {
            onChange(!saisieLibre && valeur === v ? null : v);
            setSaisieLibre(false);
          }}
        >
          {v}
        </Puce>
      ))}
      <Puce
        active={saisieLibre}
        onClick={() => {
          setSaisieLibre(!saisieLibre);
          onChange(null);
        }}
      >
        {t.commun.autreNombre}
      </Puce>
      {saisieLibre && (
        <label className="ligne">
          <span>{t.commun.combien(unite)}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            autoFocus
            value={valeur ?? ''}
            onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
          />
        </label>
      )}
    </Groupe>
  );
}

/** Non / Oui sur une ligne, avec un détail facultatif si oui. Un second appui retire la réponse. */
export function OuiNon(props: {
  titre: string;
  aide?: string;
  valeur: boolean | null;
  onChange: (v: boolean | null) => void;
  children?: ReactNode;
}) {
  const { valeur, onChange } = props;
  const idTitre = useId();
  return (
    <div className="groupe oui-non" role="group" aria-labelledby={idTitre}>
      <div className="ligne">
        <div>
          <h3 id={idTitre}>{props.titre}</h3>
          {props.aide && <small>{props.aide}</small>}
        </div>
        <div className="cote-a-cote">
          <Puce active={valeur === false} onClick={() => onChange(valeur === false ? null : false)}>
            {t.commun.non}
          </Puce>
          <Puce active={valeur === true} onClick={() => onChange(valeur === true ? null : true)}>
            {t.commun.oui}
          </Puce>
        </div>
      </div>
      {valeur === true && props.children}
    </div>
  );
}

/** Une ligne à déplier, dans une carte `liste`. */
export function Rangee({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <details>
      <summary>{titre}</summary>
      <div className="contenu">{children}</div>
    </details>
  );
}
