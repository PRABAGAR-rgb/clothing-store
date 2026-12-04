import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/tokens.css';
import '@/styles/global.css';
import '@/styles/ui.css';
import App from '@/App';

const rootEl = document.getElementById('root');

if (rootEl) {
  window.addEventListener('error', (event) => {
    if (!rootEl.hasChildNodes() && event.error) {
      rootEl.innerHTML = `<div style="padding:2rem;font-family:system-ui,sans-serif;background:#FAF8F5;color:#141413;min-height:100vh"><h1>Runtime Error</h1><pre>${String(event.error?.stack ?? event.message)}</pre></div>`;
    }
  });

  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
