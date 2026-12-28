import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { EnCasDErreur } from './EnCasDErreur';
import './styles.css';

// Demande au navigateur de ne pas effacer les données quand la place manque.
// À refaire à chaque lancement : la réponse peut changer après l'installation.
void navigator.storage?.persist?.().catch(() => false);

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <EnCasDErreur>
      <App />
    </EnCasDErreur>
  </StrictMode>,
);
