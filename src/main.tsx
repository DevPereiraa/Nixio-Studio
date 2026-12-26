import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/pages.css';
import { App } from './App';
import { FeedbackProvider } from './contexts/FeedbackContext';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <PreferencesProvider>
        <FeedbackProvider>
          <WorkspaceProvider>
            <App />
          </WorkspaceProvider>
        </FeedbackProvider>
      </PreferencesProvider>
    </BrowserRouter>
  </StrictMode>,
);
