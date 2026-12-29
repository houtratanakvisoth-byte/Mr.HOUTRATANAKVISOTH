import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import type { SavedPortfolio } from './utils/portfolioUtils';
import { initialProfile } from './data/portfolioData';
import './index.css';

function readSaved(): SavedPortfolio | null {
  try {
    const saved: SavedPortfolio | null = JSON.parse(document.getElementById('portfolio-data')?.textContent || 'null');
    // The built page leaves the phone number out, so put it back for visitors.
    if (saved?.profile && !saved.profile.phone) saved.profile.phone = initialProfile.phone;
    return saved;
  } catch {
    return null;
  }
}

createRoot(document.getElementById('root')!).render(<App saved={readSaved()} />);
