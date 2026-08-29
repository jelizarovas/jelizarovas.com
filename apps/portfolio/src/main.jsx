import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/roboto/latin-900.css';
import './index.css';
import { initializePublicAnalytics } from '../../../core/firebase/public-analytics';
import { portfolioRouter } from './router';

initializePublicAnalytics().catch((error) => {
  console.warn('Firebase Analytics was not initialized:', error.message);
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={portfolioRouter} />
  </React.StrictMode>
);
