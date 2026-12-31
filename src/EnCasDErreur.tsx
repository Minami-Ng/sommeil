import { Component, type ReactNode } from 'react';
import { t } from './textes';

/** Évite l'écran vide si la base ne s'ouvre pas ou si l'affichage plante. */
export class EnCasDErreur extends Component<{ children: ReactNode }, { erreur: Error | null }> {
  override state = { erreur: null as Error | null };

  static getDerivedStateFromError(erreur: unknown) {
    return { erreur: erreur instanceof Error ? erreur : new Error(String(erreur)) };
  }

  override render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <main>
        <h1>{t.panne.titre}</h1>
        <p>{t.panne.quoiFaire}</p>
        <p className="discret">{t.panne.detail(this.state.erreur.message)}</p>
      </main>
    );
  }
}
