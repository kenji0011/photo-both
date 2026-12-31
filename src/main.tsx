import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import {
  AppErrorBoundary,
  tryRecoverFromChunkError,
} from './components/AppErrorBoundary';

// Enables CSS :active press states on iOS Safari (transitions.dev 39-button-press-and-hover)
if (typeof document !== 'undefined') {
  document.addEventListener('touchstart', () => {}, { passive: true });
}

// Auto-recover cleanly if a mobile/desktop tab still holds a pre-deploy index.html
// and tries to load an old hashed lazy chunk.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    tryRecoverFromChunkError();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
