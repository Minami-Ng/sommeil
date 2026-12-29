// Lu à 3 h du matin, les yeux mi-clos : presque noir, peu de mots.
// Ni heure, ni chronomètre, ni saisie, ni lien.

export function EcranDeNuit({ fermer }: { fermer: () => void }) {
  return (
    <main className="nuit">
      <h1>Rien ne presse.</h1>
      <p>Si le sommeil ne vient pas après une vingtaine de minutes, à peu près, lève-toi.</p>
      <p>Garde une lumière faible. Lis quelques pages, ou écoute une musique douce.</p>
      <p>Retourne au lit quand tes paupières sont lourdes.</p>
      <p>Pose ton téléphone. Pas besoin de regarder l'heure.</p>
      <button type="button" onClick={fermer}>
        Fermer
      </button>
    </main>
  );
}
