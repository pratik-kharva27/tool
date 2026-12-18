import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import './index.css';

// Apply persisted theme on load
try {
  const stored = JSON.parse(localStorage.getItem('remoteconnect-settings') || '{}');
  const theme = stored?.state?.theme;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (theme === 'light' || (theme === 'system' && !prefersDark)) {
    document.documentElement.classList.add('light-theme');
  }
} catch { /* ignore */ }

const Router = process.env.REACT_APP_DESKTOP === 'true' ? HashRouter : BrowserRouter;
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);
