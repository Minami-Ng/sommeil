import { Component, type ReactNode } from 'react';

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
        <h1>L'app n'a pas pu s'ouvrir</h1>
        <p>Tes nuits n'ont pas été effacées. Ferme l'app puis ouvre-la de nouveau.</p>
        <p className="discret">Détail technique : {this.state.erreur.message}</p>
      </main>
    );
  }
}
