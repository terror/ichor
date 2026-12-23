import { type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';

export function mount(page: ReactNode) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>{page}</StrictMode>
  );
}
