import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

import { docs } from './docs.ts';

const root = import.meta.dirname;

export default defineConfig({
  appType: 'mpa',
  base: process.env.BASE_PATH ?? '/',
  build: {
    rolldownOptions: {
      input: ['', 'playground', 'compare', 'docs', 'changelog'].map((page) =>
        path.resolve(root, page, 'index.html')
      ),
    },
  },
  plugins: [react(), tailwindcss(), docs()],
  resolve: {
    alias: {
      '@': path.resolve(root, './src'),
    },
  },
  server: {
    fs: {
      allow: ['..'],
    },
  },
});
