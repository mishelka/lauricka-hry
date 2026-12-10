import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { initializeLauraMathProgressOnce, initializeLauraTabletProgressOnce, initializeSharedNasobilkaProgress } from './utils/player';
import { CloudAccountProvider } from './account/CloudAccount';
import './index.css';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function restorePathFromFallback() {
  if (!basePath) return;
  const params = new URLSearchParams(window.location.search);
  const redirectedPath = params.get('p');
  if (!redirectedPath) return;

  const allowed = redirectedPath === basePath || redirectedPath.startsWith(`${basePath}/`);
  const nextPath = allowed ? redirectedPath : `${basePath}/`;
  const nextQuery = params.get('q');
  const nextHash = params.get('h');
  const search = nextQuery ? `?${nextQuery}` : '';
  const hash = nextHash ? `#${nextHash}` : '';

  window.history.replaceState(null, '', `${nextPath}${search}${hash}`);
}

restorePathFromFallback();
initializeSharedNasobilkaProgress();
initializeLauraMathProgressOnce();
initializeLauraTabletProgressOnce();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter
      basename={basePath}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <CloudAccountProvider><App /></CloudAccountProvider>
    </BrowserRouter>
  </React.StrictMode>
);
