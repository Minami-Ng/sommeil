import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Page provisoire : l'écran de saisie arrive à l'étape 3.
createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <p>Sommeil : les calculs sont prêts, la saisie du matin arrive à l'étape 3.</p>
  </StrictMode>,
);
