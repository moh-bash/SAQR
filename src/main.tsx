import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {ensureMapLibreWorker} from './lib/map/ensure-worker';
import App from './App.tsx';
import './index.css';

ensureMapLibreWorker();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root container #root not found in document.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
