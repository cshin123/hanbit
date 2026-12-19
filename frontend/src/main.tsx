/** Entry point: mounts <App /> into #root (see index.html). */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Bundled fonts (no CDN, so the app looks the same offline): Pretendard for text and Korean, Bricolage
// Grotesque for headings, Gaegu (Korean handwriting) for small notes. All SIL Open Font License.
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/gaegu/400.css';
import '@fontsource/gaegu/700.css';
import './style.css';
import './theme.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
