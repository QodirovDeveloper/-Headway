import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/perf'; // sets the lite class before the first paint
import App from './App';
import { PlayerProvider } from './player/PlayerContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlayerProvider>
      <App />
    </PlayerProvider>
  </StrictMode>,
);
